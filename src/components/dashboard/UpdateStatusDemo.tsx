import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useUpdateStatus } from '@/hooks/useUpdateStatus';
import { UpdateStatusIndicator, UpdateStatusToast, RetryButton } from './UpdateStatusIndicator';

export const UpdateStatusDemo: React.FC = () => {
  const [showToast, setShowToast] = useState(false);
  const [toastStatus, setToastStatus] = useState<'success' | 'error'>('success');
  
  const updateStatus = useUpdateStatus({
    onSuccess: () => {
      setToastStatus('success');
      setShowToast(true);
      setTimeout(() => setShowToast(false), 5000);
    },
    onError: () => {
      setToastStatus('error');
      setShowToast(true);
      setTimeout(() => setShowToast(false), 7000);
    }
  });

  const simulateSuccess = async () => {
    await updateStatus.executeUpdate(
      async () => {
        // Simulate API call
        await new Promise(resolve => setTimeout(resolve, 2000));
        return { message: 'Update successful!' };
      },
      'Update completed successfully!'
    );
  };

  const simulateError = async () => {
    await updateStatus.executeUpdate(
      async () => {
        // Simulate API call that fails
        await new Promise(resolve => setTimeout(resolve, 2000));
        throw new Error('Network error occurred');
      },
      'Update failed!'
    );
  };

  const simulateRetry = async () => {
    await updateStatus.retry(
      async () => {
        // Simulate API call that might succeed on retry
        await new Promise(resolve => setTimeout(resolve, 1000));
        if (Math.random() > 0.5) {
          return { message: 'Retry successful!' };
        } else {
          throw new Error('Still failing');
        }
      },
      'Retry successful!',
      'Retry failed!'
    );
  };

  return (
    <div className="space-y-6">
      <Card className="bg-background border-strandly-brown/30 shadow-warm">
        <CardHeader>
          <CardTitle className="text-xl font-display text-foreground flex items-center justify-between">
            <span>Update Status Demo</span>
            <UpdateStatusIndicator 
              status={updateStatus.status} 
              message={updateStatus.error?.message}
              size="sm"
            />
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Button
              onClick={simulateSuccess}
              disabled={updateStatus.isLoading}
              variant="hero"
              className="w-full"
            >
              {updateStatus.isLoading ? 'Updating...' : 'Simulate Success'}
            </Button>
            
            <Button
              onClick={simulateError}
              disabled={updateStatus.isLoading}
              variant="destructive"
              className="w-full"
            >
              {updateStatus.isLoading ? 'Updating...' : 'Simulate Error'}
            </Button>
            
            <Button
              onClick={simulateRetry}
              disabled={!updateStatus.canRetry}
              variant="secondary"
              className="w-full"
            >
              Retry ({updateStatus.retryCount}/{3})
            </Button>
          </div>

          {updateStatus.isError && updateStatus.canRetry && (
            <div className="flex items-center justify-center space-x-4 p-4 bg-red-50 border border-red-200 rounded-lg">
              <span className="text-red-700">Update failed. Would you like to retry?</span>
              <RetryButton onRetry={simulateRetry} />
            </div>
          )}

          <div className="text-sm text-muted-foreground space-y-2">
            <p><strong>Status:</strong> {updateStatus.status}</p>
            <p><strong>Retry Count:</strong> {updateStatus.retryCount}</p>
            <p><strong>Can Retry:</strong> {updateStatus.canRetry ? 'Yes' : 'No'}</p>
            {updateStatus.error && (
              <p><strong>Error:</strong> {updateStatus.error.message}</p>
            )}
          </div>
        </CardContent>
      </Card>

      {showToast && (
        <UpdateStatusToast
          status={toastStatus}
          title={toastStatus === 'success' ? 'Success!' : 'Error!'}
          description={toastStatus === 'success' ? 'Your update was successful.' : 'Your update failed. Please try again.'}
          onClose={() => setShowToast(false)}
        />
      )}
    </div>
  );
};
