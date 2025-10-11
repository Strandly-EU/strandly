import React from 'react';
import { Scissors, Briefcase, Users } from 'lucide-react';

interface SignInLoadingProps {
  userType?: 'client' | 'stylist' | 'general';
  message?: string;
}

const SignInLoading: React.FC<SignInLoadingProps> = ({ 
  userType = 'general', 
  message = 'Loading...' 
}) => {
  const getIcon = () => {
    switch (userType) {
      case 'client':
        return <Users className="h-6 w-6 text-primary animate-pulse" />;
      case 'stylist':
        return <Briefcase className="h-6 w-6 text-primary animate-pulse" />;
      default:
        return <Scissors className="h-6 w-6 text-primary animate-pulse" />;
    }
  };

  const getTitle = () => {
    switch (userType) {
      case 'client':
        return 'Welcome back, Client!';
      case 'stylist':
        return 'Welcome back, Stylist!';
      default:
        return 'Welcome to Strandly!';
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center">
      <div className="text-center space-y-8 animate-fade-in">
        <div className="relative">
          <div className="animate-spin rounded-full h-20 w-20 border-4 border-primary/20 border-t-primary mx-auto"></div>
          <div className="absolute inset-0 flex items-center justify-center">
            {getIcon()}
          </div>
        </div>
        
        <div className="space-y-4">
          <h2 className="text-2xl font-display text-foreground">
            {getTitle()}
          </h2>
          <p className="text-muted-foreground">
            {message}
          </p>
        </div>

        {/* Loading dots animation */}
        <div className="flex justify-center space-x-2">
          <div className="w-2 h-2 bg-primary rounded-full animate-bounce"></div>
          <div className="w-2 h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
          <div className="w-2 h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
        </div>
      </div>
    </div>
  );
};

export default SignInLoading;

