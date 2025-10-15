import React from 'react';

interface ProgressBarProps {
  currentStep: number;
  totalSteps: number;
  className?: string;
}

export const ProgressBar: React.FC<ProgressBarProps> = ({ 
  currentStep, 
  totalSteps, 
  className = "" 
}) => {
  const progress = (currentStep / totalSteps) * 100;
  
  return (
    <div className={`w-full ${className}`}>
      <div className="flex justify-between items-center mb-2">
        <span className="text-sm font-medium text-strandly-brown">
          Step {currentStep} of {totalSteps}
        </span>
        <span className="text-sm text-strandly-brown/70">
          {Math.round(progress)}% Complete
        </span>
      </div>
      <div className="w-full bg-warm-beige rounded-full h-2">
        <div 
          className="bg-strandly-brown h-2 rounded-full transition-all duration-300 ease-in-out"
          style={{ width: `${progress}%` }}
        />
      </div>
    </div>
  );
};

