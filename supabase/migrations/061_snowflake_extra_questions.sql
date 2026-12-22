-- 28 new Snowflake SnowPro Core (COF-C03) questions, taking the bank from 172
-- to 200. Authored from scratch (no source screenshots), on topics the
-- existing bank doesn't cover yet, and spread by the official exam weights:
-- architecture 8, performance 6, governance 6, loading 5, collaboration 3.
-- Formats: 9 hotspots, 6 matches, 2 orders, 11 choice (4 multi-select).
-- Order questions only use sequences whose order is forced (each step
-- depends on the previous one), so the correction is never arguable.
--
-- Question text is in "vous", like the official exam and the rest of the
-- bank; explanations are impersonal. All rows are exam_only (Pro).
--
-- Idempotent through source_ref (unique index); positions continue after the
-- current last Snowflake question.
--
-- After applying: EXAM_QUESTION_COUNTS.snowflake in
-- src/data/certificationDomains.ts goes from 172 to 200.

-- ===========================================================================
-- Architecture & features (8)
-- ===========================================================================

-- A1. Zero-copy clone at a Time Travel point (hotspot)
insert into public.quiz_questions
  (certification_id, position, source_ref, type, domain, exam_only,
   question, question_en, blanks, blanks_en, explanation, explanation_en)
select c.id,
  (select coalesce(max(position), 0) + 1 from public.quiz_questions where certification_id = c.id),
  'snowflake-2026-01', 'hotspot', 'architecture-features', true,
$$Une mise à jour erronée a corrompu la table ORDERS il y a environ 45 minutes. Vous devez créer, sans dupliquer le stockage, une nouvelle table ORDERS_RESTORE qui contient les données telles qu'elles étaient il y a une heure. Complétez la commande :

CREATE TABLE orders_restore ① orders
  ② (OFFSET => -3600);$$,
$$A faulty update corrupted the ORDERS table about 45 minutes ago. You need to create, without duplicating storage, a new table named ORDERS_RESTORE containing the data as it was one hour ago. Complete the command:

CREATE TABLE orders_restore ① orders
  ② (OFFSET => -3600);$$,
$$[{"label":"①","options":["LIKE","CLONE","AS SELECT * FROM"],"correctIndex":1},
  {"label":"②","options":["CHANGES","SAMPLE","AT"],"correctIndex":2}]$$::jsonb,
$$[{"label":"①","options":["LIKE","CLONE","AS SELECT * FROM"],"correctIndex":1},
  {"label":"②","options":["CHANGES","SAMPLE","AT"],"correctIndex":2}]$$::jsonb,
$$CLONE crée un clone zéro copie : la nouvelle table pointe vers les mêmes micro-partitions, sans dupliquer le stockage tant qu'aucune des deux n'est modifiée. Combiné à AT (OFFSET => -3600), le clone reprend l'état de la table 3 600 secondes plus tôt, grâce au Time Travel. LIKE ne copie que la structure, sans les données. CREATE TABLE … AS SELECT réécrit physiquement toutes les données. CHANGES lit les modifications d'une table (suivi des changements) et SAMPLE tire un échantillon de lignes.$$,
$$CLONE creates a zero-copy clone: the new table points to the same micro-partitions, without duplicating storage as long as neither is modified. Combined with AT (OFFSET => -3600), the clone takes the table's state from 3,600 seconds earlier, through Time Travel. LIKE copies only the structure, not the data. CREATE TABLE … AS SELECT physically rewrites all the data. CHANGES reads a table's change tracking, and SAMPLE draws a sample of rows.$$
from public.certifications c where c.slug = 'snowflake'
on conflict (source_ref) do nothing;

-- A2. Task driven by a stream (hotspot)
insert into public.quiz_questions
  (certification_id, position, source_ref, type, domain, exam_only,
   question, question_en, blanks, blanks_en, explanation, explanation_en)
select c.id,
  (select coalesce(max(position), 0) + 1 from public.quiz_questions where certification_id = c.id),
  'snowflake-2026-02', 'hotspot', 'architecture-features', true,
$$Un stream ORDERS_STREAM capture les modifications de la table ORDERS. Vous devez créer une tâche qui vérifie toutes les 5 minutes si le stream contient des données, n'exécute le MERGE que dans ce cas, puis démarre effectivement. Complétez les commandes :

CREATE TASK merge_orders
  WAREHOUSE = etl_wh
  ① = '5 MINUTE'
  WHEN ② ('orders_stream')
AS
  MERGE INTO orders_target … ;

ALTER TASK merge_orders ③ ;$$,
$$A stream named ORDERS_STREAM captures changes on the ORDERS table. You need to create a task that checks every 5 minutes whether the stream has data, runs the MERGE only in that case, and then actually starts. Complete the commands:

CREATE TASK merge_orders
  WAREHOUSE = etl_wh
  ① = '5 MINUTE'
  WHEN ② ('orders_stream')
AS
  MERGE INTO orders_target … ;

ALTER TASK merge_orders ③ ;$$,
$$[{"label":"①","options":["TARGET_LAG","SCHEDULE","FREQUENCY"],"correctIndex":1},
  {"label":"②","options":["SYSTEM$STREAM_HAS_DATA","SYSTEM$TASK_DEPENDENTS_ENABLE","SYSTEM$CLUSTERING_INFORMATION"],"correctIndex":0},
  {"label":"③","options":["START","EXECUTE","RESUME"],"correctIndex":2}]$$::jsonb,
$$[{"label":"①","options":["TARGET_LAG","SCHEDULE","FREQUENCY"],"correctIndex":1},
  {"label":"②","options":["SYSTEM$STREAM_HAS_DATA","SYSTEM$TASK_DEPENDENTS_ENABLE","SYSTEM$CLUSTERING_INFORMATION"],"correctIndex":0},
  {"label":"③","options":["START","EXECUTE","RESUME"],"correctIndex":2}]$$::jsonb,
$$SCHEDULE définit la fréquence d'une tâche (TARGET_LAG appartient aux tables dynamiques). La clause WHEN SYSTEM$STREAM_HAS_DATA('orders_stream') évite de lancer le MERGE, et de consommer des crédits, quand le stream est vide. Une tâche est toujours créée à l'état suspendu : ALTER TASK … RESUME l'active. EXECUTE TASK ne lance qu'une exécution ponctuelle, et START n'existe pas pour les tâches.$$,
$$SCHEDULE sets a task's frequency (TARGET_LAG belongs to dynamic tables). The WHEN SYSTEM$STREAM_HAS_DATA('orders_stream') clause avoids running the MERGE, and spending credits, when the stream is empty. A task is always created suspended: ALTER TASK … RESUME activates it. EXECUTE TASK only triggers a one-off run, and START doesn't exist for tasks.$$
from public.certifications c where c.slug = 'snowflake'
on conflict (source_ref) do nothing;

-- A3. Account-level vs schema-level objects (match)
insert into public.quiz_questions
  (certification_id, position, source_ref, type, domain, exam_only,
   question, question_en, pool, pool_en, targets, targets_en, explanation, explanation_en)
select c.id,
  (select coalesce(max(position), 0) + 1 from public.quiz_questions where certification_id = c.id),
  'snowflake-2026-03', 'match', 'architecture-features', true,
$$Dans la hiérarchie des objets Snowflake, faites glisser le niveau auquel appartient chaque objet.$$,
$$In the Snowflake object hierarchy, drag the level each object belongs to.$$,
$$["Objet de niveau compte","Objet de niveau schéma"]$$::jsonb,
$$["Account-level object","Schema-level object"]$$::jsonb,
$$[{"label":"Entrepôt virtuel (warehouse) :","correctPoolIndex":0},
  {"label":"Rôle :","correctPoolIndex":0},
  {"label":"Stream :","correctPoolIndex":1},
  {"label":"Stage interne nommé :","correctPoolIndex":1},
  {"label":"Politique réseau (network policy) :","correctPoolIndex":0}]$$::jsonb,
$$[{"label":"Virtual warehouse:","correctPoolIndex":0},
  {"label":"Role:","correctPoolIndex":0},
  {"label":"Stream:","correctPoolIndex":1},
  {"label":"Named internal stage:","correctPoolIndex":1},
  {"label":"Network policy:","correctPoolIndex":0}]$$::jsonb,
$$Les objets de niveau compte existent en dehors de toute base de données : utilisateurs, rôles, entrepôts virtuels, bases de données, politiques réseau, moniteurs de ressources. Les objets de niveau schéma sont rangés dans une base et un schéma, et se nomment base.schéma.objet : tables, vues, stages, streams, pipes, tâches, fonctions. Un entrepôt n'appartient donc à aucune base, alors qu'un stream ou un stage nommé, si.$$,
$$Account-level objects exist outside any database: users, roles, virtual warehouses, databases, network policies, resource monitors. Schema-level objects live in a database and a schema, and are named database.schema.object: tables, views, stages, streams, pipes, tasks, functions. So a warehouse belongs to no database, whereas a stream or a named stage does.$$
from public.certifications c where c.slug = 'snowflake'
on conflict (source_ref) do nothing;

