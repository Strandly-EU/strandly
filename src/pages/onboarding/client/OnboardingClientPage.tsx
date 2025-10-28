import { logger } from '@/utils/logger';

import { useState } from 'react';
import { useUser } from '@clerk/clerk-react';
import { Sparkles, Heart, Check } from 'lucide-react';
import PhoneInput from 'react-phone-number-input';
import type { Value as E164Number } from 'react-phone-number-input';
import { simpleDirectusApi } from '@/lib/simple-directus-api';

const OnboardingClientPage = () => {
  const { user } = useUser();
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    hair_type: '',
    hair_concerns: '',
    favorite_styles: '',
  });
  const [phone, setPhone] = useState<E164Number | undefined>();

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const nextStep = () => setStep(step + 1);
  const prevStep = () => setStep(step - 1);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    try {
      logger.debug('🔄 Creating client profile...', { userId: user.id });
      
      // Create client profile using simple API
      const clientProfile = await simpleDirectusApi.createClientProfile({
        clerk_user_id: user.id,
        first_name: user.firstName || '',
        last_name: user.lastName || '',
        phone_number: phone || '',
        hair_type: formData.hair_type || '',
        hair_concerns: formData.hair_concerns || '',
        favorite_styles: formData.favorite_styles || '',
        preferences: {
          first_name: user.firstName || '',
          last_name: user.lastName || '',
          phone_number: phone || '',
          ...formData
        }
      });

      if (!clientProfile) {
        throw new Error('Failed to create client profile');
      }

      logger.debug('✅ Client profile created successfully:', clientProfile);

      // Update user metadata
      await user.update({ 
        unsafeMetadata: { userType: 'client' } 
      });

      logger.debug('✅ User type set to client');
      window.location.href = '/search';

    } catch (err: any) {
      logger.error('❌ Client onboarding failed:', err);
    }
  };

  const steps = [
    { icon: Sparkles, label: 'Hair Profile' },
    { icon: Heart, label: 'Style Preferences' },
  ];

  return (
    <div className="min-h-screen bg-background p-4 sm:p-8 font-body text-foreground">
      <div className="max-w-2xl mx-auto">
        <h1 className="font-display text-3xl sm:text-4xl text-center mb-8">Complete Your Profile</h1>
        {/* Steps Indicator */}
        <div className="flex items-center justify-center mb-12">
          {steps.map((stepInfo, index) => (
            <div key={index} className="flex items-center">
              <div className={`flex flex-col items-center ${step > index + 1 ? 'text-primary' : step === index + 1 ? 'text-primary' : 'text-gray-400'}`}>
                <div className={`w-10 h-10 rounded-full flex items-center justify-center border-2 ${step > index + 1 ? 'border-primary bg-primary text-white' : step === index + 1 ? 'border-primary' : 'border-gray-400'}`}>
                  {step > index + 1 ? <Check /> : <stepInfo.icon />}
                </div>
                <p className="mt-2 text-sm">{stepInfo.label}</p>
              </div>
              {index < steps.length - 1 && <div className={`flex-1 h-px mx-4 ${step > index + 1 ? 'bg-primary' : 'bg-gray-300'}`}></div>}
            </div>
          ))}
        </div>

        <div className="p-4 sm:p-8 border border-border/30 rounded-lg bg-background">
          {step === 1 && (
            <div>
              <h2 className="font-display text-2xl mb-4">Step 1: Hair Profile</h2>
              <form onSubmit={(e) => { e.preventDefault(); nextStep(); }} className="space-y-4">
                <div>
                  <label>Hair Type (e.g., 4C, 3B)</label>
                  <input type="text" name="hair_type" value={formData.hair_type} onChange={handleChange} className="w-full p-3 bg-background border border-border/30 rounded-md focus:border-primary focus:ring-primary" />
                </div>
                <div>
                  <label>Hair Concerns (e.g., dryness, breakage)</label>
                  <input type="text" name="hair_concerns" value={formData.hair_concerns} onChange={handleChange} className="w-full p-3 bg-background border border-border/30 rounded-md focus:border-primary focus:ring-primary" />
                </div>
                <div>
                  <label>Phone Number</label>
                  <PhoneInput
                    international
                    defaultCountry="US"
                    value={phone}
                    onChange={setPhone}
                    className="w-full p-3 bg-background border border-border/30 rounded-md focus:border-primary focus:ring-primary"
                  />
                </div>
                <button type="submit" className="w-full p-3 bg-primary text-white rounded-md">Next</button>
              </form>
            </div>
          )}
          {step === 2 && (
            <div>
              <h2 className="font-display text-2xl mb-4">Step 2: Style Preferences</h2>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label>Favorite Styles</label>
                  <textarea name="favorite_styles" value={formData.favorite_styles} onChange={handleChange} rows={4} className="w-full p-3 bg-background border border-border/30 rounded-md focus:border-primary focus:ring-primary"></textarea>
                </div>
                <div className="flex justify-between">
                  <button type="button" onClick={prevStep} className="p-3 bg-gray-300 rounded-md">Back</button>
                  <button type="submit" className="p-3 bg-primary text-white rounded-md">Finish</button>
                </div>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default OnboardingClientPage;
