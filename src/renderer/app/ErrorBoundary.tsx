import { Component, type ErrorInfo, type ReactNode } from 'react';
import { Button, Card } from '../ui';

interface ErrorBoundaryProps {
  children: ReactNode;
  title?: string;
  reloadLabel?: string;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error.message };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    void window.studyPlanner?.log?.error({
      scope: 'ErrorBoundary',
      message: `${error.message} | ${info.componentStack ?? ''}`,
    });
  }

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div style={{ padding: 'var(--space-8)' }}>
          <Card title={this.props.title ?? 'Something went wrong'}>
            <p className="sp-error-text">{this.state.message}</p>
            <Button variant="primary" onClick={() => window.location.reload()}>
              {this.props.reloadLabel ?? 'Reload'}
            </Button>
          </Card>
        </div>
      );
    }
    return this.props.children;
  }
}