-- A4. Enforced constraints on standard tables (choice)
insert into public.quiz_questions
  (certification_id, position, source_ref, type, domain, exam_only,
   question, question_en, options, options_en, correct_indexes, explanation, explanation_en)
select c.id,
  (select coalesce(max(position), 0) + 1 from public.quiz_questions where certification_id = c.id),
  'snowflake-2026-04', 'choice', 'architecture-features', true,
$$Vous créez une table Snowflake standard (ni hybride, ni Iceberg) avec une clé primaire, une contrainte UNIQUE, une clé étrangère et des colonnes NOT NULL. Parmi ces contraintes, laquelle Snowflake applique-t-il réellement lors des insertions ?$$,
$$You create a standard Snowflake table (neither hybrid nor Iceberg) with a primary key, a UNIQUE constraint, a foreign key and NOT NULL columns. Which of these constraints does Snowflake actually enforce on inserts?$$,
$$["PRIMARY KEY","UNIQUE","NOT NULL","FOREIGN KEY"]$$::jsonb,
$$["PRIMARY KEY","UNIQUE","NOT NULL","FOREIGN KEY"]$$::jsonb,
'{2}',
$$Sur les tables standard, NOT NULL est appliquée (tout comme les contraintes CHECK, qui ne figurent pas parmi les options). PRIMARY KEY, UNIQUE et FOREIGN KEY sont acceptées mais seulement informatives : elles documentent le modèle et servent aux outils, sans empêcher les doublons ni les orphelins. Ce sont les tables hybrides (Unistore) qui appliquent réellement la clé primaire et l'unicité.$$,
$$On standard tables, NOT NULL is enforced (as are CHECK constraints, which aren't among the options). PRIMARY KEY, UNIQUE and FOREIGN KEY are accepted but purely informational: they document the model and help tools, without preventing duplicates or orphans. Hybrid tables (Unistore) are the ones that actually enforce the primary key and uniqueness.$$
from public.certifications c where c.slug = 'snowflake'
on conflict (source_ref) do nothing;

-- A5. UNDROP when a same-name table exists (choice)
insert into public.quiz_questions
  (certification_id, position, source_ref, type, domain, exam_only,
   question, question_en, options, options_en, correct_indexes, explanation, explanation_en)
select c.id,
  (select coalesce(max(position), 0) + 1 from public.quiz_questions where certification_id = c.id),
  'snowflake-2026-05', 'choice', 'architecture-features', true,
$$Un développeur a supprimé la table CUSTOMERS ce matin, puis a créé une nouvelle table vide portant le même nom. La période de Time Travel n'est pas écoulée. Vous devez récupérer la table supprimée sous le nom CUSTOMERS. Que devez-vous faire ?$$,
$$A developer dropped the CUSTOMERS table this morning, then created a new empty table with the same name. The Time Travel period hasn't expired. You need to recover the dropped table under the name CUSTOMERS. What should you do?$$,
$$["Exécuter directement UNDROP TABLE customers.","Renommer la nouvelle table CUSTOMERS, puis exécuter UNDROP TABLE customers.","Demander une restauration au support Snowflake via le Fail-safe.","Exécuter CREATE OR REPLACE TABLE customers CLONE customers."]$$::jsonb,
$$["Run UNDROP TABLE customers directly.","Rename the new CUSTOMERS table, then run UNDROP TABLE customers.","Ask Snowflake Support for a Fail-safe restore.","Run CREATE OR REPLACE TABLE customers CLONE customers."]$$::jsonb,
'{1}',
$$UNDROP échoue si un objet du même nom existe déjà. Il faut d'abord libérer le nom (ALTER TABLE customers RENAME TO customers_new), puis UNDROP TABLE customers restaure la version supprimée. Le Fail-safe ne sert qu'après la fin du Time Travel, et seulement via le support. CREATE OR REPLACE … CLONE customers clonerait la nouvelle table vide, pas celle qui a été supprimée.$$,
$$UNDROP fails if an object with the same name already exists. You must first free the name (ALTER TABLE customers RENAME TO customers_new), then UNDROP TABLE customers restores the dropped version. Fail-safe only applies after Time Travel ends, and only through Support. CREATE OR REPLACE … CLONE customers would clone the new empty table, not the dropped one.$$
from public.certifications c where c.slug = 'snowflake'
on conflict (source_ref) do nothing;

-- A6. Retention 0 on a permanent table: Fail-safe still applies (choice)
insert into public.quiz_questions
  (certification_id, position, source_ref, type, domain, exam_only,
   question, question_en, options, options_en, correct_indexes, explanation, explanation_en)
select c.id,
  (select coalesce(max(position), 0) + 1 from public.quiz_questions where certification_id = c.id),
  'snowflake-2026-06', 'choice', 'architecture-features', true,
$$Une table permanente a le paramètre DATA_RETENTION_TIME_IN_DAYS = 0. Elle est supprimée par erreur. Quelle affirmation est vraie ?$$,
$$A permanent table has DATA_RETENTION_TIME_IN_DAYS = 0. It is dropped by mistake. Which statement is true?$$,
$$["La table peut être restaurée avec UNDROP TABLE pendant 24 heures.","Les données sont définitivement perdues, aucune récupération n'est possible.","Les données restent dans le Fail-safe pendant 7 jours et seul le support Snowflake peut les récupérer.","La table peut être interrogée avec AT (OFFSET => -60)."]$$::jsonb,
$$["The table can be restored with UNDROP TABLE for 24 hours.","The data is permanently lost; no recovery is possible.","The data stays in Fail-safe for 7 days and only Snowflake Support can recover it.","The table can be queried with AT (OFFSET => -60)."]$$::jsonb,
'{2}',
$$Une rétention à 0 désactive le Time Travel : ni UNDROP ni AT/BEFORE ne sont possibles. Mais une table permanente passe quand même par les 7 jours de Fail-safe une fois la rétention écoulée. Pendant cette période, seul le support Snowflake peut récupérer les données, en dernier recours. Les tables temporaires et transitoires, elles, n'ont pas de Fail-safe.$$,
$$A retention of 0 disables Time Travel: neither UNDROP nor AT/BEFORE are possible. But a permanent table still goes through the 7 days of Fail-safe once retention has elapsed. During that period, only Snowflake Support can recover the data, as a last resort. Temporary and transient tables have no Fail-safe.$$
from public.certifications c where c.slug = 'snowflake'
on conflict (source_ref) do nothing;

-- A7. Data types (match)
insert into public.quiz_questions
  (certification_id, position, source_ref, type, domain, exam_only,
   question, question_en, pool, pool_en, targets, targets_en, explanation, explanation_en)
select c.id,
  (select coalesce(max(position), 0) + 1 from public.quiz_questions where certification_id = c.id),
  'snowflake-2026-07', 'match', 'architecture-features', true,
$$Faites glisser le type de données Snowflake adapté à chaque besoin.$$,
$$Drag the Snowflake data type that fits each need.$$,
$$["VARIANT","OBJECT","ARRAY","VECTOR","GEOGRAPHY","VARCHAR"]$$::jsonb,
$$["VARIANT","OBJECT","ARRAY","VECTOR","GEOGRAPHY","VARCHAR"]$$::jsonb,
$$[{"label":"Stocker un document JSON complet dont la structure varie d'une ligne à l'autre :","correctPoolIndex":0},
  {"label":"Stocker des paires clé-valeur :","correctPoolIndex":1},
  {"label":"Stocker une liste ordonnée de valeurs :","correctPoolIndex":2},
  {"label":"Stocker des embeddings de taille fixe pour une recherche par similarité :","correctPoolIndex":3},
  {"label":"Stocker des points GPS (longitude, latitude) sur la sphère terrestre :","correctPoolIndex":4}]$$::jsonb,
$$[{"label":"Store a full JSON document whose structure varies from row to row:","correctPoolIndex":0},
  {"label":"Store key-value pairs:","correctPoolIndex":1},
  {"label":"Store an ordered list of values:","correctPoolIndex":2},
  {"label":"Store fixed-size embeddings for similarity search:","correctPoolIndex":3},
  {"label":"Store GPS points (longitude, latitude) on the Earth's sphere:","correctPoolIndex":4}]$$::jsonb,
$$VARIANT accepte n'importe quelle valeur, y compris un OBJECT ou un ARRAY : c'est le type de base des données semi-structurées. OBJECT stocke des paires clé-valeur, ARRAY une liste ordonnée. VECTOR(FLOAT, n) stocke des vecteurs de dimension fixe, utilisés avec VECTOR_COSINE_SIMILARITY et Cortex. GEOGRAPHY représente des points et formes sur la sphère terrestre. VARCHAR stocke du texte : un JSON en VARCHAR n'est pas interrogeable avec la notation par chemin sans PARSE_JSON.$$,
$$VARIANT accepts any value, including an OBJECT or an ARRAY: it's the base type for semi-structured data. OBJECT stores key-value pairs, ARRAY an ordered list. VECTOR(FLOAT, n) stores fixed-dimension vectors, used with VECTOR_COSINE_SIMILARITY and Cortex. GEOGRAPHY represents points and shapes on the Earth's sphere. VARCHAR stores text: JSON stored as VARCHAR can't be queried with path notation without PARSE_JSON.$$
from public.certifications c where c.slug = 'snowflake'
on conflict (source_ref) do nothing;

-- A8. Streamlit in Snowflake (choice)
insert into public.quiz_questions
  (certification_id, position, source_ref, type, domain, exam_only,
   question, question_en, options, options_en, correct_indexes, explanation, explanation_en)
select c.id,
  (select coalesce(max(position), 0) + 1 from public.quiz_questions where certification_id = c.id),
  'snowflake-2026-08', 'choice', 'architecture-features', true,
$$Une équipe d'analystes veut créer une petite application web interactive en Python (filtres, graphiques) sur des données Snowflake, pour des utilisateurs internes. L'application doit être hébergée dans Snowflake, sans infrastructure externe, et respecter les rôles existants. Quelle fonctionnalité devez-vous utiliser ?$$,
$$A team of analysts wants to build a small interactive Python web app (filters, charts) on Snowflake data, for internal users. The app must be hosted in Snowflake, with no external infrastructure, and respect existing roles. Which feature should you use?$$,
$$["Snowflake Native App Framework","Streamlit in Snowflake","Snowpark Container Services","Une fonction externe (external function)"]$$::jsonb,
$$["Snowflake Native App Framework","Streamlit in Snowflake","Snowpark Container Services","An external function"]$$::jsonb,
'{1}',
$$Streamlit in Snowflake permet d'écrire une application web en Python et de l'exécuter directement dans Snowflake, avec les droits du rôle propriétaire et l'accès gouverné aux données. Le Native App Framework sert à empaqueter une application pour la distribuer à d'autres comptes, par exemple via la Marketplace. Snowpark Container Services exécute des conteneurs personnalisés (GPU, services complexes), ce qui est disproportionné ici. Une fonction externe appelle un service hors de Snowflake.$$,
$$Streamlit in Snowflake lets you write a Python web app and run it directly in Snowflake, with the owner role's rights and governed data access. The Native App Framework packages an app to distribute it to other accounts, for example through the Marketplace. Snowpark Container Services runs custom containers (GPU, complex services), which is overkill here. An external function calls a service outside Snowflake.$$
from public.certifications c where c.slug = 'snowflake'
on conflict (source_ref) do nothing;

-- ===========================================================================
-- Performance, querying & transformation (6)
-- ===========================================================================

-- P1. Warehouse auto-suspend / auto-resume / initially suspended (hotspot)
insert into public.quiz_questions
  (certification_id, position, source_ref, type, domain, exam_only,
   question, question_en, blanks, blanks_en, explanation, explanation_en)
select c.id,
  (select coalesce(max(position), 0) + 1 from public.quiz_questions where certification_id = c.id),
  'snowflake-2026-09', 'hotspot', 'performance-querying', true,
$$Vous créez un entrepôt virtuel pour une équipe de reporting. Exigences :
- il se suspend après 1 minute d'inactivité ;
- il redémarre tout seul dès qu'une requête arrive ;
- il ne consomme aucun crédit à sa création.

Complétez la commande :

CREATE WAREHOUSE reporting_wh
  WAREHOUSE_SIZE = 'XSMALL'
  ①
  ②
  ③ ;$$,
$$You create a virtual warehouse for a reporting team. Requirements:
- it suspends after 1 minute of inactivity;
- it restarts on its own as soon as a query arrives;
- it consumes no credits when it is created.

Complete the command:

CREATE WAREHOUSE reporting_wh
  WAREHOUSE_SIZE = 'XSMALL'
  ①
  ②
  ③ ;$$,
$$[{"label":"①","options":["AUTO_SUSPEND = 1","AUTO_SUSPEND = 60","AUTO_SUSPEND = 3600"],"correctIndex":1},
  {"label":"②","options":["AUTO_RESUME = TRUE","AUTO_RESUME = FALSE"],"correctIndex":0},
  {"label":"③","options":["INITIALLY_SUSPENDED = FALSE","INITIALLY_SUSPENDED = TRUE"],"correctIndex":1}]$$::jsonb,
$$[{"label":"①","options":["AUTO_SUSPEND = 1","AUTO_SUSPEND = 60","AUTO_SUSPEND = 3600"],"correctIndex":1},
  {"label":"②","options":["AUTO_RESUME = TRUE","AUTO_RESUME = FALSE"],"correctIndex":0},
  {"label":"③","options":["INITIALLY_SUSPENDED = FALSE","INITIALLY_SUSPENDED = TRUE"],"correctIndex":1}]$$::jsonb,
$$AUTO_SUSPEND s'exprime en secondes : 60 correspond à 1 minute (1 voudrait dire une seconde, 3600 une heure). AUTO_RESUME = TRUE relance l'entrepôt automatiquement à l'arrivée d'une requête. Par défaut, un entrepôt démarre dès sa création et facture au moins 60 secondes : INITIALLY_SUSPENDED = TRUE le crée à l'état suspendu, sans consommer de crédits.$$,
$$AUTO_SUSPEND is expressed in seconds: 60 means 1 minute (1 would mean one second, 3600 one hour). AUTO_RESUME = TRUE restarts the warehouse automatically when a query arrives. By default a warehouse starts as soon as it's created and bills at least 60 seconds: INITIALLY_SUSPENDED = TRUE creates it suspended, consuming no credits.$$
from public.certifications c where c.slug = 'snowflake'
on conflict (source_ref) do nothing;

-- P2. Clustering key + clustering information (hotspot)
insert into public.quiz_questions
  (certification_id, position, source_ref, type, domain, exam_only,
   question, question_en, blanks, blanks_en, explanation, explanation_en)
select c.id,
  (select coalesce(max(position), 0) + 1 from public.quiz_questions where certification_id = c.id),
  'snowflake-2026-10', 'hotspot', 'performance-querying', true,
$$La table EVENTS contient plusieurs téraoctets et presque toutes les requêtes filtrent sur EVENT_DATE. Vous devez définir une clé de clustering sur cette colonne, puis vérifier la qualité du clustering. Complétez les commandes :

ALTER TABLE events ① (event_date);

SELECT ② ('events', '(event_date)');$$,
$$The EVENTS table holds several terabytes and almost every query filters on EVENT_DATE. You need to define a clustering key on this column, then check the clustering quality. Complete the commands:

ALTER TABLE events ① (event_date);

SELECT ② ('events', '(event_date)');$$,
$$[{"label":"①","options":["PARTITION BY","CLUSTER BY","ORDER BY"],"correctIndex":1},
  {"label":"②","options":["SYSTEM$EXPLAIN_PLAN_JSON","SYSTEM$STREAM_HAS_DATA","SYSTEM$CLUSTERING_INFORMATION"],"correctIndex":2}]$$::jsonb,
$$[{"label":"①","options":["PARTITION BY","CLUSTER BY","ORDER BY"],"correctIndex":1},
  {"label":"②","options":["SYSTEM$EXPLAIN_PLAN_JSON","SYSTEM$STREAM_HAS_DATA","SYSTEM$CLUSTERING_INFORMATION"],"correctIndex":2}]$$::jsonb,
$$ALTER TABLE … CLUSTER BY définit la clé de clustering ; le service Automatic Clustering réorganise ensuite les micro-partitions en arrière-plan, en compute serverless. Snowflake n'a ni PARTITION BY ni ORDER BY dans ALTER TABLE : le partitionnement en micro-partitions est automatique. SYSTEM$CLUSTERING_INFORMATION renvoie un JSON avec la profondeur moyenne de clustering et l'histogramme des chevauchements : plus la profondeur est faible, meilleur est l'élagage (pruning).$$,
$$ALTER TABLE … CLUSTER BY defines the clustering key; the Automatic Clustering service then reorganizes micro-partitions in the background, on serverless compute. Snowflake has neither PARTITION BY nor ORDER BY in ALTER TABLE: micro-partitioning is automatic. SYSTEM$CLUSTERING_INFORMATION returns a JSON with the average clustering depth and the overlap histogram: the lower the depth, the better the pruning.$$
from public.certifications c where c.slug = 'snowflake'
on conflict (source_ref) do nothing;

-- P3. Semi-structured functions (match)
insert into public.quiz_questions
  (certification_id, position, source_ref, type, domain, exam_only,
   question, question_en, pool, pool_en, targets, targets_en, explanation, explanation_en)
select c.id,
  (select coalesce(max(position), 0) + 1 from public.quiz_questions where certification_id = c.id),
  'snowflake-2026-11', 'match', 'performance-querying', true,
$$Faites glisser la fonction Snowflake qui répond à chaque besoin.$$,
$$Drag the Snowflake function that meets each need.$$,
$$["PARSE_JSON","OBJECT_CONSTRUCT","ARRAY_AGG","TRY_CAST","FLATTEN","TO_VARCHAR"]$$::jsonb,
$$["PARSE_JSON","OBJECT_CONSTRUCT","ARRAY_AGG","TRY_CAST","FLATTEN","TO_VARCHAR"]$$::jsonb,
$$[{"label":"Convertir une chaîne JSON en VARIANT interrogeable :","correctPoolIndex":0},
  {"label":"Construire un objet JSON à partir de paires clé-valeur :","correctPoolIndex":1},
  {"label":"Regrouper les valeurs de plusieurs lignes dans un tableau :","correctPoolIndex":2},
  {"label":"Convertir une chaîne en nombre en renvoyant NULL au lieu d'une erreur :","correctPoolIndex":3}]$$::jsonb,
$$[{"label":"Convert a JSON string into a queryable VARIANT:","correctPoolIndex":0},
  {"label":"Build a JSON object from key-value pairs:","correctPoolIndex":1},
  {"label":"Gather values from several rows into an array:","correctPoolIndex":2},
  {"label":"Convert a string to a number, returning NULL instead of an error:","correctPoolIndex":3}]$$::jsonb,
$$PARSE_JSON transforme du texte JSON en VARIANT, interrogeable ensuite avec la notation col:champ. OBJECT_CONSTRUCT('k1', v1, 'k2', v2) construit un OBJECT. ARRAY_AGG est une fonction d'agrégation qui rassemble les valeurs d'un groupe de lignes dans un ARRAY. TRY_CAST tente la conversion et renvoie NULL si elle échoue, là où CAST lèverait une erreur. FLATTEN fait l'inverse d'ARRAY_AGG (un tableau vers des lignes), et TO_VARCHAR convertit en texte.$$,
$$PARSE_JSON turns JSON text into a VARIANT, then queryable with col:field notation. OBJECT_CONSTRUCT('k1', v1, 'k2', v2) builds an OBJECT. ARRAY_AGG is an aggregate function that gathers a group of rows' values into an ARRAY. TRY_CAST attempts the conversion and returns NULL if it fails, where CAST would raise an error. FLATTEN does the opposite of ARRAY_AGG (an array into rows), and TO_VARCHAR converts to text.$$
from public.certifications c where c.slug = 'snowflake'
on conflict (source_ref) do nothing;

-- P4. Cache lookup order for a SELECT (order)
insert into public.quiz_questions
  (certification_id, position, source_ref, type, domain, exam_only,
   question, question_en, options, options_en, correct_order, explanation, explanation_en)
select c.id,
  (select coalesce(max(position), 0) + 1 from public.quiz_questions where certification_id = c.id),
  'snowflake-2026-12', 'order', 'performance-querying', true,
$$Un utilisateur exécute un SELECT. Remettez dans l'ordre les endroits où Snowflake cherche les données, du premier consulté au dernier.$$,
$$A user runs a SELECT. Put in order the places where Snowflake looks for the data, from first checked to last.$$,
$$["Le cache de résultats de la couche Cloud Services","Le cache local (SSD) de l'entrepôt virtuel","Le stockage distant (micro-partitions dans le stockage objet du cloud)"]$$::jsonb,
$$["The Cloud Services layer's result cache","The virtual warehouse's local (SSD) cache","Remote storage (micro-partitions in cloud object storage)"]$$::jsonb,
'{0,1,2}',
$$Snowflake vérifie d'abord le cache de résultats : si la même requête a déjà été exécutée sur des données inchangées (dans les 24 dernières heures), le résultat revient sans même démarrer l'entrepôt. Sinon, l'entrepôt lit les micro-partitions déjà présentes sur son disque local (cache de l'entrepôt), qui se vide quand l'entrepôt est suspendu. Ce qui manque est enfin lu depuis le stockage distant, le plus lent des trois.$$,
$$Snowflake first checks the result cache: if the same query already ran on unchanged data (within the last 24 hours), the result comes back without even starting the warehouse. Otherwise, the warehouse reads the micro-partitions already on its local disk (warehouse cache), which is cleared when the warehouse suspends. Whatever is missing is finally read from remote storage, the slowest of the three.$$
from public.certifications c where c.slug = 'snowflake'
on conflict (source_ref) do nothing;

