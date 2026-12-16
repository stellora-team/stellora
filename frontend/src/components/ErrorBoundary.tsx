import { Component, type ErrorInfo, type ReactNode } from 'react';
import './ErrorBoundary.css';

type ErrorBoundaryProps = {
  children: ReactNode;
};

type ErrorBoundaryState = {
  hasError: boolean;
};

export default class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Критична помилка інтерфейсу Stellora:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className="stellora-recovery" role="alert">
          <div className="stellora-recovery-card">
            <span className="stellora-recovery-orb" aria-hidden="true">✦</span>
            <p className="stellora-recovery-eyebrow">ПЕРЕШКОДА В КОСМОСІ</p>
            <h1>Щось пішло не так</h1>
            <p>Сталася неочікувана помилка. Оновіть сторінку, щоб продовжити.</p>
            <button type="button" onClick={() => window.location.reload()}>
              Оновити сторінку
            </button>
          </div>
        </main>
      );
    }

    return this.props.children;
  }
}
