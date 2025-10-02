
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

const ProfessionalPage = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    location: '',
    experience: '',
    head_line: '',
  });

  useEffect(() => {
    const savedData = JSON.parse(localStorage.getItem('stylistOnboardingData') || '{}');
    setFormData({
      location: savedData.location || '',
      experience: savedData.experience || '',
      head_line: savedData.head_line || '',
    });
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const savedData = JSON.parse(localStorage.getItem('stylistOnboardingData') || '{}');
    localStorage.setItem('stylistOnboardingData', JSON.stringify({ ...savedData, ...formData }));
    navigate('/onboarding/stylist/specialties');
  };

  return (
    <div className="min-h-screen bg-cream flex flex-col items-center justify-center p-8 font-body text-foreground">
      <div className="w-full max-w-md">
        <h1 className="font-display text-4xl text-center mb-8 text-brown-700">Strandly Account Setup</h1>
        <div className="p-8 border border-brown-200 rounded-lg bg-cream-100 shadow-lg">
          <h2 className="font-display text-2xl mb-4 text-center">Professional Information (2/5)</h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="head_line">Headline</label>
              <input id="head_line" type="text" name="head_line" value={formData.head_line} onChange={handleChange} className="w-full p-3 bg-background border border-border/30 rounded-md focus:border-primary focus:ring-primary" />
            </div>
            <div>
              <label htmlFor="location">Location (City, Country) *</label>
              <input id="location" type="text" name="location" placeholder="e.g., London, UK" value={formData.location} onChange={handleChange} required className="w-full p-3 bg-background border border-border/30 rounded-md focus:border-primary focus:ring-primary" />
            </div>
            <div>
              <label htmlFor="experience">Years of Experience *</label>
              <select id="experience" name="experience" value={formData.experience} onChange={handleChange} required className="w-full p-3 bg-background border border-border/30 rounded-md focus:border-primary focus:ring-primary">
                <option value="">Select experience level</option>
                <option value="1-2 years">1-2 years</option>
                <option value="3-5 years">3-5 years</option>
                <option value="6-10 years">6-10 years</option>
                <option value="10+ years">10+ years</option>
              </select>
            </div>
            <div className="flex justify-between">
              <button type="button" onClick={() => navigate('/onboarding/stylist/personal')} className="p-3 bg-gray-300 rounded-md">Back</button>
              <button type="submit" className="p-3 bg-primary text-white rounded-md">Next</button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default ProfessionalPage;
