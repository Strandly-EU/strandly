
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
    navigate('/onboarding/stylist/signup');
  };

  return (
    <div className="min-h-screen bg-cream flex flex-col items-center justify-center p-8 font-body text-foreground">
      <div className="w-full max-w-md">
        <h1 className="font-display text-4xl text-center mb-8 text-brown-700">Strandly Account Setup</h1>
        <div className="p-8 border border-brown-200 rounded-lg bg-cream-100 shadow-lg">
          <h2 className="font-display text-2xl mb-4 text-center">Bio (4/5)</h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label>Tell us about your experience, style, and what makes you unique... *</label>
              <textarea name="bio" value={bio} onChange={handleChange} required rows={6} className="w-full p-3 bg-background border border-border/30 rounded-md focus:border-primary focus:ring-primary"></textarea>
            </div>
            <div className="flex justify-between">
              <button type="button" onClick={() => navigate('/onboarding/stylist/specialties')} className="p-3 bg-gray-300 rounded-md">Back</button>
              <button type="submit" className="p-3 bg-primary text-white rounded-md">Next</button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default BioPage;
