import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  public state: State = { hasError: false, message: '' };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error?.message || 'Unexpected rendering error' };
  }

  public componentDidCatch(error: Error) {
    console.error('Game runtime error:', error);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: '#070708',
            color: '#e8e3dc',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '24px',
            textAlign: 'center',
            fontFamily: 'system-ui, -apple-system, sans-serif',
          }}
        >
          <h1 style={{ fontSize: '24px', fontWeight: 800, letterSpacing: '0.12em', marginBottom: '12px' }}>
            GRANNY — RECOVERY
          </h1>
          <p style={{ fontSize: '13px', opacity: 0.78, maxWidth: '360px', marginBottom: '20px', lineHeight: 1.5 }}>
            {this.state.message}
          </p>
          <button
            onClick={() => {
              try {
                localStorage.removeItem('granny_underground_options_v1');
              } catch {
                // ignore
              }
              window.location.reload();
            }}
            style={{
              padding: '10px 22px',
              backgroundColor: '#5e1714',
              color: '#f2ece4',
              border: '1px solid rgba(255,255,255,0.28)',
              fontSize: '13px',
              fontWeight: 700,
              letterSpacing: '0.12em',
              cursor: 'pointer',
            }}
          >
            RELOAD GAME
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