-- P5. Scale out (multi-cluster) vs scale up (2 answers)
insert into public.quiz_questions
  (certification_id, position, source_ref, type, domain, exam_only,
   question, question_en, options, options_en, correct_indexes, explanation, explanation_en)
select c.id,
  (select coalesce(max(position), 0) + 1 from public.quiz_questions where certification_id = c.id),
  'snowflake-2026-13', 'choice', 'performance-querying', true,
$$Dans quelles deux situations faut-il ajouter des clusters à un entrepôt multi-cluster (scale out) plutôt qu'augmenter sa taille (scale up) ?$$,
$$In which two situations should you add clusters to a multi-cluster warehouse (scale out) rather than increase its size (scale up)?$$,
$$["Une seule requête de transformation très complexe est lente.","Des requêtes restent en file d'attente parce que trop d'utilisateurs interrogent l'entrepôt en même temps.","Le Query Profile d'une requête montre des octets déversés (spilled) vers le stockage distant.","Chaque matin à 9 h, des dizaines d'utilisateurs de tableaux de bord se connectent simultanément.","Le chargement d'un seul gros fichier prend trop de temps."]$$::jsonb,
$$["A single, very complex transformation query is slow.","Queries are queuing because too many users query the warehouse at the same time.","A query's Query Profile shows bytes spilled to remote storage.","Every morning at 9 a.m., dozens of dashboard users connect at the same time.","Loading a single large file takes too long."]$$::jsonb,
'{1,3}',
$$Le scale out (multi-cluster) répond à la concurrence : des clusters supplémentaires absorbent les requêtes en file d'attente quand beaucoup d'utilisateurs arrivent en même temps, comme au pic de 9 h. Le scale up (taille supérieure) répond à la complexité d'une requête : plus de mémoire et de calcul pour une requête lourde, ce qui réduit aussi le déversement (spilling). Un seul gros fichier ne se parallélise pas bien : il vaut mieux le découper en fichiers de 100 à 250 Mo.$$,
$$Scaling out (multi-cluster) addresses concurrency: extra clusters absorb queued queries when many users arrive at once, as at the 9 a.m. peak. Scaling up (larger size) addresses query complexity: more memory and compute for a heavy query, which also reduces spilling. A single large file doesn't parallelize well: it's better to split it into 100-250 MB files.$$
from public.certifications c where c.slug = 'snowflake'
on conflict (source_ref) do nothing;

