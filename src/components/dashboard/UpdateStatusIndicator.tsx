import React from 'react';
import { CheckCircle, XCircle, Loader2, AlertCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

interface UpdateStatusIndicatorProps {
  status: 'idle' | 'loading' | 'success' | 'error';
  message?: string;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

export const UpdateStatusIndicator: React.FC<UpdateStatusIndicatorProps> = ({
  status,
  message,
  className = '',
  size = 'md'
}) => {
  const sizeClasses = {
    sm: 'w-4 h-4',
    md: 'w-5 h-5',
    lg: 'w-6 h-6'
  };

  const getStatusIcon = () => {
    switch (status) {
      case 'loading':
        return <Loader2 className={cn(sizeClasses[size], 'animate-spin text-blue-600')} />;
      case 'success':
        return <CheckCircle className={cn(sizeClasses[size], 'text-green-600')} />;
      case 'error':
        return <XCircle className={cn(sizeClasses[size], 'text-red-600')} />;
      default:
        return null;
    }
  };

  const getStatusText = () => {
    switch (status) {
      case 'loading':
        return 'Updating...';
      case 'success':
        return 'Updated successfully';
      case 'error':
        return 'Update failed';
      default:
        return '';
    }
  };

  const getStatusColor = () => {
    switch (status) {
      case 'loading':
        return 'text-blue-600';
      case 'success':
        return 'text-green-600';
      case 'error':
        return 'text-red-600';
      default:
        return 'text-muted-foreground';
    }
  };

  if (status === 'idle') {
    return null;
  }

  return (
    <div className={cn('flex items-center space-x-2', className)}>
      {getStatusIcon()}
      <span className={cn('text-sm font-medium', getStatusColor())}>
        {message || getStatusText()}
      </span>
    </div>
  );
};

interface UpdateStatusToastProps {
  status: 'success' | 'error';
  title: string;
  description?: string;
  onClose?: () => void;
}

export const UpdateStatusToast: React.FC<UpdateStatusToastProps> = ({
  status,
  title,
  description,
  onClose
}) => {
  const isSuccess = status === 'success';
  
  return (
    <div className={cn(
      'fixed top-4 right-4 z-50 max-w-sm w-full bg-background border rounded-lg shadow-lg p-4',
      isSuccess ? 'border-green-200 bg-green-50' : 'border-red-200 bg-red-50'
    )}>
      <div className="flex items-start space-x-3">
        <div className="flex-shrink-0">
          {isSuccess ? (
            <CheckCircle className="w-5 h-5 text-green-600" />
          ) : (
            <XCircle className="w-5 h-5 text-red-600" />
          )}
        </div>
        <div className="flex-1 min-w-0">
          <h4 className={cn(
            'text-sm font-medium',
            isSuccess ? 'text-green-800' : 'text-red-800'
          )}>
            {title}
          </h4>
          {description && (
            <p className={cn(
              'mt-1 text-sm',
              isSuccess ? 'text-green-700' : 'text-red-700'
            )}>
              {description}
            </p>
          )}
        </div>
        {onClose && (
          <button
            onClick={onClose}
            className="flex-shrink-0 ml-4 text-gray-400 hover:text-gray-600"
          >
            <XCircle className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
};

interface RetryButtonProps {
  onRetry: () => void;
  disabled?: boolean;
  className?: string;
}

export const RetryButton: React.FC<RetryButtonProps> = ({
  onRetry,
  disabled = false,
  className = ''
}) => {
  return (
    <button
      onClick={onRetry}
      disabled={disabled}
      className={cn(
        'inline-flex items-center px-3 py-1.5 text-sm font-medium text-red-700 bg-red-100 border border-red-300 rounded-md hover:bg-red-200 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed',
        className
      )}
    >
      <AlertCircle className="w-4 h-4 mr-1.5" />
      Retry
    </button>
  );
};
