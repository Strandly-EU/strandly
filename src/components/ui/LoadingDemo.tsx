import { useState } from 'react';
import { Button } from './button';
import { FullScreenLoader } from './FullScreenLoader';
import { LoadingSpinner } from './loading-spinner';

export const LoadingDemo = () => {
  const [showFullScreen, setShowFullScreen] = useState(false);
  const [showSpinner, setShowSpinner] = useState(false);

  const handleFullScreenDemo = () => {
    setShowFullScreen(true);
    setTimeout(() => setShowFullScreen(false), 3000);
  };

  const handleSpinnerDemo = () => {
    setShowSpinner(true);
    setTimeout(() => setShowSpinner(false), 2000);
  };

  if (showFullScreen) {
    return <FullScreenLoader message="Demo loading screen..." />;
  }

  return (
    <div className="p-8 space-y-6">
      <h2 className="text-2xl font-display text-foreground">Enhanced Loading Screens</h2>
      
      <div className="space-y-4">
        <Button onClick={handleFullScreenDemo} className="w-full">
          Demo Full Screen Loader
        </Button>
        
        <Button onClick={handleSpinnerDemo} variant="outline" className="w-full">
          Demo Spinner Component
        </Button>
      </div>

      {showSpinner && (
        <div className="mt-8">
          <LoadingSpinner 
            size="lg" 
            text="Enhanced spinner with animations..." 
          />
        </div>
      )}

      <div className="mt-8 p-4 bg-cocoa-brown/5 rounded-lg">
        <h3 className="font-display text-lg text-foreground mb-2">Features:</h3>
        <ul className="font-body text-sm text-muted-foreground space-y-1">
          <li>• Branded with Strandly logo and colors</li>
          <li>• Animated floating hair icons</li>
          <li>• Gradient background with decorative elements</li>
          <li>• Enhanced spinner with pulse effects</li>
          <li>• Bouncing dots animation</li>
          <li>• Smooth transitions and micro-interactions</li>
        </ul>
      </div>
    </div>
  );
};

