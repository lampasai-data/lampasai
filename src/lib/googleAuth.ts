// Sign in with Google without going through the Supabase project's own domain.
//
// The browser is sent to Google's regular full-page account chooser (the wide
// desktop one) with `redirect_uri` set to this site, so the page reads
// "Accéder à l'application lampasai.com". Google sends the person back here
// with an ID token in the URL fragment, which is handed to Supabase
// (signInWithIdToken). No pop-up, no Google script, no server of ours involved.
//
// Needs, in the Google Cloud web client: this site's root as an authorized
// redirect URI (https://lampasai.com/ and http://localhost:5173/).
import { supabase } from "./supabase";

// Public identifier, not a secret: the web client Supabase's Google provider uses.
export const GOOGLE_WEB_CLIENT_ID =
  "25529673636-33uke9nfpf9g21li3opvr7u67oiib78q.apps.googleusercontent.com";

const FLOW_KEY = "lampasai_google_flow";
// Marks a callback that already failed once, so a failure falls back to the
// Supabase redirect a single time instead of looping.
const FALLBACK_KEY = "lampasai_google_fallback";

interface Flow {
  state: string;
  nonce: string; // raw; Google gets its SHA-256
  path: string;
}

const hex = (bytes: Uint8Array) => Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");

async function sha256Hex(value: string) {
  return hex(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value))));
}

export async function startGoogleSignIn(): Promise<void> {
  const flow: Flow = {
    state: hex(crypto.getRandomValues(new Uint8Array(16))),
    nonce: hex(crypto.getRandomValues(new Uint8Array(32))),
    path: window.location.pathname + window.location.search,
  };
  sessionStorage.setItem(FLOW_KEY, JSON.stringify(flow));
  const params = new URLSearchParams({
    client_id: GOOGLE_WEB_CLIENT_ID,
    redirect_uri: window.location.origin + "/",
    response_type: "id_token",
    scope: "openid email profile",
    nonce: await sha256Hex(flow.nonce),
    state: flow.state,
    prompt: "select_account",
  });
  window.location.assign(`https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`);
}

// What Google sent back, taken out of the address before the first render.
let callback: { flow: Flow; idToken: string | null } | null = null;

/**
 * Called before the app starts. Google can only send people back to the site's
 * root: put the address of the page they were on back at once, so the site
 * opens on it instead of showing the home page while the sign-in completes.
 */
export function takeGoogleCallback(): void {
  const params = new URLSearchParams(window.location.hash.slice(1));
  if (!params.has("id_token") && !params.has("error")) return;
  const raw = sessionStorage.getItem(FLOW_KEY);
  if (!raw) return;
  const flow = JSON.parse(raw) as Flow;
  // Not the answer to the sign-in this browser started.
  if (params.get("state") !== flow.state) return;
  sessionStorage.removeItem(FLOW_KEY);
  callback = { flow, idToken: params.get("id_token") };
  window.history.replaceState(null, "", flow.path);
}

/** A sign-in is waiting to be finished (not one cancelled on Google's page). */
export const hasGoogleCallback = () => Boolean(callback?.idToken);

/**
 * Finishes the sign-in when Google just sent the person back. `onFailure` is
 * called when the exchange fails. Without an ID token they cancelled on
 * Google's page: nothing to do, they are already back where they were.
 */
export async function completeGoogleSignIn(onFailure: () => void): Promise<void> {
  const pending = callback;
  callback = null;
  if (!pending?.idToken || !supabase) return;
  const { error } = await supabase.auth.signInWithIdToken({ provider: "google", token: pending.idToken, nonce: pending.flow.nonce });
  if (error) {
    console.error("Google ID-token sign-in failed", error);
    onFailure();
  }
}

export const googleFallbackUsed = () => sessionStorage.getItem(FALLBACK_KEY) === "1";
export const markGoogleFallbackUsed = () => sessionStorage.setItem(FALLBACK_KEY, "1");
export const clearGoogleFallback = () => sessionStorage.removeItem(FALLBACK_KEY);
