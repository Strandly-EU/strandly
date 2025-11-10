/**
 * Payment Method Selector Component
 * Displays and manages saved payment methods
 */

import React, { useState } from 'react';
import {
  usePaymentMethods,
  useDeletePaymentMethod,
  useSetDefaultPaymentMethod,
  getPaymentMethodDisplay,
} from '@/hooks/usePaymentMethods';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { CreditCard, Plus, Trash2, Check, Loader2 } from 'lucide-react';

interface PaymentMethodSelectorProps {
  customerId?: string;
  selectedPaymentMethodId?: string;
  onSelectPaymentMethod: (paymentMethodId: string | null) => void;
  onAddNewCard: () => void;
  className?: string;
}

export const PaymentMethodSelector: React.FC<PaymentMethodSelectorProps> = ({
  customerId,
  selectedPaymentMethodId,
  onSelectPaymentMethod,
  onAddNewCard,
  className,
}) => {
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  const { data: paymentMethods = [], isLoading } = usePaymentMethods(customerId);
  const deleteMutation = useDeletePaymentMethod();
  const setDefaultMutation = useSetDefaultPaymentMethod();

  const handleDelete = async (paymentMethodId: string) => {
    await deleteMutation.mutateAsync(paymentMethodId);
    setDeleteConfirmId(null);
    
    // If deleted method was selected, clear selection
    if (selectedPaymentMethodId === paymentMethodId) {
      onSelectPaymentMethod(null);
    }
  };

  const handleSetDefault = async (paymentMethodId: string) => {
    if (!customerId) return;
    
    await setDefaultMutation.mutateAsync({
      customerId,
      paymentMethodId,
    });
  };

  if (isLoading) {
    return (
      <Card className={className}>
        <CardContent className="flex items-center justify-center py-8">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card className={className}>
        <CardContent className="space-y-4 pt-6">
          {paymentMethods.length > 0 ? (
            <RadioGroup
              value={selectedPaymentMethodId || 'new'}
              onValueChange={(value) => 
                onSelectPaymentMethod(value === 'new' ? null : value)
              }
            >
              {/* Saved Payment Methods */}
              {paymentMethods.map((pm) => (
                <div
                  key={pm.id}
                  className="flex items-center space-x-3 p-3 rounded-lg border hover:bg-accent/50 transition-colors"
                >
                  <RadioGroupItem value={pm.id} id={pm.id} />
                  <Label
                    htmlFor={pm.id}
                    className="flex-1 flex items-center justify-between cursor-pointer"
                  >
                    <div className="flex items-center gap-3">
                      <CreditCard className="h-5 w-5 text-muted-foreground" />
                      <div>
                        <p className="font-medium">
                          {getPaymentMethodDisplay(pm)}
                        </p>
                        {pm.card && (
                          <p className="text-xs text-muted-foreground">
                            Expires {pm.card.expMonth}/{pm.card.expYear}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {pm.isDefault && (
                        <Badge variant="secondary" className="text-xs">
                          <Check className="h-3 w-3 mr-1" />
                          Default
                        </Badge>
                      )}
                      {!pm.isDefault && selectedPaymentMethodId === pm.id && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={(e) => {
                            e.preventDefault();
                            handleSetDefault(pm.id);
                          }}
                          disabled={setDefaultMutation.isPending}
                        >
                          Set as default
                        </Button>
                      )}
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={(e) => {
                          e.preventDefault();
                          setDeleteConfirmId(pm.id);
                        }}
                        disabled={deleteMutation.isPending}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  </Label>
                </div>
              ))}

              {/* Add New Card Option */}
              <div className="flex items-center space-x-3 p-3 rounded-lg border hover:bg-accent/50 transition-colors">
                <RadioGroupItem value="new" id="new" />
                <Label
                  htmlFor="new"
                  className="flex-1 flex items-center gap-3 cursor-pointer"
                >
                  <Plus className="h-5 w-5 text-muted-foreground" />
                  <span className="font-medium">Add new payment method</span>
                </Label>
              </div>
            </RadioGroup>
          ) : (
            <Button
              type="button"
              variant="outline"
              className="w-full"
              onClick={onAddNewCard}
            >
              <Plus className="mr-2 h-4 w-4" />
              Add Payment Method
            </Button>
          )}
        </CardContent>
      </Card>

      {/* Delete Confirmation Dialog */}
      <AlertDialog
        open={deleteConfirmId !== null}
        onOpenChange={(open) => !open && setDeleteConfirmId(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove Payment Method</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to remove this payment method? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteConfirmId && handleDelete(deleteConfirmId)}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};
