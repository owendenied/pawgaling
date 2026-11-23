"use client";

import { Component, type ReactNode } from "react";

/**
 * Keeps a Rive failure (no WebGL2, a runtime error) inside the avatar: the
 * Rive scene unmounts, `onError` runs so the drawn pet takes over, and the
 * rest of the screen carries on.
 */
export class RiveBoundary extends Component<
  { children: ReactNode; onError: () => void },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch() {
    this.props.onError();
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}
