import React from 'react';
import { BillingSetup } from '@/components/billing/BillingSetup';

const BillingPage: React.FC = () => {
  return (
    <div className="container mx-auto py-8">
      <h1 className="text-3xl font-bold mb-6">Billing & Payouts</h1>
      <BillingSetup />
    </div>
  );
};

export default BillingPage;
