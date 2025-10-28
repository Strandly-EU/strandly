import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { FeedbackForm } from './FeedbackForm';
import { MessageCircle, X } from 'lucide-react';
import logoImage from '@/assets/strandly-logo.png';

export const FloatingFeedbackButton: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [showButton, setShowButton] = useState(true);

  return (
    <>
      {showButton && (
        <div className="fixed bottom-8 right-8 z-50">
          {/* Feedback Button */}
          <Button
            onClick={() => setIsOpen(true)}
            className="h-14 w-14 rounded-full shadow-lg hover:shadow-xl transition-all duration-300 bg-primary hover:bg-primary/90 border-2 border-primary-foreground/20"
            aria-label="Send Feedback"
          >
            <MessageCircle className="h-6 w-6 text-primary-foreground" />
          </Button>
          
          {/* Tooltip */}
          <div className="absolute bottom-full right-0 mb-2 whitespace-nowrap bg-primary text-primary-foreground px-3 py-2 rounded-lg shadow-lg opacity-0 hover:opacity-100 transition-opacity pointer-events-none">
            <span className="text-sm font-medium">Send Feedback</span>
            <div className="absolute bottom-0 right-6 transform translate-y-1/2 rotate-45 bg-primary w-2 h-2"></div>
          </div>
        </div>
      )}

      <FeedbackForm
        open={isOpen}
        onOpenChange={(open) => {
          setIsOpen(open);
          setShowButton(!open);
        }}
      />
    </>
  );
};

