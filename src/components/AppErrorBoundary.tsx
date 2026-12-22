import { Component, type ReactNode } from "react";
import { isChunkLoadError, reloadOnceForNewVersion } from "../lib/chunkReload";

interface State {
  failed: boolean;
}

export default class AppErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { failed: false };

  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    console.error("App crashed", error);
    if (isChunkLoadError(error)) reloadOnceForNewVersion();
  }

  render() {
    if (!this.state.failed) return this.props.children;
    const fr = !navigator.language?.toLowerCase().startsWith("en");
    return (
      <section className="mx-auto max-w-md px-6 py-24 text-center">
        <p className="font-display text-lg font-semibold text-ink">
          {fr ? "Oups, la page n'a pas pu s'afficher." : "Oops, this page couldn't be displayed."}
        </p>
        <p className="mt-2 text-sm text-muted">
          {fr ? "Une nouvelle version du site est peut-être en ligne." : "A new version of the site may be live."}
        </p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="mt-6 rounded-full bg-teal px-5 py-2 text-sm font-semibold text-white"
        >
          {fr ? "Recharger la page" : "Reload the page"}
        </button>
      </section>
    );
  }
}
