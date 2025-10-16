import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { ServiceCard } from './ServiceCard';
import { ServiceFormDialog } from './ServiceFormDialog';
import { useServices } from '@/hooks/useServices';
import { SimpleService, StylistWithProfileData } from '@/lib/simple-directus-api';
import { createServiceTestManager } from '@/utils/serviceTestUtils';
import { createServiceSeeder } from '@/utils/seedServices';
import { ServiceIntegrationTest } from '@/components/test/ServiceIntegrationTest';
import { createServiceDebugger } from '@/utils/serviceDebugUtils';
import { 
  Plus, 
  AlertCircle,
  Loader2,
  Briefcase,
  TestTube,
  Database,
  Eye,
  Bug
} from 'lucide-react';

interface ServiceManagementProps {
  stylistData: StylistWithProfileData;
  onUpdate?: () => void;
}

const ServiceManagement: React.FC<ServiceManagementProps> = ({ 
  stylistData, 
  onUpdate 
}) => {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingService, setEditingService] = useState<SimpleService | null>(null);
  const [isTesting, setIsTesting] = useState(false);
  const [testResults, setTestResults] = useState<any[]>([]);
  const [isSeeding, setIsSeeding] = useState(false);
  const [showIntegrationTest, setShowIntegrationTest] = useState(false);
  const [isDebugging, setIsDebugging] = useState(false);
  const [debugInfo, setDebugInfo] = useState<any>(null);

  const {
    services = [],
    loading,
    error,
    addService,
    updateService,
    deleteService,
    toggleActive,
    isAdding,
    isUpdating,
    deleteServiceMutation,
    toggleActiveMutation
  } = useServices(stylistData.stylist.id);

  // Ensure services is always an array
  const servicesArray: SimpleService[] = Array.isArray(services) ? services : [];

  const handleAddService = () => {
    setEditingService(null);
    setIsDialogOpen(true);
  };

  const handleEditService = (service: SimpleService) => {
    setEditingService(service);
    setIsDialogOpen(true);
  };

  const handleSaveService = async (serviceData: Omit<SimpleService, 'id'>) => {
    try {
      console.log('💾 Saving service:', serviceData);
      if (editingService) {
        console.log('✏️ Updating existing service:', editingService.id);
        await updateService(editingService.id, serviceData);
      } else {
        console.log('➕ Creating new service');
        await addService(serviceData);
      }
      console.log('✅ Service saved successfully');
      setIsDialogOpen(false);
      setEditingService(null);
      onUpdate?.();
    } catch (error) {
      console.error('Failed to save service:', error);
      // Error handling is now managed by React Query mutations
    }
  };

  const handleDeleteService = async (serviceId: number) => {
    if (window.confirm('Are you sure you want to delete this service? This action cannot be undone.')) {
      try {
        await deleteService(serviceId);
        onUpdate?.();
      } catch (error) {
        console.error('Failed to delete service:', error);
        // Error handling is now managed by React Query mutations
      }
    }
  };

  const handleToggleActive = async (serviceId: number, isActive: boolean) => {
    try {
      await toggleActive(serviceId, isActive);
      onUpdate?.();
    } catch (error) {
      console.error('Failed to toggle service status:', error);
      // Error handling is now managed by React Query mutations
    }
  };

  const handleRunTest = async () => {
    setIsTesting(true);
    setTestResults([]);
    
    try {
      console.log('🧪 Running service management test...');
      const testManager = createServiceTestManager(stylistData.stylist.id);
      const result = await testManager.runFullTest();
      
      setTestResults(result.results);
      console.log('🧪 Test completed:', result);
      
      // Refresh services after test
      if (result.success) {
        onUpdate?.();
      }
    } catch (error) {
      console.error('❌ Test failed:', error);
      setTestResults([{ test: 'error', success: false, error: error instanceof Error ? error.message : 'Unknown error' }]);
    } finally {
      setIsTesting(false);
    }
  };

  const handleSeedServices = async () => {
    setIsSeeding(true);
    
    try {
      console.log('🌱 Seeding realistic services...');
      const seeder = createServiceSeeder(stylistData.stylist.id);
      const result = await seeder.seedServices();
      
      if (result.success) {
        console.log('✅ Services seeded successfully:', result.services?.length);
        onUpdate?.();
      } else {
        console.error('❌ Seeding failed:', result.error);
      }
    } catch (error) {
      console.error('❌ Seeding failed:', error);
    } finally {
      setIsSeeding(false);
    }
  };

  const handleDebugServices = async () => {
    setIsDebugging(true);
    setDebugInfo(null);
    
    try {
      console.log('🐛 Debugging service flow...');
      const serviceDebugger = createServiceDebugger(stylistData.stylist.id);
      const debugResult = await serviceDebugger.debugServiceFlow();
      setDebugInfo(debugResult);
      console.log('🐛 Debug completed:', debugResult);
    } catch (error) {
      console.error('❌ Debug failed:', error);
    } finally {
      setIsDebugging(false);
    }
  };

  const handleFixServiceLinking = async () => {
    try {
      console.log('🔧 Fixing service linking...');
      const serviceDebugger = createServiceDebugger(stylistData.stylist.id);
      const result = await serviceDebugger.fixServiceLinking();
      
      if (result.success) {
        console.log('✅ Service linking fixed:', result.fixedCount, 'services linked');
        onUpdate?.();
      } else {
        console.error('❌ Failed to fix service linking:', result.error);
      }
    } catch (error) {
      console.error('❌ Fix failed:', error);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin text-strandly-brown mx-auto mb-4" />
          <p className="text-muted-foreground">Loading services...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <AlertCircle className="w-8 h-8 text-red-500 mx-auto mb-4" />
          <h3 className="text-lg font-display text-foreground mb-2">Failed to Load Services</h3>
          <p className="text-muted-foreground mb-4">
            {error.message || 'An error occurred while loading your services.'}
          </p>
          <Button
            onClick={() => window.location.reload()}
            variant="outline"
            className="border-strandly-brown/30 hover:bg-strandly-brown/10"
          >
            Try Again
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-display text-foreground">Service Management</h2>
          <p className="text-muted-foreground">
            Manage your service offerings, pricing, and availability
          </p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Button
            onClick={handleDebugServices}
            disabled={isDebugging}
            variant="outline"
            className="border-red-300 text-red-600 hover:bg-red-50 flex items-center gap-2 disabled:opacity-50"
          >
            {isDebugging ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Bug className="w-4 h-4" />
            )}
            {isDebugging ? 'Debugging...' : 'Debug Services'}
          </Button>
          <Button
            onClick={handleFixServiceLinking}
            variant="outline"
            className="border-orange-300 text-orange-600 hover:bg-orange-50 flex items-center gap-2"
          >
            <Bug className="w-4 h-4" />
            Fix Linking
          </Button>
          <Button
            onClick={() => setShowIntegrationTest(!showIntegrationTest)}
            variant="outline"
            className="border-strandly-brown/30 hover:bg-strandly-brown/10 flex items-center gap-2"
          >
            <Eye className="w-4 h-4" />
            {showIntegrationTest ? 'Hide Test' : 'Integration Test'}
          </Button>
          <Button
            onClick={handleSeedServices}
            disabled={isSeeding}
            variant="outline"
            className="border-strandly-brown/30 hover:bg-strandly-brown/10 flex items-center gap-2 disabled:opacity-50"
          >
            {isSeeding ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Database className="w-4 h-4" />
            )}
            {isSeeding ? 'Seeding...' : 'Seed Services'}
          </Button>
          <Button
            onClick={handleRunTest}
            disabled={isTesting}
            variant="outline"
            className="border-strandly-brown/30 hover:bg-strandly-brown/10 flex items-center gap-2 disabled:opacity-50"
          >
            {isTesting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <TestTube className="w-4 h-4" />
            )}
            {isTesting ? 'Testing...' : 'Test CRUD'}
          </Button>
          <Button
            onClick={handleAddService}
            disabled={isAdding}
            className="bg-strandly-brown hover:bg-strandly-brown/90 text-white flex items-center gap-2 disabled:opacity-50"
          >
            {isAdding ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Plus className="w-4 h-4" />
            )}
            {isAdding ? 'Adding...' : 'Add Service'}
          </Button>
        </div>
      </div>

      {/* Test Results */}
      {testResults.length > 0 && (
        <Card className="bg-background border-strandly-brown/30 shadow-warm">
          <CardContent className="p-4">
            <h3 className="text-lg font-display text-foreground mb-3">Test Results</h3>
            <div className="space-y-2">
              {testResults.map((result, index) => (
                <div key={index} className="flex items-center gap-2">
                  <div className={`w-2 h-2 rounded-full ${result.success ? 'bg-green-500' : 'bg-red-500'}`} />
                  <span className="text-sm font-medium capitalize">{result.test}:</span>
                  <span className={`text-sm ${result.success ? 'text-green-600' : 'text-red-600'}`}>
                    {result.success ? 'PASSED' : 'FAILED'}
                  </span>
                  {result.error && (
                    <span className="text-xs text-muted-foreground">({result.error})</span>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Debug Info */}
      {debugInfo && (
        <Card className="bg-background border-red-300/30 shadow-warm">
          <CardContent className="p-4">
            <h3 className="text-lg font-display text-foreground mb-3">Service Debug Info</h3>
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <strong>Stylist Profile Exists:</strong> 
                  <span className={`ml-2 ${debugInfo.stylistProfileExists ? 'text-green-600' : 'text-red-600'}`}>
                    {debugInfo.stylistProfileExists ? 'Yes' : 'No'}
                  </span>
                </div>
                <div>
                  <strong>Services Table Exists:</strong> 
                  <span className={`ml-2 ${debugInfo.servicesTableExists ? 'text-green-600' : 'text-red-600'}`}>
                    {debugInfo.servicesTableExists ? 'Yes' : 'No'}
                  </span>
                </div>
                <div>
                  <strong>Junction Table Exists:</strong> 
                  <span className={`ml-2 ${debugInfo.junctionTableExists ? 'text-green-600' : 'text-red-600'}`}>
                    {debugInfo.junctionTableExists ? 'Yes' : 'No'}
                  </span>
                </div>
                <div>
                  <strong>Services in Junction:</strong> 
                  <span className="ml-2 text-blue-600">{debugInfo.servicesInJunction.length}</span>
                </div>
                <div>
                  <strong>Services in Profile:</strong> 
                  <span className="ml-2 text-blue-600">{debugInfo.servicesInStylistProfile.length}</span>
                </div>
                <div>
                  <strong>Services in Discovery:</strong> 
                  <span className="ml-2 text-blue-600">{debugInfo.servicesInClientDiscovery.length}</span>
                </div>
              </div>
              
              {debugInfo.servicesInJunction.length > 0 && (
                <div>
                  <strong>Junction Services:</strong>
                  <div className="mt-1 flex flex-wrap gap-1">
                    {debugInfo.servicesInJunction.map((service: any, index: number) => (
                      <span key={index} className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">
                        {service.services_id?.name || `Service ${service.services_id}`}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Integration Test */}
      {showIntegrationTest && (
        <ServiceIntegrationTest
          stylistId={stylistData.stylist.id}
          onClose={() => setShowIntegrationTest(false)}
        />
      )}

      {/* Services List */}
      {servicesArray.length === 0 ? (
        <Card className="bg-background border-strandly-brown/30 shadow-warm">
          <CardContent className="py-12">
            <div className="text-center">
              <div className="w-16 h-16 bg-strandly-brown/10 rounded-full flex items-center justify-center mx-auto mb-4">
                <Briefcase className="w-8 h-8 text-strandly-brown" />
              </div>
              <h3 className="text-lg font-display text-foreground mb-2">No Services Yet</h3>
              <p className="text-muted-foreground mb-6 max-w-md mx-auto">
                Start building your service portfolio by adding your first service. 
                This will help clients understand what you offer and book appointments.
              </p>
              <Button
                onClick={handleAddService}
                className="bg-strandly-brown hover:bg-strandly-brown/90 text-white"
              >
                <Plus className="w-4 h-4 mr-2" />
                Add Your First Service
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {servicesArray.map((service: SimpleService) => (
            <ServiceCard
              key={service.id}
              service={service}
              onEdit={handleEditService}
              onDelete={handleDeleteService}
              onToggleActive={handleToggleActive}
              isDeleting={deleteServiceMutation.isPending && deleteServiceMutation.variables === service.id}
              isToggling={toggleActiveMutation.isPending && toggleActiveMutation.variables?.serviceId === service.id}
            />
          ))}
        </div>
      )}

      {/* Service Form Dialog */}
      <ServiceFormDialog
        open={isDialogOpen}
        onOpenChange={setIsDialogOpen}
        service={editingService}
        onSave={handleSaveService}
        loading={isAdding || isUpdating}
      />

      {/* Stats Summary */}
      {servicesArray.length > 0 && (
        <Card className="bg-background border-strandly-brown/30 shadow-warm">
          <CardContent className="p-6">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-foreground">{servicesArray.length}</div>
                <div className="text-sm text-muted-foreground">Total Services</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-foreground">
                  {servicesArray.filter((s: SimpleService) => s.is_active).length}
                </div>
                <div className="text-sm text-muted-foreground">Active Services</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-foreground">
                  {servicesArray.filter((s: SimpleService) => s.requires_confirmation).length}
                </div>
                <div className="text-sm text-muted-foreground">Require Confirmation</div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default ServiceManagement;