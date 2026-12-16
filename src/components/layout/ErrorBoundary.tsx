import { Component, type ReactNode } from 'react';

/** Last-resort fallback so a rendering error never leaves a blank page. */
export class ErrorBoundary extends Component<{ children: ReactNode; fallback: ReactNode; resetKey: string }, { error: boolean }> {
  state = { error: false };
  static getDerivedStateFromError() {
    return { error: true };
  }
  componentDidCatch(error: unknown) {
    // A page file from an older deploy is gone: reload once to fetch the new version.
    const msg = error instanceof Error ? error.message : String(error);
    if (!/dynamically imported module|Importing a module script failed|Loading chunk|error loading/i.test(msg)) return;
    try {
      if (sessionStorage.getItem('mansoorah.reloaded')) return;
      sessionStorage.setItem('mansoorah.reloaded', '1');
    } catch {
      return;
    }
    window.location.reload();
  }
  componentDidUpdate(prev: { resetKey: string }) {
    if (prev.resetKey !== this.props.resetKey && this.state.error) this.setState({ error: false });
  }
  render() {
    return this.state.error ? this.props.fallback : this.props.children;
  }
}
