import { Component, type ReactNode } from "react";

interface Props {
  children: ReactNode;
  /** Opcional — UI a exibir caso o filho quebre. Se omitido, o bloco some silenciosamente. */
  fallback?: ReactNode;
  /** Rótulo para logs no console */
  label?: string;
}

interface State {
  hasError: boolean;
}

/**
 * Boundary local para isolar seções não-críticas (widgets externos,
 * HTML de terceiros, etc). Se algo quebrar, o restante da página
 * continua renderizando normalmente.
 */
export class SafeBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: unknown) {
    // eslint-disable-next-line no-console
    console.warn(`[SafeBoundary${this.props.label ? ` :: ${this.props.label}` : ""}] capturado:`, error);
  }

  render() {
    if (this.state.hasError) return this.props.fallback ?? null;
    return this.props.children;
  }
}
