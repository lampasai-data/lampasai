import { supabase } from "./supabase";

// Links in the e-mails sent from the admin carry ?mail=<token>, one random
// token per copy, tied to nobody. It is counted, then taken out of the address
// before the app starts, so it is never shared, bookmarked or read elsewhere.
export function recordMailClick() {
  const url = new URL(window.location.href);
  const token = url.searchParams.get("mail");
  if (!token || !/^[0-9a-f-]{36}$/i.test(token)) return;
  url.searchParams.delete("mail");
  window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
  // The French and English pages count as the same one.
  const path = url.pathname.replace(/^\/en(?=\/|$)/, "").replace(/\/+$/, "") || "/";
  supabase?.rpc("record_email_click", { p_token: token, p_path: path }).then(
    () => {},
    () => {}
  );
}