-- P6. QUALIFY (choice)
insert into public.quiz_questions
  (certification_id, position, source_ref, type, domain, exam_only,
   question, question_en, options, options_en, correct_indexes, explanation, explanation_en)
select c.id,
  (select coalesce(max(position), 0) + 1 from public.quiz_questions where certification_id = c.id),
  'snowflake-2026-14', 'choice', 'performance-querying', true,
$$Vous devez garder, pour chaque client, uniquement sa commande la plus récente :

SELECT customer_id, order_id, order_date
FROM orders
… ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY order_date DESC) = 1;

Quelle clause permet de filtrer directement sur le résultat de la fonction de fenêtrage, sans sous-requête ?$$,
$$You need to keep only each customer's most recent order:

SELECT customer_id, order_id, order_date
FROM orders
… ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY order_date DESC) = 1;

Which clause filters directly on the window function's result, without a subquery?$$,
$$["WHERE","HAVING","QUALIFY","GROUP BY"]$$::jsonb,
$$["WHERE","HAVING","QUALIFY","GROUP BY"]$$::jsonb,
'{2}',
$$QUALIFY filtre les lignes après le calcul des fonctions de fenêtrage, comme HAVING le fait après GROUP BY. WHERE est évalué avant les fonctions de fenêtrage et ne peut donc pas les utiliser. HAVING filtre des groupes issus d'un GROUP BY, pas des lignes numérotées par ROW_NUMBER. Sans QUALIFY, il faudrait une sous-requête ou une CTE.$$,
$$QUALIFY filters rows after window functions are computed, as HAVING does after GROUP BY. WHERE is evaluated before window functions, so it can't use them. HAVING filters groups from a GROUP BY, not rows numbered by ROW_NUMBER. Without QUALIFY, you'd need a subquery or a CTE.$$
from public.certifications c where c.slug = 'snowflake'
on conflict (source_ref) do nothing;

-- ===========================================================================
-- Account management & data governance (6)
-- ===========================================================================

-- G1. Row access policy (hotspot)
insert into public.quiz_questions
  (certification_id, position, source_ref, type, domain, exam_only,
   question, question_en, blanks, blanks_en, explanation, explanation_en)
select c.id,
  (select coalesce(max(position), 0) + 1 from public.quiz_questions where certification_id = c.id),
  'snowflake-2026-15', 'hotspot', 'account-governance', true,
$$Les commerciaux ne doivent voir dans la table SALES que les lignes de leur région. La table REGION_MAPPING associe chaque rôle à une région. Complétez les commandes :

CREATE ROW ACCESS POLICY region_policy
  AS (region VARCHAR) ①
  -> EXISTS (SELECT 1 FROM region_mapping m
             WHERE m.role_name = CURRENT_ROLE() AND m.region = region);

ALTER TABLE sales ② region_policy ③ (region);$$,
$$Sales reps must only see their own region's rows in the SALES table. The REGION_MAPPING table maps each role to a region. Complete the commands:

