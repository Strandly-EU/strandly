
import { useEffect, useState } from 'react';
import { SignUp } from '@clerk/clerk-react';
import { useNavigate } from 'react-router-dom';
import { ProgressBar } from '@/components/onboarding/ProgressBar';

const SignupPage = () => {
  const navigate = useNavigate();
  const [onboardingData, setOnboardingData] = useState({});

  useEffect(() => {
    console.log('🔍 SignupPage loaded');
    const savedData = localStorage.getItem('stylistOnboardingData');
    console.log('📦 Saved onboarding data in SignupPage:', savedData);
    if (savedData) {
      setOnboardingData(JSON.parse(savedData));
    }
  }, []);

  return (
    <div className="min-h-screen bg-cream flex flex-col items-center justify-center p-8 font-body text-foreground">
      <div className="w-full max-w-md">
        <h1 className="font-display text-4xl text-center mb-8 text-brown-700">Strandly Account Setup</h1>
        <div className="p-8 border border-brown-200 rounded-lg bg-cream-100 shadow-lg">
          <h2 className="font-display text-2xl mb-4 text-center">Create Your Account</h2>
          <ProgressBar currentStep={6} totalSteps={6} className="mb-6" />
          <SignUp 
            unsafeMetadata={onboardingData}
            redirectUrl="/onboarding/stylist/complete"
            signInUrl="/sign-in"
            path="/onboarding/stylist/signup"
            routing="path"
          />
          <div className="mt-4 text-center">
            <button type="button" onClick={() => navigate('/onboarding/stylist/images')} className="p-3 bg-gray-300 rounded-md">Back</button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SignupPage;
