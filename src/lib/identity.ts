// Name and picture of the signed-in person, as shown in the top bar. Remembered
// in this browser so a page load shows them at once, instead of a sign-in
// button, then initials, then the picture. Display only: access, plan and
// admin rights always come from the server.
export interface Identity {
  id: string;
  firstName: string | null;
  avatarUrl: string | null;
}

const KEY = "lampasai-identity";

export function rememberedIdentity(): Identity | null {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "null") as Identity | null;
    return saved?.id ? saved : null;
  } catch {
    return null;
  }
}

export function rememberIdentity(identity: Identity | null) {
  try {
    if (identity) localStorage.setItem(KEY, JSON.stringify(identity));
    else localStorage.removeItem(KEY);
  } catch {
    // Storage blocked: the bar just fills in a moment later.
  }
}

/** Waits for a picture to be ready to show, never longer than `max` ms. */
export function preloadImage(src: string | null, max = 800): Promise<void> {
  if (!src) return Promise.resolve();
  return new Promise((resolve) => {
    const img = new Image();
    img.referrerPolicy = "no-referrer";
    img.onload = img.onerror = () => resolve();
    img.src = src;
    setTimeout(resolve, max);
  });
}
