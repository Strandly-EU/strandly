
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ProgressBar } from '@/components/onboarding/ProgressBar';

const BioPage = () => {
  const navigate = useNavigate();
  const [bio, setBio] = useState('');

  useEffect(() => {
    const savedData = JSON.parse(localStorage.getItem('stylistOnboardingData') || '{}');
    setBio(savedData.bio || '');
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setBio(e.target.value);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const savedData = JSON.parse(localStorage.getItem('stylistOnboardingData') || '{}');
    localStorage.setItem('stylistOnboardingData', JSON.stringify({ ...savedData, bio }));
    navigate('/onboarding/stylist/images');
  };

  return (
    <div className="min-h-screen bg-cream flex flex-col items-center justify-center p-8 font-body text-foreground">
      <div className="w-full max-w-md">
        <h1 className="font-display text-4xl text-center mb-8 text-brown-700">Strandly Account Setup</h1>
        <div className="p-8 border border-brown-200 rounded-lg bg-cream-100 shadow-lg">
          <h2 className="font-display text-2xl mb-4 text-center">Bio</h2>
          <ProgressBar currentStep={4} totalSteps={6} className="mb-6" />
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label>Tell us about your experience, style, and what makes you unique... *</label>
              <textarea name="bio" value={bio} onChange={handleChange} required rows={6} className="w-full p-3 bg-background border border-border/30 rounded-md focus:border-primary focus:ring-primary"></textarea>
            </div>
            <div className="flex justify-between">
              <button type="button" onClick={() => navigate('/onboarding/stylist/specialties')} className="p-3 bg-[#e7cfb1] border border-[#6B3F1D] text-[#6B3F1D] rounded-md hover:bg-[#e7cfb1]/80 transition-colors font-medium">Back</button>
              <button type="submit" className="p-3 bg-[#6B3F1D] text-white rounded-md hover:bg-[#6B3F1D]/90 transition-colors font-medium">Next</button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default BioPage;