CREATE ROW ACCESS POLICY region_policy
  AS (region VARCHAR) ①
  -> EXISTS (SELECT 1 FROM region_mapping m
             WHERE m.role_name = CURRENT_ROLE() AND m.region = region);

ALTER TABLE sales ② region_policy ③ (region);$$,
$$[{"label":"①","options":["RETURNS VARCHAR","RETURNS BOOLEAN","RETURNS TABLE"],"correctIndex":1},
  {"label":"②","options":["ADD ROW ACCESS POLICY","SET MASKING POLICY","SET TAG"],"correctIndex":0},
  {"label":"③","options":["USING","ON","FOR"],"correctIndex":1}]$$::jsonb,
$$[{"label":"①","options":["RETURNS VARCHAR","RETURNS BOOLEAN","RETURNS TABLE"],"correctIndex":1},
  {"label":"②","options":["ADD ROW ACCESS POLICY","SET MASKING POLICY","SET TAG"],"correctIndex":0},
  {"label":"③","options":["USING","ON","FOR"],"correctIndex":1}]$$::jsonb,
$$Une politique d'accès aux lignes renvoie toujours un BOOLEAN : TRUE, la ligne est visible ; FALSE, elle est masquée. On l'attache à une table avec ALTER TABLE … ADD ROW ACCESS POLICY nom ON (colonnes) : les colonnes listées sont passées en arguments à la politique. Une politique de masquage (SET MASKING POLICY) masque des valeurs de colonne mais ne filtre pas les lignes ; un tag ne protège rien à lui seul.$$,
$$A row access policy always returns a BOOLEAN: TRUE, the row is visible; FALSE, it's hidden. You attach it to a table with ALTER TABLE … ADD ROW ACCESS POLICY name ON (columns): the listed columns are passed as the policy's arguments. A masking policy (SET MASKING POLICY) masks column values but doesn't filter rows; a tag protects nothing on its own.$$
from public.certifications c where c.slug = 'snowflake'
on conflict (source_ref) do nothing;

-- G2. Masking policy by role (hotspot)
insert into public.quiz_questions
  (certification_id, position, source_ref, type, domain, exam_only,
   question, question_en, blanks, blanks_en, explanation, explanation_en)
select c.id,
  (select coalesce(max(position), 0) + 1 from public.quiz_questions where certification_id = c.id),
  'snowflake-2026-16', 'hotspot', 'account-governance', true,
$$Seul le rôle PII_READER doit voir les adresses e-mail de la table CUSTOMERS en clair ; les autres rôles voient « ***** ». Complétez les commandes :

CREATE MASKING POLICY email_mask AS (val STRING) RETURNS STRING ->
  CASE WHEN ① IN ('PII_READER') THEN val ELSE '*****' END;

ALTER TABLE customers ② email_mask;$$,
$$Only the PII_READER role must see the e-mail addresses in the CUSTOMERS table in clear text; other roles see "*****". Complete the commands:

CREATE MASKING POLICY email_mask AS (val STRING) RETURNS STRING ->
  CASE WHEN ① IN ('PII_READER') THEN val ELSE '*****' END;

ALTER TABLE customers ② email_mask;$$,
$$[{"label":"①","options":["CURRENT_WAREHOUSE()","CURRENT_DATABASE()","CURRENT_ROLE()"],"correctIndex":2},
  {"label":"②","options":["ADD ROW ACCESS POLICY","MODIFY COLUMN email SET MASKING POLICY","MODIFY COLUMN email SET TAG"],"correctIndex":1}]$$::jsonb,
$$[{"label":"①","options":["CURRENT_WAREHOUSE()","CURRENT_DATABASE()","CURRENT_ROLE()"],"correctIndex":2},
  {"label":"②","options":["ADD ROW ACCESS POLICY","MODIFY COLUMN email SET MASKING POLICY","MODIFY COLUMN email SET TAG"],"correctIndex":1}]$$::jsonb,
$$CURRENT_ROLE() renvoie le rôle actif de la session : la politique renvoie la valeur réelle pour PII_READER et la valeur masquée pour tous les autres. Une politique de masquage s'attache à une colonne avec ALTER TABLE … MODIFY COLUMN … SET MASKING POLICY. Le masquage est appliqué à la lecture, quelle que soit la requête : les données stockées ne changent pas. Une politique d'accès aux lignes filtrerait des lignes entières, et un tag seul ne masque rien.$$,
$$CURRENT_ROLE() returns the session's active role: the policy returns the real value for PII_READER and the masked value for everyone else. A masking policy is attached to a column with ALTER TABLE … MODIFY COLUMN … SET MASKING POLICY. Masking is applied at read time, whatever the query: the stored data doesn't change. A row access policy would filter whole rows, and a tag alone masks nothing.$$
from public.certifications c where c.slug = 'snowflake'
on conflict (source_ref) do nothing;

-- G3. Warehouse privileges (match)
insert into public.quiz_questions
  (certification_id, position, source_ref, type, domain, exam_only,
   question, question_en, pool, pool_en, targets, targets_en, explanation, explanation_en)
select c.id,
  (select coalesce(max(position), 0) + 1 from public.quiz_questions where certification_id = c.id),
  'snowflake-2026-17', 'match', 'account-governance', true,
$$Selon le principe du moindre privilège, faites glisser le privilège sur l'entrepôt virtuel ANALYTICS_WH à accorder pour chaque besoin.$$,
$$Following the principle of least privilege, drag the privilege on the ANALYTICS_WH virtual warehouse to grant for each need.$$,
$$["USAGE","OPERATE","MONITOR","MODIFY","OWNERSHIP"]$$::jsonb,
$$["USAGE","OPERATE","MONITOR","MODIFY","OWNERSHIP"]$$::jsonb,
$$[{"label":"Exécuter des requêtes avec l'entrepôt :","correctPoolIndex":0},
  {"label":"Démarrer, suspendre ou reprendre l'entrepôt :","correctPoolIndex":1},
  {"label":"Consulter l'historique des requêtes et la consommation de l'entrepôt :","correctPoolIndex":2},
  {"label":"Changer la taille de l'entrepôt :","correctPoolIndex":3}]$$::jsonb,
$$[{"label":"Run queries with the warehouse:","correctPoolIndex":0},
  {"label":"Start, suspend or resume the warehouse:","correctPoolIndex":1},
  {"label":"View the warehouse's query history and usage:","correctPoolIndex":2},
  {"label":"Change the warehouse's size:","correctPoolIndex":3}]$$::jsonb,
$$USAGE permet d'utiliser l'entrepôt pour exécuter des requêtes. OPERATE permet d'en changer l'état (démarrer, suspendre, reprendre) et d'annuler ses requêtes. MONITOR donne accès aux requêtes et à la consommation, sans rien pouvoir changer. MODIFY permet de modifier ses propriétés, dont la taille. OWNERSHIP donne le contrôle total (y compris supprimer l'entrepôt et accorder des droits) : c'est trop pour chacun de ces besoins.$$,
$$USAGE lets you use the warehouse to run queries. OPERATE lets you change its state (start, suspend, resume) and abort its queries. MONITOR gives access to queries and usage, without being able to change anything. MODIFY lets you change its properties, including size. OWNERSHIP gives full control (including dropping the warehouse and granting rights): too much for any of these needs.$$
from public.certifications c where c.slug = 'snowflake'
on conflict (source_ref) do nothing;

-- G4. Key-pair authentication setup (order)
insert into public.quiz_questions
  (certification_id, position, source_ref, type, domain, exam_only,
   question, question_en, options, options_en, correct_order, explanation, explanation_en)
select c.id,
  (select coalesce(max(position), 0) + 1 from public.quiz_questions where certification_id = c.id),
  'snowflake-2026-18', 'order', 'account-governance', true,
$$Un compte de service doit se connecter à Snowflake par authentification par paire de clés. Remettez les étapes de mise en place dans l'ordre.$$,
$$A service account must connect to Snowflake with key-pair authentication. Put the setup steps in order.$$,
$$["Générer une clé privée RSA","Générer la clé publique à partir de la clé privée","Assigner la clé publique à l'utilisateur avec ALTER USER … SET RSA_PUBLIC_KEY","Configurer le client avec la clé privée et se connecter"]$$::jsonb,
$$["Generate an RSA private key","Generate the public key from the private key","Assign the public key to the user with ALTER USER … SET RSA_PUBLIC_KEY","Configure the client with the private key and connect"]$$::jsonb,
'{0,1,2,3}',
$$La clé publique se dérive de la clé privée : la clé privée vient donc en premier. Snowflake ne connaît que la clé publique, enregistrée sur l'utilisateur avec ALTER USER … SET RSA_PUBLIC_KEY. Ce n'est qu'ensuite que le client (pilote, connecteur, SnowSQL) peut s'authentifier en signant avec la clé privée, qui ne quitte jamais le client. Un second emplacement, RSA_PUBLIC_KEY_2, permet de faire tourner les clés sans interruption.$$,
$$The public key is derived from the private key, so the private key comes first. Snowflake only knows the public key, stored on the user with ALTER USER … SET RSA_PUBLIC_KEY. Only then can the client (driver, connector, SnowSQL) authenticate by signing with the private key, which never leaves the client. A second slot, RSA_PUBLIC_KEY_2, allows rotating keys without downtime.$$
from public.certifications c where c.slug = 'snowflake'
on conflict (source_ref) do nothing;

