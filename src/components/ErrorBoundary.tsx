import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

/** Catches render errors so a single broken view never blanks the whole app. */
export default class ErrorBoundary extends React.Component<{ children: React.ReactNode }, { hasError: boolean }> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: Error) {
    console.error('[LFD] Unhandled UI error:', error);
    // Stale-tab recovery: after a rebuild/redeploy, an already-open tab may
    // request old JS chunk files that no longer exist. Reload once (at most
    // once per 30s) so visitors land on the current version automatically.
    const msg = `${error?.message ?? ''} ${error?.name ?? ''}`;
    const isChunkError = /dynamically imported module|module script|Unable to preload|Loading chunk|ChunkLoadError/i.test(msg);
    if (isChunkError) {
      try {
        const key = 'lfd_chunk_reload_at';
        const last = Number(sessionStorage.getItem(key) ?? 0);
        if (Date.now() - last > 30000) {
          sessionStorage.setItem(key, String(Date.now()));
          window.location.reload();
        }
      } catch { /* storage unavailable: fall through to the manual button */ }
    }
  }

  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <div className="flex min-h-[60vh] items-center justify-center px-4">
        <div className="card max-w-md p-8 text-center">
          <AlertTriangle className="mx-auto h-10 w-10 text-accent-500" />
          <h1 className="mt-4 text-lg font-extrabold text-navy">Something went wrong</h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Sorry, this part of the site hit an unexpected problem. Reloading usually fixes it.
          </p>
          <button onClick={() => window.location.reload()} className="btn-primary mt-6">
            <RotateCcw className="h-4 w-4" /> Reload Page
          </button>
        </div>
      </div>
    );
  }
}
