import { logger } from '@/utils/logger';

import React, { Component, ReactNode } from 'react';
import { AlertTriangle, RefreshCw, Home } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error?: Error;
}

class SignInErrorBoundaryClass extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    logger.error('SignIn Error Boundary caught an error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback || <SignInErrorFallback error={this.state.error} />;
    }

    return this.props.children;
  }
}

const SignInErrorFallback: React.FC<{ error?: Error }> = ({ error }) => {
  const navigate = useNavigate();

  const handleRetry = () => {
    window.location.reload();
  };

  const handleGoHome = () => {
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8 text-center animate-fade-in">
        <div className="space-y-6">
          <div className="flex justify-center">
            <div className="w-20 h-20 bg-destructive/10 rounded-full flex items-center justify-center">
              <AlertTriangle className="h-10 w-10 text-destructive" />
            </div>
          </div>
          
          <div className="space-y-3">
            <h1 className="text-3xl font-display text-foreground">
              Oops! Something went wrong
            </h1>
            <p className="text-muted-foreground">
              We encountered an error while loading the sign-in page. Please try again.
            </p>
            {error && (
              <details className="text-left bg-muted/50 rounded-lg p-4 mt-4">
                <summary className="cursor-pointer text-sm font-medium text-muted-foreground hover:text-foreground">
                  Error Details
                </summary>
                <pre className="mt-2 text-xs text-muted-foreground whitespace-pre-wrap">
                  {error.message}
                </pre>
              </details>
            )}
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <button
              onClick={handleRetry}
              className="flex-1 bg-primary hover:bg-primary/90 text-primary-foreground font-medium py-3 px-6 rounded-lg transition-all duration-200 shadow-warm hover:shadow-elegant flex items-center justify-center space-x-2"
            >
              <RefreshCw className="h-4 w-4" />
              <span>Try Again</span>
            </button>
            <button
              onClick={handleGoHome}
              className="flex-1 bg-background border border-border/50 hover:bg-muted text-foreground font-medium py-3 px-6 rounded-lg transition-all duration-200 flex items-center justify-center space-x-2"
            >
              <Home className="h-4 w-4" />
              <span>Go Home</span>
            </button>
          </div>
          
          <p className="text-sm text-muted-foreground">
            If this problem persists, please{' '}
            <button className="text-primary hover:text-primary/80 font-medium underline">
              contact support
            </button>
          </p>
        </div>
      </div>
    </div>
  );
};

const SignInErrorBoundary: React.FC<Props> = (props) => {
  return <SignInErrorBoundaryClass {...props} />;
};

export default SignInErrorBoundary;

