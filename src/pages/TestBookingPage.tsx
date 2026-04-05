import { BookingIntegrationTest } from '@/components/test/BookingIntegrationTest';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function TestBookingPage() {
  return (
    <div className="bg-warm-beige min-h-screen py-12 px-4">
      <div className="container max-w-4xl mx-auto">
        <Link to="/" className="inline-block mb-8">
          <Button variant="ghost" className="text-strandly-brown hover:bg-strandly-brown/10">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Home
          </Button>
        </Link>
        
        <div className="mb-8">
          <h1 className="text-4xl font-display font-bold text-cocoa-brown mb-2 text-center">System Integration Verification</h1>
          <p className="text-muted-foreground text-center">Execute this test suite to verify the security, integrity, and synchronization of the booking and payment systems.</p>
        </div>

        <BookingIntegrationTest />
        
        <div className="mt-12 text-center text-sm text-muted-foreground border-t pt-8 border-strandly-brown/10">
            <p>© 2026 Strandly Performance Testing Suite</p>
            <p className="mt-1">Proprietary logic verification for secure booking workflows.</p>
        </div>
      </div>
    </div>
  );
}
