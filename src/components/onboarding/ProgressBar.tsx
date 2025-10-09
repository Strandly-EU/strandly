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
        <span className="text-sm font-medium text-[#6B3F1D]">
          Step {currentStep} of {totalSteps}
        </span>
        <span className="text-sm text-[#6B3F1D]/70">
          {Math.round(progress)}% Complete
        </span>
      </div>
      <div className="w-full bg-[#e7cfb1] rounded-full h-2">
        <div 
          className="bg-[#6B3F1D] h-2 rounded-full transition-all duration-300 ease-in-out"
          style={{ width: `${progress}%` }}
        />
      </div>
    </div>
  );
};

