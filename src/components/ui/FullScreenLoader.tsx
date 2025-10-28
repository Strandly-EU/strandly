import { useEffect, useState } from 'react';
import { Sparkles } from 'lucide-react';
import logoImage from "@/assets/strandly-logo.png";

interface FullScreenLoaderProps {
  message?: string;
  showProgress?: boolean;
  progress?: number;
}

export const FullScreenLoader = ({ 
  message = "Loading...", 
  showProgress = false,
  progress = 0 
}: FullScreenLoaderProps) => {
  const [dots, setDots] = useState('');

  useEffect(() => {
    const interval = setInterval(() => {
      setDots(prev => prev.length >= 3 ? '' : prev + '.');
    }, 800); // Slower animation to reduce flickering

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-cocoa-brown/5 flex items-center justify-center relative overflow-hidden">
      {/* Background decorative elements */}
      <div className="absolute inset-0 overflow-hidden">
        {/* Floating hair icons */}
        <div className="absolute top-20 left-10 opacity-10 animate-float">
          <img src={logoImage} alt="" className="h-8 w-8 object-contain rotate-12" />
        </div>
        <div className="absolute top-32 right-16 opacity-10 animate-float-delayed">
          <Sparkles className="h-6 w-6 text-cocoa-brown -rotate-12" />
        </div>
        <div className="absolute bottom-32 left-20 opacity-10 animate-float-slow">
          <img src={logoImage} alt="" className="h-6 w-6 object-contain rotate-45" />
        </div>
        <div className="absolute bottom-20 right-10 opacity-10 animate-float-delayed">
          <Sparkles className="h-8 w-8 text-cocoa-brown -rotate-45" />
        </div>
        
        {/* Gradient orbs - reduced opacity to prevent flickering */}
        <div className="absolute top-1/4 left-1/4 w-32 h-32 bg-cocoa-brown/3 rounded-full blur-xl animate-pulse" />
        <div className="absolute bottom-1/4 right-1/4 w-24 h-24 bg-cocoa-brown/5 rounded-full blur-lg animate-pulse" style={{ animationDelay: '2s' }} />
      </div>

      {/* Main loading content */}
      <div className="relative z-10 text-center max-w-md mx-auto px-6">
        {/* Logo/Brand */}
        <div className="mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-cocoa-brown/10 rounded-full mb-4 animate-pulse">
            <img src={logoImage} alt="Strandly" className="h-8 w-8 object-contain" />
          </div>
          <h1 className="font-display text-2xl text-foreground font-bold">
            Strandly
          </h1>
          <p className="font-body text-sm text-muted-foreground mt-1">
            Get the hair care you actually deserve
          </p>
        </div>

        {/* Enhanced loading spinner */}
        <div className="mb-6">
          <div className="relative inline-block">
            {/* Outer ring */}
            <div className="w-16 h-16 border-4 border-cocoa-brown/20 rounded-full animate-spin">
              <div className="w-full h-full border-4 border-cocoa-brown border-t-transparent rounded-full animate-spin" />
            </div>
            {/* Inner pulse */}
            <div className="absolute inset-0 w-16 h-16 bg-cocoa-brown/10 rounded-full animate-ping" />
            {/* Center dot */}
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-2 h-2 bg-cocoa-brown rounded-full animate-pulse" />
            </div>
          </div>
        </div>

        {/* Loading message */}
        <div className="mb-6">
          <p className="font-body text-foreground text-lg font-medium">
            {message}{dots}
          </p>
          <div className="flex justify-center space-x-1 mt-3">
            <div className="w-2 h-2 bg-cocoa-brown rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
            <div className="w-2 h-2 bg-cocoa-brown rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
            <div className="w-2 h-2 bg-cocoa-brown rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
          </div>
        </div>

        {/* Progress bar (optional) */}
        {showProgress && (
          <div className="w-full bg-cocoa-brown/10 rounded-full h-2 mb-4">
            <div 
              className="bg-cocoa-brown h-2 rounded-full transition-all duration-300 ease-out"
              style={{ width: `${progress}%` }}
            />
          </div>
        )}

        {/* Loading tips */}
        <div className="text-center">
          <p className="font-body text-xs text-muted-foreground">
            Preparing your experience...
          </p>
        </div>
      </div>

      {/* Bottom decorative line */}
      <div className="absolute bottom-8 left-1/2 transform -translate-x-1/2">
        <div className="w-24 h-0.5 bg-gradient-to-r from-transparent via-cocoa-brown/30 to-transparent" />
      </div>
    </div>
  );
};

