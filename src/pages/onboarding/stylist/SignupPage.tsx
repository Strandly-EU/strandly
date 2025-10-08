
import { useEffect, useState } from 'react';
import { SignUp } from '@clerk/clerk-react';
import { useNavigate } from 'react-router-dom';

const SignupPage = () => {
  const navigate = useNavigate();
  const [onboardingData, setOnboardingData] = useState({});

  useEffect(() => {
    const savedData = localStorage.getItem('stylistOnboardingData');
    let parsedData = {};

    if (savedData) {
      try {
        parsedData = JSON.parse(savedData);
      } catch (error) {
        console.error('Error parsing saved data:', error);
      }
    }

    // Ensure userType is set to stylist for this signup flow
    const updatedData = {
      ...parsedData,
      userType: 'stylist'
    };

    // Save to localStorage to persist the userType
    localStorage.setItem('stylistOnboardingData', JSON.stringify(updatedData));
    setOnboardingData(updatedData);

    console.log('Stylist signup data:', updatedData);
  }, []);

  return (
    <div className="min-h-screen bg-cream flex flex-col items-center justify-center p-8 font-body text-foreground">
      <div className="w-full max-w-md">
        <h1 className="font-display text-4xl text-center mb-8 text-brown-700">Strandly Account Setup</h1>
        <div className="flex justify-center">
          <SignUp
            unsafeMetadata={onboardingData}
            redirectUrl="/onboarding/stylist/complete"
            signInUrl="/sign-in"
            path="/onboarding/stylist/signup"
            routing="path"
          />
        </div>
      </div>
      <div className="mt-8 flex justify-center">
        <button type="button" onClick={() => navigate('/onboarding/stylist/images')} className="p-3 bg-[#e7cfb1] border border-[#6B3F1D] text-[#6B3F1D] rounded-md hover:bg-[#e7cfb1]/80 transition-colors font-medium">Back</button>
      </div>
    </div>
  );
};

export default SignupPage;
