
import { useEffect, useState } from 'react';
import { SignUp } from '@clerk/clerk-react';
import { useNavigate } from 'react-router-dom';

const SignupPage = () => {
  const navigate = useNavigate();
  const [onboardingData, setOnboardingData] = useState({});

  useEffect(() => {
    const savedData = localStorage.getItem('stylistOnboardingData');
    if (savedData) {
      setOnboardingData(JSON.parse(savedData));
    }
  }, []);

  return (
    <div className="min-h-screen bg-cream flex flex-col items-center justify-center p-8 font-body text-foreground">
      <div className="w-full max-w-md">
        <h1 className="font-display text-4xl text-center mb-8 text-brown-700">Strandly Account Setup</h1>
        <div className="p-8 border border-brown-200 rounded-lg bg-cream-100 shadow-lg">
          <SignUp 
            unsafeMetadata={onboardingData}
            redirectUrl="/onboarding/stylist/images"
            signInUrl="/sign-in"
            path="/onboarding/stylist/signup"
            routing="path"
          />
          <div className="mt-4 text-center">
            <button type="button" onClick={() => navigate('/onboarding/stylist/bio')} className="p-3 bg-[#e7cfb1] border border-[#6B3F1D] text-[#6B3F1D] rounded-md hover:bg-[#e7cfb1]/80 transition-colors font-medium">Back</button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SignupPage;
