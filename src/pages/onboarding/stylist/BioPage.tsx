
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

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
    <div className="min-h-screen bg-cream flex flex-col items-center justify-center p-2 sm:p-4 font-body text-foreground">
      <div className="w-full max-w-md">
        <h1 className="font-display text-3xl sm:text-4xl text-center mb-4 sm:mb-6 text-brown-700">Strandly Account Setup</h1>
        <div className="p-4 sm:p-6 border border-brown-200 rounded-lg bg-cream-100 shadow-lg">
          <h2 className="font-display text-2xl mb-4 text-center">Bio</h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label>Tell us about your experience, style, and what makes you unique... *</label>
              <textarea name="bio" value={bio} onChange={handleChange} required rows={6} className="w-full p-3 bg-background border border-border/30 rounded-md focus:border-primary focus:ring-primary"></textarea>
            </div>
            <div className="flex justify-between">
              <button type="button" onClick={() => navigate('/onboarding/stylist/personal')} className="p-3 bg-[#e7cfb1] border border-[#6B3F1D] text-[#6B3F1D] rounded-md hover:bg-[#e7cfb1]/80 transition-colors font-medium">Back</button>
              <button type="submit" className="p-3 bg-[#6B3F1D] text-white rounded-md hover:bg-[#6B3F1D]/90 transition-colors font-medium">Next</button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default BioPage;
