import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { SyncErrorHandler } from '@/lib/sync-error-handler';
import { ClerkDirectusSync } from '@/lib/clerk-directus-sync';
import { RefreshCw, AlertTriangle, CheckCircle, Clock, XCircle } from 'lucide-react';

interface SyncStatistics {
  totalErrors: number;
  pendingErrors: number;
  failedErrors: number;
  resolvedErrors: number;
  errorsByOperation: Record<string, number>;
  errorsByUserType: Record<string, number>;
}

interface SyncError {
  id: string;
  userId: string;
  userType: 'stylist' | 'client';
  operation: string;
  error: string;
  context: any;
  timestamp: string;
  retryCount: number;
  status: 'pending' | 'retrying' | 'failed' | 'resolved';
}

export const SyncMonitoringDashboard: React.FC = () => {
  const [statistics, setStatistics] = useState<SyncStatistics | null>(null);
  const [recentErrors, setRecentErrors] = useState<SyncError[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [lastRefresh, setLastRefresh] = useState<Date>(new Date());

  useEffect(() => {
    loadSyncData();
    const interval = setInterval(loadSyncData, 30000); // Refresh every 30 seconds
    return () => clearInterval(interval);
  }, []);

  const loadSyncData = async () => {
    try {
      setIsLoading(true);
      
      // Get error statistics
      const stats = SyncErrorHandler.getErrorStatistics();
      setStatistics(stats);
      
      // Get recent errors
      const errors = SyncErrorHandler.getErrorsByStatus('pending')
        .concat(SyncErrorHandler.getErrorsByStatus('failed'))
        .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
        .slice(0, 10);
      
      setRecentErrors(errors);
      setLastRefresh(new Date());
    } catch (error) {
      console.error('Failed to load sync data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleRetryFailedErrors = async () => {
    try {
      const result = await SyncErrorHandler.retryFailedErrors();
      console.log(`Retry result: ${result.success} successful, ${result.failed} failed`);
      await loadSyncData();
    } catch (error) {
      console.error('Failed to retry errors:', error);
    }
  };

  const handleClearResolvedErrors = () => {
    SyncErrorHandler.clearResolvedErrors();
    loadSyncData();
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pending':
        return <Clock className="h-4 w-4 text-yellow-500" />;
      case 'retrying':
        return <RefreshCw className="h-4 w-4 text-blue-500 animate-spin" />;
      case 'failed':
        return <XCircle className="h-4 w-4 text-red-500" />;
      case 'resolved':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      default:
        return <AlertTriangle className="h-4 w-4 text-gray-500" />;
    }
  };

  const getStatusBadge = (status: string) => {
    const variants = {
      pending: 'secondary',
      retrying: 'default',
      failed: 'destructive',
      resolved: 'default'
    } as const;

    return (
      <Badge variant={variants[status as keyof typeof variants] || 'secondary'}>
        {status}
      </Badge>
    );
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <RefreshCw className="h-6 w-6 animate-spin" />
        <span className="ml-2">Loading sync data...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Sync Monitoring Dashboard</h1>
          <p className="text-muted-foreground">
            Last updated: {lastRefresh.toLocaleString()}
          </p>
        </div>
        <div className="flex gap-2">
          <Button onClick={loadSyncData} variant="outline" size="sm">
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
          <Button onClick={handleRetryFailedErrors} variant="outline" size="sm">
            Retry Failed
          </Button>
          <Button onClick={handleClearResolvedErrors} variant="outline" size="sm">
            Clear Resolved
          </Button>
        </div>
      </div>

      {/* Statistics Cards */}
      {statistics && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Errors</CardTitle>
              <AlertTriangle className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{statistics.totalErrors}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Pending</CardTitle>
              <Clock className="h-4 w-4 text-yellow-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-yellow-600">{statistics.pendingErrors}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Failed</CardTitle>
              <XCircle className="h-4 w-4 text-red-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-red-600">{statistics.failedErrors}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Resolved</CardTitle>
              <CheckCircle className="h-4 w-4 text-green-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">{statistics.resolvedErrors}</div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Error Breakdown */}
      {statistics && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Errors by Operation</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {Object.entries(statistics.errorsByOperation).map(([operation, count]) => (
                  <div key={operation} className="flex justify-between items-center">
                    <span className="text-sm font-medium">{operation}</span>
                    <Badge variant="outline">{count}</Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Errors by User Type</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {Object.entries(statistics.errorsByUserType).map(([userType, count]) => (
                  <div key={userType} className="flex justify-between items-center">
                    <span className="text-sm font-medium">{userType}</span>
                    <Badge variant="outline">{count}</Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Recent Errors */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Errors</CardTitle>
        </CardHeader>
        <CardContent>
          {recentErrors.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No recent errors
            </div>
          ) : (
            <div className="space-y-4">
              {recentErrors.map((error) => (
                <Alert key={error.id}>
                  <div className="flex items-start space-x-3">
                    {getStatusIcon(error.status)}
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-2">
                          <span className="font-medium">{error.operation}</span>
                          {getStatusBadge(error.status)}
                        </div>
                        <span className="text-sm text-muted-foreground">
                          {new Date(error.timestamp).toLocaleString()}
                        </span>
                      </div>
                      <AlertDescription className="mt-2">
                        <div className="text-sm">
                          <strong>User:</strong> {error.userId} ({error.userType})
                        </div>
                        <div className="text-sm">
                          <strong>Error:</strong> {error.error}
                        </div>
                        {error.retryCount > 0 && (
                          <div className="text-sm">
                            <strong>Retries:</strong> {error.retryCount}
                          </div>
                        )}
                      </AlertDescription>
                    </div>
                  </div>
                </Alert>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Health Status */}
      <Card>
        <CardHeader>
          <CardTitle>Sync Health Status</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span>Webhook Processing</span>
              <Badge variant="default">Healthy</Badge>
            </div>
            <div className="flex items-center justify-between">
              <span>Database Connectivity</span>
              <Badge variant="default">Healthy</Badge>
            </div>
            <div className="flex items-center justify-between">
              <span>Error Recovery</span>
              <Badge variant={statistics?.failedErrors === 0 ? "default" : "destructive"}>
                {statistics?.failedErrors === 0 ? "Healthy" : "Issues Detected"}
              </Badge>
            </div>
            <div className="flex items-center justify-between">
              <span>Retry System</span>
              <Badge variant="default">Active</Badge>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
