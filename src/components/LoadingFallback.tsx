import React from 'react';

interface LoadingFallbackProps {
  message?: string;
  showRetry?: boolean;
  onRetry?: () => void;
}

const LoadingFallback: React.FC<LoadingFallbackProps> = ({ 
  message = "Loading...", 
  showRetry = false, 
  onRetry 
}) => {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="text-center p-8">
        <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-primary mx-auto mb-6"></div>
        <h2 className="text-2xl font-display text-foreground mb-4">{message}</h2>
        <p className="text-muted-foreground mb-6">
          If this takes too long, the server might be starting up. Please wait a moment.
        </p>
        {showRetry && onRetry && (
          <button
            onClick={onRetry}
            className="px-6 py-3 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors"
          >
            Retry
          </button>
        )}
      </div>
    </div>
  );
};

export default LoadingFallback;
