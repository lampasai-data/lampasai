import { lazy, useState } from "react";
import { LOADED, PAGES, type PageName } from "./pages";

/**
 * A page downloaded only when needed. Once its code is here it renders at
 * once: React.lazy alone still shows "Chargement…" for 300 ms in that case.
 */
export function lazyPage(name: PageName) {
  const Lazy = lazy(PAGES[name] as () => Promise<{ default: React.ComponentType }>);
  return function Page() {
    const [Component] = useState(() => LOADED[name] ?? Lazy);
    return <Component />;
  };
}
