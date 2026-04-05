import { logger } from '@/utils/logger';

// Booking Integration Test Component
// This component tests the complete booking flow from creation to payment status verification

import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  CheckCircle, 
  XCircle, 
  Loader2, 
  RefreshCw,
  CreditCard,
  Calendar,
  User,
  ExternalLink
} from 'lucide-react';
import { useBookings, type CreateBookingData, type Booking } from '@/hooks/useBookings';
import { useUser } from '@clerk/clerk-react';
import { useToastSimple } from '@/hooks/use-toast-simple';

interface TestResult {
  step: string;
  success: boolean;
  message: string;
  data?: any;
}

interface BookingIntegrationTestProps {
  onClose?: () => void;
}

export const BookingIntegrationTest: React.FC<BookingIntegrationTestProps> = ({
  onClose
}) => {
  const { user } = useUser();
  const { createBooking, checkPaymentStatus, fetchBookings } = useBookings('client');
  const toastNotifications = useToastSimple();

  const [isRunning, setIsRunning] = useState(false);
  const [results, setResults] = useState<TestResult[]>([]);
  const [createdBooking, setCreatedBooking] = useState<Booking | null>(null);

  const runIntegrationTest = async () => {
    if (!user) {
      toastNotifications.showError('Authentication Required', 'Please log in to run integration tests.');
      return;
    }

    setIsRunning(true);
    setResults([]);
    setCreatedBooking(null);
    
    const testResults: TestResult[] = [];
    
    try {
      // Step 1: Mock Booking Data
      logger.debug('🧪 Step 1: Preparing mock booking data');
      const mockBookingData: CreateBookingData = {
        stylistId: 1, // Assumes a stylist with ID 1 exists
        appointmentDate: new Date(Date.now() + 86400000).toISOString().split('T')[0], // Tomorrow
        appointmentTime: '10:00',
        services: [
          {
            id: 'test-service-1',
            name: 'Integration Test Service',
            price: 50,
            duration: 60,
            description: 'Automated test service'
          }
        ],
        totalAmount: 50,
        paymentMethod: 'card',
        notes: 'Automated Integration Test Booking'
      };

      testResults.push({
        step: 'Data Preparation',
        success: true,
        message: 'Mock booking data prepared successfully',
        data: mockBookingData
      });

      // Step 2: Create Booking in Directus
      logger.debug('🧪 Step 2: Creating booking in Directus');
      try {
        const booking = await createBooking(mockBookingData);
        setCreatedBooking(booking);
        testResults.push({
          step: 'Create Booking',
          success: true,
          message: `Booking created successfully with ID: ${booking.id}`,
          data: booking
        });
      } catch (err) {
        testResults.push({
          step: 'Create Booking',
          success: false,
          message: `Failed to create booking: ${err instanceof Error ? err.message : 'Unknown error'}`
        });
        throw err;
      }

      // Step 3: Check Initial Status
      logger.debug('🧪 Step 3: Checking initial status');
      if (createdBooking) {
        const statusResult = await checkPaymentStatus(createdBooking.id);
        testResults.push({
          step: 'Initial Status Check',
          success: true,
          message: `Initial status: ${statusResult.status}, Payment status: ${statusResult.payment_status}`,
          data: statusResult
        });
      }

      // Step 4: Verify Fetching
      logger.debug('🧪 Step 4: Verifying fetchBookings');
      const fetchResult = await fetchBookings();
      const found = fetchResult?.bookings.some(b => b.id === createdBooking?.id);
      
      testResults.push({
        step: 'Verify Visibility',
        success: !!found,
        message: found 
          ? 'Booking is visible in the appointments list' 
          : 'Booking NOT found in appointments list after creation',
        data: fetchResult
      });

    } catch (error) {
      logger.error('❌ Booking integration test failed:', error);
      // If the error was already pushed to testResults in a specific step, we don't necessarily need another one
      if (testResults[testResults.length - 1].success !== false) {
        testResults.push({
          step: 'Integration Test',
          success: false,
          message: `Test suite interrupted: ${error instanceof Error ? error.message : 'Unknown error'}`
        });
      }
    }
    
    setResults(testResults);
    setIsRunning(false);
  };

  return (
    <Card className="w-full max-w-4xl mx-auto border-strandly-brown/20 shadow-lg">
      <CardHeader className="bg-strandly-brown/5">
        <CardTitle className="flex items-center gap-2 text-strandly-brown">
          <CreditCard className="w-5 h-5" />
          Booking & Payment Integration Test
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          Verifies the complete booking lifecycle from creation to status fulfillment
        </p>
      </CardHeader>
      
      <CardContent className="space-y-6 pt-6">
        {/* User Context */}
        <div className="flex items-center gap-3 p-3 rounded-lg bg-warm-beige/30 border border-strandly-brown/10">
          <User className="w-5 h-5 text-strandly-brown" />
          <div className="text-sm">
            <span className="font-medium">Testing as:</span> {user?.fullName || user?.id || 'Guest'}
          </div>
          <Badge variant="outline" className="ml-auto">
            {user ? 'Authenticated' : 'Not Authenticated'}
          </Badge>
        </div>

        {/* Test Controls */}
        <div className="flex gap-2">
          <Button
            onClick={runIntegrationTest}
            disabled={isRunning || !user}
            className="bg-strandly-brown hover:bg-strandly-brown/90 text-white min-w-[200px]"
          >
            {isRunning ? (
              <Loader2 className="w-4 h-4 animate-spin mr-2" />
            ) : (
              <RefreshCw className="w-4 h-4 mr-2" />
            )}
            {isRunning ? 'Executing Test...' : 'Run Integration Test'}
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

        {/* Test Steps/Results */}
        {results.length > 0 && (
          <div className="space-y-4">
            <h3 className="text-lg font-display text-foreground border-b pb-2">Execution Logs</h3>
            <div className="space-y-3">
              {results.map((result, index) => (
                <div key={index} className="flex items-start gap-3 p-4 rounded-xl bg-white border border-strandly-brown/10 shadow-sm">
                  {result.success ? (
                    <CheckCircle className="w-5 h-5 text-green-500 mt-0.5" />
                  ) : (
                    <XCircle className="w-5 h-5 text-red-500 mt-0.5" />
                  )}
                  <div className="flex-1">
                    <div className="flex justify-between items-center mb-1">
                      <span className="font-display font-medium text-cocoa-brown">{result.step}</span>
                      <Badge variant={result.success ? 'default' : 'destructive'} className={result.success ? 'bg-green-100 text-green-700 hover:bg-green-100' : ''}>
                        {result.success ? 'PASS' : 'FAIL'}
                      </Badge>
                    </div>
                    <div className="text-sm text-muted-foreground">{result.message}</div>
                    
                    {result.data && (
                      <details className="mt-2">
                        <summary className="text-xs text-strandly-brown cursor-pointer hover:underline">View Raw Data</summary>
                        <pre className="mt-2 p-2 bg-slate-50 rounded text-[10px] overflow-x-auto border border-slate-200">
                          {JSON.stringify(result.data, null, 2)}
                        </pre>
                      </details>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Created Booking Preview */}
        {createdBooking && (
          <div className="space-y-4">
            <h3 className="text-lg font-display text-foreground">Test Booking Summary</h3>
            <Card className="bg-[#FDFBF9] border-strandly-brown/20 border-dashed">
              <CardContent className="p-4">
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="bg-strandly-brown/5">ID: #{createdBooking.id}</Badge>
                  </div>
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-strandly-brown/60" />
                    <span>{createdBooking.appointment_date} @ {createdBooking.appointment_time}</span>
                  </div>
                  <div className="col-span-2 flex items-center gap-2">
                    <CreditCard className="w-4 h-4 text-strandly-brown/60" />
                    <span>Total: €{Number(createdBooking.total_amount).toFixed(2)}</span>
                  </div>
                  <div className="col-span-2">
                    <span className="text-xs text-muted-foreground">Status:</span>
                    <Badge className="ml-2 bg-strandly-brown text-white">{createdBooking.status}</Badge>
                  </div>
                </div>
                
                <div className="mt-4 flex gap-2">
                  <Button 
                    variant="link" 
                    className="text-strandly-brown p-0 h-auto flex items-center gap-1"
                    onClick={() => window.open(`/appointments`, '_blank')}
                  >
                    <ExternalLink className="w-3 h-3" />
                    View in Appointments
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Debug Info */}
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 text-xs text-amber-800">
          <p className="font-bold flex items-center gap-1 mb-1">
            <RefreshCw className="w-3 h-3" /> Note for Simulation
          </p>
          <p>
            Full Stripe payment confirmation cannot be fully automated here as it requires interactive card entry. 
            This test verifies that the **handshake** between Directus and our frontend logic is solid.
          </p>
        </div>
      </CardContent>
    </Card>
  );
};