-- G5. ACCOUNT_USAGE vs INFORMATION_SCHEMA (2 answers)
insert into public.quiz_questions
  (certification_id, position, source_ref, type, domain, exam_only,
   question, question_en, options, options_en, correct_indexes, explanation, explanation_en)
select c.id,
  (select coalesce(max(position), 0) + 1 from public.quiz_questions where certification_id = c.id),
  'snowflake-2026-19', 'choice', 'account-governance', true,
$$Quelles sont les deux affirmations vraies sur les vues SNOWFLAKE.ACCOUNT_USAGE, comparées à INFORMATION_SCHEMA ?$$,
$$Which two statements about the SNOWFLAKE.ACCOUNT_USAGE views, compared with INFORMATION_SCHEMA, are true?$$,
$$["Elles sont mises à jour en temps réel, sans aucune latence.","Elles conservent l'historique pendant un an.","Elles n'incluent pas les objets supprimés.","Leurs données arrivent avec une latence, de 45 minutes à 3 heures selon la vue.","Elles ne couvrent que la base de données courante."]$$::jsonb,
$$["They are updated in real time, with no latency.","They keep history for one year.","They don't include dropped objects.","Their data arrives with latency, from 45 minutes to 3 hours depending on the view.","They only cover the current database."]$$::jsonb,
'{1,3}',
$$ACCOUNT_USAGE couvre tout le compte, conserve un an d'historique et inclut les objets supprimés, mais avec une latence (2 heures pour la plupart des vues, de 45 minutes à 3 heures selon la vue). INFORMATION_SCHEMA est l'inverse : pas de latence, mais limité à une base de données, sans les objets supprimés, et avec un historique court (de 7 jours à 6 mois selon la fonction). Pour un audit sur plusieurs mois, on utilise ACCOUNT_USAGE ; pour l'état immédiat, INFORMATION_SCHEMA.$$,
$$ACCOUNT_USAGE covers the whole account, keeps one year of history and includes dropped objects, but with latency (2 hours for most views, 45 minutes to 3 hours depending on the view). INFORMATION_SCHEMA is the opposite: no latency, but limited to one database, without dropped objects, and with short history (7 days to 6 months depending on the function). For an audit over several months you use ACCOUNT_USAGE; for the immediate state, INFORMATION_SCHEMA.$$
from public.certifications c where c.slug = 'snowflake'
on conflict (source_ref) do nothing;

-- G6. Access to the SNOWFLAKE database (choice)
insert into public.quiz_questions
  (certification_id, position, source_ref, type, domain, exam_only,
   question, question_en, options, options_en, correct_indexes, explanation, explanation_en)
select c.id,
  (select coalesce(max(position), 0) + 1 from public.quiz_questions where certification_id = c.id),
  'snowflake-2026-20', 'choice', 'account-governance', true,
$$Le rôle FINOPS_ROLE doit interroger les vues de SNOWFLAKE.ACCOUNT_USAGE pour suivre la consommation de crédits. Le rôle ne doit pas recevoir de droits d'administration du compte. Que devez-vous faire ?$$,
$$The FINOPS_ROLE role must query the SNOWFLAKE.ACCOUNT_USAGE views to track credit consumption. The role must not receive account administration rights. What should you do?$$,
$$["Accorder le rôle ACCOUNTADMIN à FINOPS_ROLE.","Exécuter GRANT SELECT ON ALL TABLES IN DATABASE SNOWFLAKE TO ROLE finops_role.","Exécuter GRANT USAGE ON WAREHOUSE compute_wh TO ROLE finops_role.","Exécuter GRANT IMPORTED PRIVILEGES ON DATABASE SNOWFLAKE TO ROLE finops_role."]$$::jsonb,
$$["Grant the ACCOUNTADMIN role to FINOPS_ROLE.","Run GRANT SELECT ON ALL TABLES IN DATABASE SNOWFLAKE TO ROLE finops_role.","Run GRANT USAGE ON WAREHOUSE compute_wh TO ROLE finops_role.","Run GRANT IMPORTED PRIVILEGES ON DATABASE SNOWFLAKE TO ROLE finops_role."]$$::jsonb,
'{3}',
$$La base SNOWFLAKE est une base partagée par Snowflake : on n'y accorde pas de SELECT objet par objet, on accorde IMPORTED PRIVILEGES sur la base entière. Par défaut, seul ACCOUNTADMIN peut interroger ces vues et en accorder l'accès, mais donner ce rôle à FINOPS_ROLE violerait le moindre privilège. Pour un accès plus ciblé, Snowflake propose aussi des rôles de base de données (par exemple SNOWFLAKE.USAGE_VIEWER). L'usage d'un entrepôt est nécessaire pour exécuter les requêtes, mais ne donne aucun accès aux vues.$$,
$$The SNOWFLAKE database is a database shared by Snowflake: you don't grant SELECT object by object, you grant IMPORTED PRIVILEGES on the whole database. By default only ACCOUNTADMIN can query these views and grant access to them, but giving that role to FINOPS_ROLE would break least privilege. For narrower access, Snowflake also offers database roles (for example SNOWFLAKE.USAGE_VIEWER). Warehouse usage is needed to run queries, but gives no access to the views.$$
from public.certifications c where c.slug = 'snowflake'
on conflict (source_ref) do nothing;

-- ===========================================================================
-- Data loading, unloading & connectivity (5)
-- ===========================================================================

-- L1. CSV file format options (hotspot)
insert into public.quiz_questions
  (certification_id, position, source_ref, type, domain, exam_only,
   question, question_en, blanks, blanks_en, explanation, explanation_en)
select c.id,
  (select coalesce(max(position), 0) + 1 from public.quiz_questions where certification_id = c.id),
  'snowflake-2026-21', 'hotspot', 'data-loading', true,
$$Vous recevez des fichiers CSV avec une ligne d'en-tête, des champs texte parfois entourés de guillemets doubles (car ils contiennent des virgules), et la chaîne « N/A » pour les valeurs manquantes. Complétez le format de fichier :

CREATE FILE FORMAT csv_ff
  TYPE = CSV
  ①
  ②
  ③ ;$$,
$$You receive CSV files with a header row, text fields sometimes wrapped in double quotes (because they contain commas), and the string "N/A" for missing values. Complete the file format:

CREATE FILE FORMAT csv_ff
  TYPE = CSV
  ①
  ②
  ③ ;$$,
$$[{"label":"①","options":["SKIP_HEADER = 1","SKIP_BLANK_LINES = TRUE","HEADER = TRUE"],"correctIndex":0},
  {"label":"②","options":["FIELD_DELIMITER = '\"'","FIELD_OPTIONALLY_ENCLOSED_BY = '\"'","ESCAPE = '\"'"],"correctIndex":1},
  {"label":"③","options":["TRIM_SPACE = TRUE","REPLACE_INVALID_CHARACTERS = TRUE","NULL_IF = ('N/A')"],"correctIndex":2}]$$::jsonb,
$$[{"label":"①","options":["SKIP_HEADER = 1","SKIP_BLANK_LINES = TRUE","HEADER = TRUE"],"correctIndex":0},
  {"label":"②","options":["FIELD_DELIMITER = '\"'","FIELD_OPTIONALLY_ENCLOSED_BY = '\"'","ESCAPE = '\"'"],"correctIndex":1},
  {"label":"③","options":["TRIM_SPACE = TRUE","REPLACE_INVALID_CHARACTERS = TRUE","NULL_IF = ('N/A')"],"correctIndex":2}]$$::jsonb,
$$SKIP_HEADER = 1 ignore la première ligne au chargement (HEADER = TRUE est une option de déchargement, pas de chargement). FIELD_OPTIONALLY_ENCLOSED_BY = '"' indique que certains champs sont entourés de guillemets : les virgules qu'ils contiennent ne sont alors pas prises pour des séparateurs. Faire du guillemet le séparateur de champs casserait la lecture. NULL_IF = ('N/A') convertit la chaîne « N/A » en NULL. TRIM_SPACE supprime les espaces autour des valeurs, et REPLACE_INVALID_CHARACTERS remplace les caractères UTF-8 invalides.$$,
$$SKIP_HEADER = 1 skips the first line when loading (HEADER = TRUE is an unloading option, not a loading one). FIELD_OPTIONALLY_ENCLOSED_BY = '"' says some fields are wrapped in quotes: the commas inside them aren't taken as separators. Making the quote the field delimiter would break parsing. NULL_IF = ('N/A') converts the string "N/A" to NULL. TRIM_SPACE strips spaces around values, and REPLACE_INVALID_CHARACTERS replaces invalid UTF-8 characters.$$
from public.certifications c where c.slug = 'snowflake'
on conflict (source_ref) do nothing;

