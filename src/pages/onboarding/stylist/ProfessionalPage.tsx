
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { LocationInput } from '@/components/ui/location-input';
import { ProgressBar } from '@/components/onboarding/ProgressBar';

const ProfessionalPage = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    location: '',
    experience: '',
    head_line: '',
    location_details: null as {
      address: string;
      city: string;
      country: string;
      latitude: number;
      longitude: number;
    } | null,
  });

  useEffect(() => {
    const savedData = JSON.parse(localStorage.getItem('stylistOnboardingData') || '{}');
    setFormData({
      location: savedData.location || '',
      experience: savedData.experience || '',
      head_line: savedData.head_line || '',
      location_details: savedData.location_details || null,
    });
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleLocationChange = (location: string) => {
    setFormData({ ...formData, location });
  };

  const handleLocationSelect = (locationDetails: {
    address: string;
    city: string;
    country: string;
    latitude: number;
    longitude: number;
  }) => {
    setFormData({ 
      ...formData, 
      location: locationDetails.address,
      location_details: locationDetails 
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validate required fields
    if (!formData.experience) {
      alert('Please select your years of experience');
      return;
    }
    
    const savedData = JSON.parse(localStorage.getItem('stylistOnboardingData') || '{}');
    localStorage.setItem('stylistOnboardingData', JSON.stringify({ ...savedData, ...formData }));
    navigate('/onboarding/stylist/specialties');
  };

  return (
    <div className="min-h-screen bg-cream flex flex-col items-center justify-center p-8 font-body text-foreground">
      <div className="w-full max-w-md">
        <h1 className="font-display text-4xl text-center mb-8 text-brown-700">Strandly Account Setup</h1>
        <div className="p-8 border border-brown-200 rounded-lg bg-cream-100 shadow-lg">
          <h2 className="font-display text-2xl mb-4 text-center">Professional Information</h2>
          <ProgressBar currentStep={2} totalSteps={6} className="mb-6" />
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="head_line" className="block text-sm font-medium text-[#1a0f0a] mb-1">Headline</label>
              <input id="head_line" type="text" name="head_line" value={formData.head_line} onChange={handleChange} className="w-full p-3 bg-[#e7cfb1] border border-[#6B3F1D]/30 rounded-md focus:border-[#6B3F1D] focus:ring-[#6B3F1D] focus:outline-none" />
            </div>
            <div>
              <label htmlFor="location" className="block text-sm font-medium text-[#1a0f0a] mb-1">Location (City, Country)</label>
              <LocationInput
                value={formData.location}
                onChange={handleLocationChange}
                onLocationSelect={handleLocationSelect}
                placeholder="e.g., London, UK (optional)"
                required={false}
              />
              <p className="text-xs text-[#6B3F1D]/70 font-body mt-1">You can add your location later in your profile</p>
            </div>
            <div>
              <label htmlFor="experience" className="block text-sm font-medium text-[#1a0f0a] mb-1">Years of Experience *</label>
              <select id="experience" name="experience" value={formData.experience} onChange={handleChange} required className="w-full p-3 bg-[#e7cfb1] border border-[#6B3F1D]/30 rounded-md focus:border-[#6B3F1D] focus:ring-[#6B3F1D] focus:outline-none">
                <option value="">Select experience level</option>
                <option value="1-2 years">1-2 years</option>
                <option value="3-5 years">3-5 years</option>
                <option value="6-10 years">6-10 years</option>
                <option value="10+ years">10+ years</option>
              </select>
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

export default ProfessionalPage;
