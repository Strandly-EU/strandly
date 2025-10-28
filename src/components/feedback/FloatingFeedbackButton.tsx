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
        <div className="fixed bottom-8 right-8 z-[9999]">
          {/* Feedback Button */}
          <Button
            onClick={() => setIsOpen(true)}
            className="h-16 w-16 rounded-full shadow-2xl hover:shadow-3xl transition-all duration-300 bg-gradient-to-br from-[#6B3F1D] to-[#8B4513] hover:from-[#8B4513] hover:to-[#6B3F1D] border-4 border-white"
            aria-label="Send Feedback"
            style={{ boxShadow: '0 10px 25px rgba(107, 63, 29, 0.3)' }}
          >
            <MessageCircle className="h-7 w-7 text-white p-0 m-0" strokeWidth={2.5} />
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