-- L2. PUT to a table stage, LIST, COPY (hotspot)
insert into public.quiz_questions
  (certification_id, position, source_ref, type, domain, exam_only,
   question, question_en, blanks, blanks_en, explanation, explanation_en)
select c.id,
  (select coalesce(max(position), 0) + 1 from public.quiz_questions where certification_id = c.id),
  'snowflake-2026-22', 'hotspot', 'data-loading', true,
$$Vous devez charger le fichier local /tmp/orders.csv dans la table ORDERS en passant par le stage de table d'ORDERS. Vous travaillez avec SnowSQL. Complétez les commandes :

① file:///tmp/orders.csv ② ;
③ @%orders;
COPY INTO orders FILE_FORMAT = (FORMAT_NAME = 'csv_ff');$$,
$$You need to load the local file /tmp/orders.csv into the ORDERS table through ORDERS' table stage. You work with SnowSQL. Complete the commands:

① file:///tmp/orders.csv ② ;
③ @%orders;
COPY INTO orders FILE_FORMAT = (FORMAT_NAME = 'csv_ff');$$,
$$[{"label":"① Envoi du fichier :","options":["GET","PUT","COPY INTO"],"correctIndex":1},
  {"label":"② Destination :","options":["@~","@orders","@%orders"],"correctIndex":2},
  {"label":"③ Vérifier que le fichier est dans le stage :","options":["LIST","DESCRIBE STAGE","SHOW STAGES"],"correctIndex":0}]$$::jsonb,
$$[{"label":"① Upload the file:","options":["GET","PUT","COPY INTO"],"correctIndex":1},
  {"label":"② Destination:","options":["@~","@orders","@%orders"],"correctIndex":2},
  {"label":"③ Check the file is in the stage:","options":["LIST","DESCRIBE STAGE","SHOW STAGES"],"correctIndex":0}]$$::jsonb,
$$PUT envoie un fichier local vers un stage interne (et le compresse en gzip par défaut) ; GET fait l'inverse. @%orders désigne le stage de la table ORDERS, @~ le stage de l'utilisateur et @orders un stage nommé ORDERS. LIST @%orders affiche les fichiers présents dans le stage. DESCRIBE STAGE montre les propriétés d'un stage, et SHOW STAGES liste des stages, pas leurs fichiers. Un COPY INTO orders sans clause FROM lit justement le stage de la table.$$,
$$PUT uploads a local file to an internal stage (and gzip-compresses it by default); GET does the opposite. @%orders is the ORDERS table stage, @~ the user stage and @orders a stage named ORDERS. LIST @%orders shows the files in the stage. DESCRIBE STAGE shows a stage's properties, and SHOW STAGES lists stages, not their files. A COPY INTO orders with no FROM clause reads precisely the table stage.$$
from public.certifications c where c.slug = 'snowflake'
on conflict (source_ref) do nothing;

-- L3. COPY INTO options (match)
insert into public.quiz_questions
  (certification_id, position, source_ref, type, domain, exam_only,
   question, question_en, pool, pool_en, targets, targets_en, explanation, explanation_en)
select c.id,
  (select coalesce(max(position), 0) + 1 from public.quiz_questions where certification_id = c.id),
  'snowflake-2026-23', 'match', 'data-loading', true,
$$Faites glisser l'option de COPY INTO <table> qui répond à chaque besoin.$$,
$$Drag the COPY INTO <table> option that meets each need.$$,
$$["PURGE = TRUE","FORCE = TRUE","MATCH_BY_COLUMN_NAME = CASE_INSENSITIVE","TRUNCATECOLUMNS = TRUE","ON_ERROR = CONTINUE","VALIDATION_MODE = RETURN_ERRORS"]$$::jsonb,
$$["PURGE = TRUE","FORCE = TRUE","MATCH_BY_COLUMN_NAME = CASE_INSENSITIVE","TRUNCATECOLUMNS = TRUE","ON_ERROR = CONTINUE","VALIDATION_MODE = RETURN_ERRORS"]$$::jsonb,
$$[{"label":"Supprimer les fichiers du stage une fois chargés avec succès :","correctPoolIndex":0},
  {"label":"Recharger des fichiers déjà chargés et inchangés :","correctPoolIndex":1},
  {"label":"Charger des fichiers Parquet en associant les colonnes par leur nom :","correctPoolIndex":2},
  {"label":"Couper les textes plus longs que la colonne cible au lieu d'échouer :","correctPoolIndex":3}]$$::jsonb,
$$[{"label":"Delete files from the stage once successfully loaded:","correctPoolIndex":0},
  {"label":"Reload files that were already loaded and haven't changed:","correctPoolIndex":1},
  {"label":"Load Parquet files by matching columns by name:","correctPoolIndex":2},
  {"label":"Truncate text longer than the target column instead of failing:","correctPoolIndex":3}]$$::jsonb,
$$PURGE = TRUE supprime du stage les fichiers chargés avec succès. Snowflake garde 64 jours de métadonnées de chargement et ignore les fichiers déjà chargés : FORCE = TRUE les recharge quand même (attention aux doublons). MATCH_BY_COLUMN_NAME associe les colonnes du fichier (Parquet, Avro, ORC, JSON…) à celles de la table par leur nom. TRUNCATECOLUMNS = TRUE coupe les chaînes trop longues. ON_ERROR gère les lignes en erreur, et VALIDATION_MODE valide les fichiers sans rien charger.$$,
$$PURGE = TRUE deletes successfully loaded files from the stage. Snowflake keeps 64 days of load metadata and skips files already loaded: FORCE = TRUE reloads them anyway (watch for duplicates). MATCH_BY_COLUMN_NAME matches file columns (Parquet, Avro, ORC, JSON…) to the table's columns by name. TRUNCATECOLUMNS = TRUE cuts strings that are too long. ON_ERROR handles rows in error, and VALIDATION_MODE validates files without loading anything.$$
from public.certifications c where c.slug = 'snowflake'
on conflict (source_ref) do nothing;

-- L4. Recommended file size for bulk loading (choice)
insert into public.quiz_questions
  (certification_id, position, source_ref, type, domain, exam_only,
   question, question_en, options, options_en, correct_indexes, explanation, explanation_en)
select c.id,
  (select coalesce(max(position), 0) + 1 from public.quiz_questions where certification_id = c.id),
  'snowflake-2026-24', 'choice', 'data-loading', true,
$$Vous préparez un chargement en masse (COPY INTO) de plusieurs centaines de gigaoctets. Pour tirer le meilleur parti du chargement en parallèle, quelle taille de fichier Snowflake recommande-t-il ?$$,
$$You are preparing a bulk load (COPY INTO) of several hundred gigabytes. To make the most of parallel loading, which file size does Snowflake recommend?$$,
$$["Moins de 1 Mo par fichier","Environ 100 à 250 Mo par fichier, compressé","Au moins 5 Go par fichier","Un seul fichier contenant toutes les données"]$$::jsonb,
$$["Less than 1 MB per file","Roughly 100-250 MB per file, compressed","At least 5 GB per file","A single file containing all the data"]$$::jsonb,
'{1}',
$$Snowflake recommande des fichiers d'environ 100 à 250 Mo compressés. Chaque fichier est traité par un fil d'exécution de l'entrepôt : de nombreux fichiers de taille moyenne répartissent bien le travail. Des fichiers minuscules multiplient le coût de gestion par fichier, et des fichiers énormes ne se répartissent pas, ce qui laisse une partie de l'entrepôt inutilisée.$$,
$$Snowflake recommends files of roughly 100-250 MB compressed. Each file is processed by one of the warehouse's threads: many medium-sized files spread the work well. Tiny files multiply the per-file overhead, and huge files can't be spread, leaving part of the warehouse idle.$$
from public.certifications c where c.slug = 'snowflake'
on conflict (source_ref) do nothing;

-- L5. Schema detection (2 answers)
insert into public.quiz_questions
  (certification_id, position, source_ref, type, domain, exam_only,
   question, question_en, options, options_en, correct_indexes, explanation, explanation_en)
select c.id,
  (select coalesce(max(position), 0) + 1 from public.quiz_questions where certification_id = c.id),
  'snowflake-2026-25', 'choice', 'data-loading', true,
