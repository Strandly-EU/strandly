import { logger } from '@/utils/logger';

// Service Integration Test Component
// This component tests the complete service management flow from dashboard to client display

import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  CheckCircle, 
  XCircle, 
  Loader2, 
  RefreshCw,
  Database
} from 'lucide-react';
import { simpleDirectusApi } from '@/lib/simple-directus-api';
import { createServiceSeeder } from '@/utils/seedServices';

interface TestResult {
  test: string;
  success: boolean;
  message: string;
  data?: any;
}

interface ServiceIntegrationTestProps {
  stylistId: number;
  onClose?: () => void;
}

export const ServiceIntegrationTest: React.FC<ServiceIntegrationTestProps> = ({
  stylistId,
  onClose
}) => {
  const [isRunning, setIsRunning] = useState(false);
  const [results, setResults] = useState<TestResult[]>([]);
  const [stylistData, setStylistData] = useState<any>(null);
  const [clientViewData, setClientViewData] = useState<any>(null);

  const runIntegrationTest = async () => {
    setIsRunning(true);
    setResults([]);
    
    const testResults: TestResult[] = [];
    
    try {
      // Test 1: Seed realistic services
      logger.debug('🧪 Test 1: Seeding realistic services');
      const seeder = createServiceSeeder(stylistId);
      const seedResult = await seeder.seedServices();
      
      testResults.push({
        test: 'Seed Services',
        success: seedResult.success,
        message: seedResult.success 
          ? `Seeded ${seedResult.services?.length || 0} services successfully`
          : `Failed to seed services: ${seedResult.error}`,
        data: seedResult.services
      });
      
      if (!seedResult.success) {
        throw new Error('Service seeding failed');
      }
      
      // Test 2: Verify services in stylist data
      logger.debug('🧪 Test 2: Verifying services in stylist data');
      const stylistResponse = await simpleDirectusApi.getStylistById(stylistId.toString());
      
      testResults.push({
        test: 'Stylist Data with Services',
        success: !!stylistResponse?.stylist?.services?.length,
        message: stylistResponse?.stylist?.services?.length 
          ? `Found ${stylistResponse.stylist.services.length} services in stylist data`
          : 'No services found in stylist data',
        data: stylistResponse?.stylist?.services
      });
      
      setStylistData(stylistResponse);
      
      // Test 3: Verify services in client discovery data
      logger.debug('🧪 Test 3: Verifying services in client discovery data');
      const stylistsResponse = await simpleDirectusApi.getStylists();
      const stylistInList = stylistsResponse.find(s => s.stylist.id === stylistId);
      
      testResults.push({
        test: 'Client Discovery Data',
        success: !!stylistInList?.stylist?.services?.length,
        message: stylistInList?.stylist?.services?.length
          ? `Found ${stylistInList.stylist.services.length} services in client discovery data`
          : 'No services found in client discovery data',
        data: stylistInList?.stylist?.services
      });
      
      setClientViewData(stylistInList);
      
      // Test 4: Verify service data structure
      logger.debug('🧪 Test 4: Verifying service data structure');
      const services = stylistInList?.stylist?.services || [];
      const hasValidServices = services.every((service: any) => 
        service.name && 
        service.description && 
        service.price && 
        typeof service.is_active === 'boolean'
      );
      
      testResults.push({
        test: 'Service Data Structure',
        success: hasValidServices,
        message: hasValidServices
          ? 'All services have valid data structure'
          : 'Some services have invalid data structure',
        data: services
      });
      
      // Test 5: Test service display in client view
      logger.debug('🧪 Test 5: Testing service display in client view');
      const canDisplayServices = services.length > 0 && services.some((s: any) => s.is_active);
      
      testResults.push({
        test: 'Service Display Ready',
        success: canDisplayServices,
        message: canDisplayServices
          ? 'Services are ready for display in client view'
          : 'No active services available for display',
        data: services.filter((s: any) => s.is_active)
      });
      
    } catch (error) {
      logger.error('❌ Integration test failed:', error);
      testResults.push({
        test: 'Integration Test',
        success: false,
        message: `Test failed: ${error instanceof Error ? error.message : 'Unknown error'}`
      });
    }
    
    setResults(testResults);
    setIsRunning(false);
  };

  const clearServices = async () => {
    try {
      const seeder = createServiceSeeder(stylistId);
      await seeder.clearServices();
      setStylistData(null);
      setClientViewData(null);
      setResults([]);
    } catch (error) {
      logger.error('Failed to clear services:', error);
    }
  };

  return (
    <Card className="w-full max-w-4xl mx-auto">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Database className="w-5 h-5" />
          Service Integration Test
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          Test the complete service management flow from dashboard to client display
        </p>
      </CardHeader>
      
      <CardContent className="space-y-6">
        {/* Test Controls */}
        <div className="flex gap-2">
          <Button
            onClick={runIntegrationTest}
            disabled={isRunning}
            className="bg-strandly-brown hover:bg-strandly-brown/90 text-white"
          >
            {isRunning ? (
              <Loader2 className="w-4 h-4 animate-spin mr-2" />
            ) : (
              <RefreshCw className="w-4 h-4 mr-2" />
            )}
            {isRunning ? 'Running Tests...' : 'Run Integration Test'}
          </Button>
          
          <Button
            onClick={clearServices}
            variant="outline"
            className="border-red-300 text-red-600 hover:bg-red-50"
          >
            Clear Services
          </Button>
          
          {onClose && (
            <Button
              onClick={onClose}
              variant="outline"
            >
              Close
            </Button>
          )}
        </div>

        {/* Test Results */}
        {results.length > 0 && (
          <div className="space-y-4">
            <h3 className="text-lg font-display text-foreground">Test Results</h3>
            <div className="space-y-2">
              {results.map((result, index) => (
                <div key={index} className="flex items-center gap-3 p-3 rounded-lg border border-strandly-brown/20">
                  {result.success ? (
                    <CheckCircle className="w-5 h-5 text-green-600" />
                  ) : (
                    <XCircle className="w-5 h-5 text-red-600" />
                  )}
                  <div className="flex-1">
                    <div className="font-medium text-foreground">{result.test}</div>
                    <div className="text-sm text-muted-foreground">{result.message}</div>
                  </div>
                  <Badge variant={result.success ? 'default' : 'destructive'}>
                    {result.success ? 'PASS' : 'FAIL'}
                  </Badge>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Stylist Data Preview */}
        {stylistData && (
          <div className="space-y-4">
            <h3 className="text-lg font-display text-foreground">Stylist Data Preview</h3>
            <Card className="bg-warm-beige/50">
              <CardContent className="p-4">
                <div className="space-y-2">
                  <div><strong>Stylist ID:</strong> {stylistData.stylist.id}</div>
                  <div><strong>Business Name:</strong> {stylistData.stylist.business_name || 'N/A'}</div>
                  <div><strong>Services Count:</strong> {stylistData.stylist.services?.length || 0}</div>
                  {stylistData.stylist.services?.length > 0 && (
                    <div>
                      <strong>Services:</strong>
                      <div className="flex flex-wrap gap-1 mt-1">
                        {stylistData.stylist.services.slice(0, 3).map((service: any, index: number) => (
                          <Badge key={index} variant="outline" className="text-xs">
                            {service.name}
                          </Badge>
                        ))}
                        {stylistData.stylist.services.length > 3 && (
                          <Badge variant="outline" className="text-xs">
                            +{stylistData.stylist.services.length - 3} more
                          </Badge>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Client View Data Preview */}
        {clientViewData && (
          <div className="space-y-4">
            <h3 className="text-lg font-display text-foreground">Client Discovery Data Preview</h3>
            <Card className="bg-warm-beige/50">
              <CardContent className="p-4">
                <div className="space-y-2">
                  <div><strong>Stylist ID:</strong> {clientViewData.stylist.id}</div>
                  <div><strong>Business Name:</strong> {clientViewData.stylist.business_name || 'N/A'}</div>
                  <div><strong>Services Count:</strong> {clientViewData.stylist.services?.length || 0}</div>
                  {clientViewData.stylist.services?.length > 0 && (
                    <div>
                      <strong>Services (as they appear to clients):</strong>
                      <div className="flex flex-wrap gap-1 mt-1">
                        {clientViewData.stylist.services.slice(0, 4).map((service: any, index: number) => (
                          <Badge key={index} variant="outline" className="text-xs bg-strandly-brown/15 text-strandly-brown border-strandly-brown/40">
                            {service.name}
                          </Badge>
                        ))}
                        {clientViewData.stylist.services.length > 4 && (
                          <Badge variant="outline" className="text-xs bg-warm-beige/50 text-cocoa-brown border-cocoa-brown/30">
                            +{clientViewData.stylist.services.length - 4} more
                          </Badge>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Instructions */}
        <div className="text-sm text-muted-foreground space-y-2">
          <p><strong>How to test:</strong></p>
          <ol className="list-decimal list-inside space-y-1 ml-4">
            <li>Click "Run Integration Test" to seed realistic services and test the flow</li>
            <li>Check the test results to ensure all components are working</li>
            <li>Navigate to the client discovery page to see services displayed</li>
            <li>Use "Clear Services" to remove test data when done</li>
          </ol>
        </div>
      </CardContent>
    </Card>
  );
};
