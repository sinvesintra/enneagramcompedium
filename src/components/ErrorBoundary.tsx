import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
  variant?: 'fullscreen' | 'section' | 'modal';
  title?: string;
  description?: string;
  actionLabel?: string;
  onReset?: () => void;
  resetKey?: string | number | boolean | null;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = {
    hasError: false,
    errorMessage: '',
  };

  static getDerivedStateFromError(error: Error): State {
    const message = error.message?.trim() || 'Something went wrong.';
    return { hasError: true, errorMessage: message };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Application Error:', error, info);
  }

  componentDidUpdate(prevProps: Props): void {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false, errorMessage: '' });
    }
  }

  private handleReset = (): void => {
    this.setState({ hasError: false, errorMessage: '' });
    if (this.props.onReset) {
      this.props.onReset();
    } else if ((this.props.variant ?? 'fullscreen') === 'fullscreen') {
      window.location.reload();
    }
  };

  render(): ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    if (this.props.fallback) {
      return this.props.fallback;
    }

    const variant = this.props.variant ?? 'fullscreen';

    if (variant === 'section') {
      const heading = this.props.title ?? 'Archive temporarily unavailable';
      const detail =
        this.props.description ??
        'We encountered an unexpected display issue while rendering this section.';
      const actionLabel = this.props.actionLabel ?? 'Try Again';

      return (
        <div
          role="alert"
          className="bg-[var(--danger-bg)] border border-[var(--danger-border)] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div className="space-y-1 min-w-0">
            <h3 className="font-masthead text-lg font-bold text-[var(--danger-text)]">
              {heading}
            </h3>
            <p className="text-sm text-[var(--danger-text)]/90 leading-relaxed">
              {detail}
            </p>
          </div>
          <button
            type="button"
            onClick={this.handleReset}
            className="h-9 px-4 self-start sm:self-center inline-flex items-center justify-center border border-[var(--danger-border)] bg-[var(--bg-surface)] text-[var(--danger-text)] hover:bg-[var(--bg-hover)]/60 font-mono text-[10.5px] uppercase tracking-[0.12em] whitespace-nowrap shrink-0 cursor-pointer transition-colors"
          >
            {actionLabel}
          </button>
        </div>
      );
    }

    if (variant === 'modal') {
      const heading = this.props.title ?? 'Could not display this piece';
      const detail =
        this.props.description ??
        'Something unexpected occurred while opening this contribution.';
      const actionLabel = this.props.actionLabel ?? 'Close Reader';

      return (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55"
          onClick={this.handleReset}
        >
          <div
            className="w-full max-w-md bg-[var(--bg-surface)] border border-[var(--border-strong)] p-6 sm:p-7 space-y-4 surface-elevation"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="font-masthead text-xl font-bold text-[var(--text-primary)]">
              {heading}
            </h2>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              {detail}
            </p>
            <button
              type="button"
              onClick={this.handleReset}
              className="h-9 px-4 inline-flex items-center justify-center bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] font-mono text-[10.5px] uppercase tracking-[0.12em] cursor-pointer transition-colors"
            >
              {actionLabel}
            </button>
          </div>
        </div>
      );
    }

    return (
      <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] flex items-center justify-center px-6">
        <div className="max-w-md w-full bg-[var(--bg-surface)] border border-[var(--border-line)] p-8">
          <h1 className="font-serif text-xl font-medium text-[var(--text-primary)]">
            {this.props.title ?? 'Unable to load'}
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-[var(--text-secondary)]">
            {this.props.description ?? this.state.errorMessage}
          </p>
          <button
            type="button"
            onClick={this.handleReset}
            className="mt-6 px-4 py-2 text-sm font-medium bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] transition-colors whitespace-nowrap cursor-pointer"
          >
            {this.props.actionLabel ?? 'Reload'}
          </button>
        </div>
      </div>
    );
  }
}