$$Des fichiers Parquet comportant plus de 200 colonnes arrivent dans un stage. Vous devez créer la table cible sans écrire la liste des colonnes à la main. Quelles sont les deux fonctionnalités à combiner ?$$,
$$Parquet files with more than 200 columns land in a stage. You need to create the target table without writing the column list by hand. Which two features should you combine?$$,
$$["La fonction INFER_SCHEMA","VALIDATION_MODE = RETURN_ALL_ERRORS","La commande LIST","CREATE TABLE … USING TEMPLATE","DESCRIBE STAGE"]$$::jsonb,
$$["The INFER_SCHEMA function","VALIDATION_MODE = RETURN_ALL_ERRORS","The LIST command","CREATE TABLE … USING TEMPLATE","DESCRIBE STAGE"]$$::jsonb,
'{0,3}',
$$INFER_SCHEMA lit les métadonnées des fichiers en stage (Parquet, Avro, ORC, JSON, CSV) et renvoie les noms et types de colonnes. CREATE TABLE … USING TEMPLATE (SELECT ARRAY_AGG(OBJECT_CONSTRUCT(*)) FROM TABLE(INFER_SCHEMA(…))) crée la table directement à partir de ce résultat. VALIDATION_MODE vérifie des fichiers avant chargement, LIST affiche les fichiers d'un stage et DESCRIBE STAGE ses propriétés : aucun ne décrit les colonnes.$$,
$$INFER_SCHEMA reads the metadata of staged files (Parquet, Avro, ORC, JSON, CSV) and returns column names and types. CREATE TABLE … USING TEMPLATE (SELECT ARRAY_AGG(OBJECT_CONSTRUCT(*)) FROM TABLE(INFER_SCHEMA(…))) creates the table directly from that result. VALIDATION_MODE checks files before loading, LIST shows a stage's files and DESCRIBE STAGE its properties: none of them describe the columns.$$
from public.certifications c where c.slug = 'snowflake'
on conflict (source_ref) do nothing;

-- ===========================================================================
-- Data collaboration (3)
-- ===========================================================================

-- C1. Share commands, provider and consumer sides (hotspot)
insert into public.quiz_questions
  (certification_id, position, source_ref, type, domain, exam_only,
   question, question_en, blanks, blanks_en, explanation, explanation_en)
select c.id,
  (select coalesce(max(position), 0) + 1 from public.quiz_questions where certification_id = c.id),
  'snowflake-2026-26', 'hotspot', 'data-collaboration', true,
$$Vous partagez la base SALES_DB avec un compte partenaire de la même région. Complétez les commandes, côté fournisseur puis côté consommateur :

-- Fournisseur
CREATE SHARE sales_share;
GRANT USAGE ON DATABASE sales_db ① sales_share;
GRANT USAGE ON SCHEMA sales_db.public ① sales_share;
GRANT SELECT ON TABLE sales_db.public.orders ① sales_share;
ALTER SHARE sales_share ② ACCOUNTS = partner_org.partner_acct;

-- Consommateur
CREATE DATABASE partner_sales ③ provider_org.provider_acct.sales_share;$$,
$$You share the SALES_DB database with a partner account in the same region. Complete the commands, on the provider side and then the consumer side:

-- Provider
CREATE SHARE sales_share;
GRANT USAGE ON DATABASE sales_db ① sales_share;
GRANT USAGE ON SCHEMA sales_db.public ① sales_share;
GRANT SELECT ON TABLE sales_db.public.orders ① sales_share;
ALTER SHARE sales_share ② ACCOUNTS = partner_org.partner_acct;

-- Consumer
CREATE DATABASE partner_sales ③ provider_org.provider_acct.sales_share;$$,
$$[{"label":"①","options":["TO ROLE","TO SHARE","TO ACCOUNT"],"correctIndex":1},
  {"label":"②","options":["ADD","GRANT","ENABLE"],"correctIndex":0},
  {"label":"③","options":["CLONE","USING","FROM SHARE"],"correctIndex":2}]$$::jsonb,
$$[{"label":"①","options":["TO ROLE","TO SHARE","TO ACCOUNT"],"correctIndex":1},
  {"label":"②","options":["ADD","GRANT","ENABLE"],"correctIndex":0},
  {"label":"③","options":["CLONE","USING","FROM SHARE"],"correctIndex":2}]$$::jsonb,
$$Un share reçoit des privilèges comme un rôle, avec GRANT … TO SHARE : USAGE sur la base et le schéma, puis SELECT sur les objets partagés. ALTER SHARE … ADD ACCOUNTS ajoute les comptes consommateurs (SET remplacerait toute la liste). Côté consommateur, CREATE DATABASE … FROM SHARE crée une base en lecture seule qui pointe vers les données du fournisseur, sans copie. On ne peut pas cloner une base partagée.$$,
$$A share receives privileges like a role, with GRANT … TO SHARE: USAGE on the database and schema, then SELECT on the shared objects. ALTER SHARE … ADD ACCOUNTS adds consumer accounts (SET would replace the whole list). On the consumer side, CREATE DATABASE … FROM SHARE creates a read-only database pointing to the provider's data, with no copy. A shared database can't be cloned.$$
from public.certifications c where c.slug = 'snowflake'
on conflict (source_ref) do nothing;

-- C2. Collaboration options (match)
insert into public.quiz_questions
  (certification_id, position, source_ref, type, domain, exam_only,
   question, question_en, pool, pool_en, targets, targets_en, explanation, explanation_en)
select c.id,
  (select coalesce(max(position), 0) + 1 from public.quiz_questions where certification_id = c.id),
  'snowflake-2026-27', 'match', 'data-collaboration', true,
$$Faites glisser la solution de collaboration Snowflake adaptée à chaque situation.$$,
$$Drag the Snowflake collaboration solution that fits each situation.$$,
$$["Compte lecteur (reader account)","Partage direct (direct share)","Listing avec réplication automatique (Cross-Cloud Auto-Fulfillment)","Data Clean Room","Copie des données dans un export CSV"]$$::jsonb,
$$["Reader account","Direct share","Listing with Cross-Cloud Auto-Fulfillment","Data Clean Room","Copy of the data in a CSV export"]$$::jsonb,
$$[{"label":"Le partenaire n'a pas de compte Snowflake et doit seulement lire les données :","correctPoolIndex":0},
  {"label":"Le partenaire a un compte Snowflake dans la même région et le même cloud :","correctPoolIndex":1},
  {"label":"Des consommateurs sont répartis sur d'autres régions et d'autres clouds :","correctPoolIndex":2},
  {"label":"Deux entreprises veulent mesurer le recouvrement de leurs clients sans voir les données brutes de l'autre :","correctPoolIndex":3}]$$::jsonb,
$$[{"label":"The partner has no Snowflake account and only needs to read the data:","correctPoolIndex":0},
  {"label":"The partner has a Snowflake account in the same region and cloud:","correctPoolIndex":1},
  {"label":"Consumers are spread across other regions and clouds:","correctPoolIndex":2},
  {"label":"Two companies want to measure their customer overlap without seeing each other's raw data:","correctPoolIndex":3}]$$::jsonb,
$$Un compte lecteur est créé et payé par le fournisseur pour un partenaire sans compte Snowflake ; il est en lecture seule. Le partage direct fonctionne entre comptes de la même région et du même cloud, sans copie. Pour atteindre d'autres régions ou clouds, un listing avec Cross-Cloud Auto-Fulfillment réplique automatiquement les données là où sont les consommateurs. Une Data Clean Room permet des analyses communes (recouvrement, agrégats) sans exposer les données brutes de chaque partie. Un export CSV crée une copie figée et non gouvernée.$$,
$$A reader account is created and paid for by the provider for a partner with no Snowflake account; it's read-only. A direct share works between accounts in the same region and cloud, with no copy. To reach other regions or clouds, a listing with Cross-Cloud Auto-Fulfillment automatically replicates the data where consumers are. A Data Clean Room allows joint analysis (overlap, aggregates) without exposing each party's raw data. A CSV export creates a frozen, ungoverned copy.$$
from public.certifications c where c.slug = 'snowflake'
on conflict (source_ref) do nothing;

-- C3. What a consumer can do with shared data (2 answers)
insert into public.quiz_questions
  (certification_id, position, source_ref, type, domain, exam_only,
   question, question_en, options, options_en, correct_indexes, explanation, explanation_en)
select c.id,
  (select coalesce(max(position), 0) + 1 from public.quiz_questions where certification_id = c.id),
  'snowflake-2026-28', 'choice', 'data-collaboration', true,
$$Votre compte consomme une base de données reçue par Secure Data Sharing. Quelles sont les deux affirmations vraies ?$$,
$$Your account consumes a database received through Secure Data Sharing. Which two statements are true?$$,
$$["Vous pouvez cloner la base partagée pour la modifier.","Les objets partagés sont en lecture seule.","Vous pouvez repartager la base avec un autre compte.","Votre compte ne paie pas le stockage des données partagées, seulement le calcul des requêtes.","Le Time Travel est disponible sur les objets partagés."]$$::jsonb,
$$["You can clone the shared database to modify it.","Shared objects are read-only.","You can re-share the database with another account.","Your account doesn't pay for storage of the shared data, only for query compute.","Time Travel is available on shared objects."]$$::jsonb,
'{1,3}',
$$Les données partagées restent chez le fournisseur : le consommateur y accède en lecture seule et ne paie que le calcul de ses entrepôts, pas le stockage. Une base partagée ne peut être ni clonée ni repartagée à d'autres comptes, et le Time Travel n'y est pas disponible. Pour transformer ces données, on les copie dans ses propres tables (CREATE TABLE … AS SELECT).$$,
$$Shared data stays with the provider: the consumer accesses it read-only and pays only for its warehouses' compute, not storage. A shared database can be neither cloned nor re-shared with other accounts, and Time Travel isn't available on it. To transform the data, you copy it into your own tables (CREATE TABLE … AS SELECT).$$
from public.certifications c where c.slug = 'snowflake'
on conflict (source_ref) do nothing;
