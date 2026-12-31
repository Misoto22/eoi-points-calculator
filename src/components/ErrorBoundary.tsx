'use client';

import { Component } from 'react';
import type { ReactNode, ErrorInfo } from 'react';
import { Button } from '@misoto22/folio';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

export default class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="mx-auto mt-32 max-w-md px-6 text-center">
          <h1 className="m-0 text-3xl font-medium tracking-[-0.03em]">Something went wrong</h1>
          <p className="mt-3 mb-6 text-sm text-muted">Refresh the page to continue. Your entries are saved in this browser.</p>
          <Button
            onClick={() => {
              this.setState({ hasError: false });
              window.location.reload();
            }}
          >
            Refresh
          </Button>
        </div>
      );
    }

    return this.props.children;
  }
}
