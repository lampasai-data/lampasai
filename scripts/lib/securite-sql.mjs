// Execution d'un fichier de supabase/tests/securite/ contre la base liee (supabase link),
// partagee par scripts/test-securite.mjs.
//
// Un fichier s'execute dans UNE transaction : BEGIN + delais + _outils.sql + test + _bilan.sql.
// _bilan.sql leve toujours une exception : la transaction est annulee, aucune donnee de test ne
// reste en base (et les requetes pg_net en file, e-mails compris, partent avec).

import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const RACINE = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
export const DOSSIER = join(RACINE, 'supabase', 'tests', 'securite');

// La base est celle de PRODUCTION : un test qui attend un verrou abandonne apres quelques
// secondes au lieu de faire patienter les requetes des utilisateurs derriere lui.
const DELAI_VERROU = '3s';
const DELAI_REQUETE = '60s';
// Un test repond en moins de 10 s : au-dela, la CLI est bloquee.
const DELAI_CLI = 25_000;
const ESSAIS = 4;

const outils = readFileSync(join(DOSSIER, '_outils.sql'), 'utf8');
const bilan = readFileSync(join(DOSSIER, '_bilan.sql'), 'utf8');
const tmp = mkdtempSync(join(tmpdir(), 'lampasai-tests-'));

// N'importe ou dans le texte (hors commentaires) : un « END $$; COMMIT; » ecrirait les donnees
// de test en production.
export function contientFinDeTransaction(sql) {
  return /\b(COMMIT|ROLLBACK|ABORT|END\s+(TRANSACTION|WORK))\s*;/i.test(sql.replace(/--[^\n]*/g, ''));
}

// `supabase` est un lanceur qui demarre le vrai programme : au delai, c'est tout le groupe qu'on
// arrete, sinon le programme reste seul et occupe un processeur pendant des heures.
export function lancerCli(args) {
  return new Promise((fini, rate) => {
    const p = spawn('supabase', args, { cwd: RACINE, detached: true, stdio: ['ignore', 'pipe', 'pipe'] });
    let sortie = '';
    p.stdout.on('data', (d) => (sortie += d));
    p.stderr.on('data', (d) => (sortie += d));
    const delai = setTimeout(() => {
      try {
        process.kill(-p.pid, 'SIGKILL');
      } catch {
        // deja termine
      }
    }, DELAI_CLI);
    p.on('error', (e) => { clearTimeout(delai); rate(e); });
    p.on('close', () => { clearTimeout(delai); fini(sortie); });
  });
}

// Resultat : { statut: 'ok', n } | { statut: 'echec', lignes } | { statut: 'erreur', message, verrou }
export async function executer(nom, test) {
  const chemin = join(tmp, nom.replace(/[^\w.-]/g, '_'));
  writeFileSync(chemin, `BEGIN;\nSET LOCAL lock_timeout = '${DELAI_VERROU}';\nSET LOCAL statement_timeout = '${DELAI_REQUETE}';\n`
    + `${outils}\n-- ── ${nom} ──\n${test}\n${bilan}\n`);
  // La CLI reste parfois bloquee a la connexion, ou s'arrete sans reponse de la base : dans ce
  // seul cas on recommence. Un echec de test ou une erreur SQL n'est jamais rejoue.
  let resultat;
  for (let essai = 1; essai <= ESSAIS; essai++) {
    let sortie;
    try {
      sortie = await lancerCli(['db', 'query', '--linked', '--file', chemin]);
    } catch (e) {
      sortie = String(e);
    }
    resultat = analyser(sortie);
    if (!resultat.sansReponse) break;
  }
  return resultat;
}

function analyser(sortie) {
  // Message d'erreur Postgres, echappe dans le JSON de la CLI.
  const texte = sortie.replace(/\\\\n/g, '\n').replace(/\\n/g, '\n').replace(/\\+"/g, '"').replace(/\\\\/g, '\\');
  const ok = texte.match(/TEST_OK (\d+)/);
  if (ok) return { statut: 'ok', n: Number(ok[1]) };
  const ko = texte.match(/TEST_ECHEC\n([\s\S]*?)(\nCONTEXT:|"\}|$)/);
  if (ko) return { statut: 'echec', lignes: ko[1].trimEnd().split('\n') };
  const err = texte.match(/ERROR:[^\n]*/);
  return { statut: 'erreur', message: err ? err[0] : `pas de reponse de la base apres ${ESSAIS} essais : ${texte.slice(0, 600)}`, sansReponse: !err, verrou: /lock timeout|deadlock detected/i.test(texte) };
}
