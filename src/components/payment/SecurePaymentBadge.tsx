/**
 * Secure Payment Badge Component
 * Displays trust indicators for secure payments
 */

import React from 'react';
import { Shield, Lock } from 'lucide-react';

interface SecurePaymentBadgeProps {
  variant?: 'full' | 'compact';
  className?: string;
}

export const SecurePaymentBadge: React.FC<SecurePaymentBadgeProps> = ({
  variant = 'full',
  className = '',
}) => {
  if (variant === 'compact') {
    return (
      <div className={`flex items-center gap-2 text-xs text-muted-foreground ${className}`}>
        <Lock className="h-3 w-3" />
        <span>Secured by Stripe</span>
      </div>
    );
  }

  return (
    <div className={`bg-muted/30 rounded-lg p-4 ${className}`}>
      <div className="flex items-start gap-3">
        <Shield className="h-5 w-5 text-[#6B3F1D] mt-0.5" />
        <div className="flex-1 space-y-2">
          <h4 className="text-sm font-semibold">Secure Payment</h4>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Your payment is processed securely through Stripe. We never store your card details on our servers.
            All transactions are encrypted and PCI-compliant.
          </p>
          
          {/* Supported Payment Methods */}
          <div className="flex items-center gap-2 pt-2">
            <span className="text-xs text-muted-foreground">Accepted:</span>
            <div className="flex items-center gap-1">
              {['Visa', 'Mastercard', 'Amex'].map((brand) => (
                <div
                  key={brand}
                  className="px-2 py-0.5 bg-background border rounded text-[10px] font-medium"
                >
                  {brand}
                </div>
              ))}
              <div className="px-2 py-0.5 bg-background border rounded text-[10px] font-medium">
                +more
              </div>
            </div>
          </div>

          {/* Stripe Logo/Badge */}
          <div className="flex items-center gap-2 pt-2 text-xs text-muted-foreground">
            <Lock className="h-3 w-3" />
            <span>Powered by Stripe</span>
          </div>
        </div>
      </div>
    </div>
  );
};
