import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { CheckCircle, User, Scissors } from 'lucide-react';
import { cn } from '@/lib/utils';

interface GoogleSignupFlowProps {
  userEmail: string;
  userFirstName: string;
  userLastName: string;
  onComplete: (userType: 'stylist' | 'client') => void;
  onCancel: () => void;
}

export const GoogleSignupFlow: React.FC<GoogleSignupFlowProps> = ({
  userEmail,
  userFirstName,
  userLastName,
  onComplete,
  onCancel,
}) => {
  const [selectedType, setSelectedType] = useState<'stylist' | 'client' | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleComplete = async () => {
    if (!selectedType) return;
    
    setIsLoading(true);
    try {
      await onComplete(selectedType);
    } catch (error) {
      console.error('Error completing Google signup:', error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-cocoa-brown-light to-cocoa-brown-dark flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 w-16 h-16 bg-green-100 rounded-full flex items-center justify-center">
            <CheckCircle className="w-8 h-8 text-green-600" />
          </div>
          <CardTitle className="text-2xl">Welcome to Strandly!</CardTitle>
          <CardDescription>
            Hi {userFirstName}! Please choose your account type to complete your registration.
          </CardDescription>
        </CardHeader>
        
        <CardContent className="space-y-6">
          {/* User Info */}
          <div className="bg-gray-50 p-4 rounded-lg">
            <p className="text-sm text-gray-600 mb-1">Signing up as:</p>
            <p className="font-medium">{userFirstName} {userLastName}</p>
            <p className="text-sm text-gray-500">{userEmail}</p>
          </div>

          {/* User Type Selection */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-center">Choose your account type</h3>
            
            {/* Stylist Option */}
            <div
              className={cn(
                "border-2 rounded-lg p-4 cursor-pointer transition-all hover:shadow-md",
                selectedType === 'stylist'
                  ? "border-cocoa-brown bg-cocoa-brown/5"
                  : "border-gray-200 hover:border-gray-300"
              )}
              onClick={() => setSelectedType('stylist')}
            >
              <div className="flex items-start space-x-3">
                <div className={cn(
                  "w-6 h-6 rounded-full border-2 flex items-center justify-center mt-0.5",
                  selectedType === 'stylist'
                    ? "border-cocoa-brown bg-cocoa-brown"
                    : "border-gray-300"
                )}>
                  {selectedType === 'stylist' && (
                    <div className="w-2 h-2 bg-white rounded-full" />
                  )}
                </div>
                <div className="flex-1">
                  <div className="flex items-center space-x-2 mb-2">
                    <Scissors className="w-5 h-5 text-cocoa-brown" />
                    <h4 className="font-semibold text-lg">I'm a Stylist</h4>
                    <Badge variant="secondary" className="bg-cocoa-brown/10 text-cocoa-brown">
                      Professional
                    </Badge>
                  </div>
                  <p className="text-sm text-gray-600 mb-2">
                    I provide hair styling services and want to connect with clients.
                  </p>
                  <ul className="text-xs text-gray-500 space-y-1">
                    <li>• Create your professional profile</li>
                    <li>• Showcase your work portfolio</li>
                    <li>• Manage bookings and schedule</li>
                    <li>• Connect with clients in your area</li>
                  </ul>
                </div>
              </div>
            </div>

            {/* Client Option */}
            <div
              className={cn(
                "border-2 rounded-lg p-4 cursor-pointer transition-all hover:shadow-md",
                selectedType === 'client'
                  ? "border-cocoa-brown bg-cocoa-brown/5"
                  : "border-gray-200 hover:border-gray-300"
              )}
              onClick={() => setSelectedType('client')}
            >
              <div className="flex items-start space-x-3">
                <div className={cn(
                  "w-6 h-6 rounded-full border-2 flex items-center justify-center mt-0.5",
                  selectedType === 'client'
                    ? "border-cocoa-brown bg-cocoa-brown"
                    : "border-gray-300"
                )}>
                  {selectedType === 'client' && (
                    <div className="w-2 h-2 bg-white rounded-full" />
                  )}
                </div>
                <div className="flex-1">
                  <div className="flex items-center space-x-2 mb-2">
                    <User className="w-5 h-5 text-cocoa-brown" />
                    <h4 className="font-semibold text-lg">I'm a Client</h4>
                    <Badge variant="outline" className="border-cocoa-brown/20 text-cocoa-brown">
                      Customer
                    </Badge>
                  </div>
                  <p className="text-sm text-gray-600 mb-2">
                    I'm looking for hair styling services and want to book appointments.
                  </p>
                  <ul className="text-xs text-gray-500 space-y-1">
                    <li>• Browse stylists in your area</li>
                    <li>• Book appointments easily</li>
                    <li>• View stylist portfolios</li>
                    <li>• Manage your bookings</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex space-x-3">
            <Button
              variant="outline"
              onClick={onCancel}
              className="flex-1"
              disabled={isLoading}
            >
              Cancel
            </Button>
            <Button
              onClick={handleComplete}
              disabled={!selectedType || isLoading}
              className="flex-1 bg-cocoa-brown hover:bg-cocoa-brown-dark"
            >
              {isLoading ? 'Creating Account...' : 'Complete Registration'}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

