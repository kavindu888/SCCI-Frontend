import { Component } from 'react';

// Catches any render-time JavaScript error in the subtree and shows a diagnostic
// card instead of a blank white screen. The error message and component stack are
// displayed so the developer can immediately see what went wrong.
export class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null, info: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    this.setState({ info });
    console.error('[SCCI ErrorBoundary] Caught render error:', error, info);
  }

  render() {
    const { error, info } = this.state;
    if (error) {
      return (
        <div
          style={{
            minHeight: '100vh',
            background: '#090b10',
            color: '#f1f5f9',
            fontFamily: 'system-ui, sans-serif',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '2rem',
            gap: '1.5rem',
          }}
        >
          <div
            style={{
              width: '100%',
              maxWidth: '720px',
              background: '#0f1117',
              border: '1px solid #ef4444',
              borderRadius: '12px',
              padding: '2rem',
            }}
          >
            <h2 style={{ color: '#ef4444', marginBottom: '0.5rem', fontSize: '1.25rem', fontWeight: 700 }}>
              ⚠️ SCCI Portal — Component Error
            </h2>
            <p style={{ color: '#94a3b8', marginBottom: '1.5rem', fontSize: '0.875rem' }}>
              A JavaScript error prevented this page from rendering. The error details below will help pinpoint the fix.
            </p>

            <div
              style={{
                background: '#1e1e2e',
                border: '1px solid #334155',
                borderRadius: '8px',
                padding: '1rem',
                marginBottom: '1rem',
              }}
            >
              <p style={{ color: '#f87171', fontWeight: 600, marginBottom: '0.5rem', fontSize: '0.875rem' }}>
                Error:
              </p>
              <pre style={{ color: '#fca5a5', whiteSpace: 'pre-wrap', fontSize: '0.8rem', margin: 0 }}>
                {error?.toString()}
              </pre>
            </div>

            {info?.componentStack && (
              <div
                style={{
                  background: '#1e1e2e',
                  border: '1px solid #334155',
                  borderRadius: '8px',
                  padding: '1rem',
                  marginBottom: '1.5rem',
                  maxHeight: '300px',
                  overflowY: 'auto',
                }}
              >
                <p style={{ color: '#93c5fd', fontWeight: 600, marginBottom: '0.5rem', fontSize: '0.875rem' }}>
                  Component Stack:
                </p>
                <pre style={{ color: '#bfdbfe', whiteSpace: 'pre-wrap', fontSize: '0.75rem', margin: 0 }}>
                  {info.componentStack}
                </pre>
              </div>
            )}

            <button
              onClick={() => {
                this.setState({ error: null, info: null });
                window.location.href = '/';
              }}
              style={{
                background: '#2563eb',
                color: 'white',
                border: 'none',
                borderRadius: '8px',
                padding: '0.6rem 1.5rem',
                cursor: 'pointer',
                fontWeight: 600,
                fontSize: '0.875rem',
                marginRight: '0.75rem',
              }}
            >
              ← Back to Dashboard
            </button>
            <button
              onClick={() => this.setState({ error: null, info: null })}
              style={{
                background: '#334155',
                color: 'white',
                border: 'none',
                borderRadius: '8px',
                padding: '0.6rem 1.5rem',
                cursor: 'pointer',
                fontWeight: 600,
                fontSize: '0.875rem',
              }}
            >
              Try Again
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

