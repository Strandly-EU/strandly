
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

const PersonalPage = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    first_name: '',
    last_name: '',
    phone_number: '',
  });

  useEffect(() => {
    localStorage.removeItem('stylistOnboardingData');
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    localStorage.setItem('stylistOnboardingData', JSON.stringify(formData));
    navigate('/onboarding/stylist/professional');
  };

  return (
    <div className="min-h-screen bg-cream flex flex-col items-center justify-center p-8 font-body text-foreground">
      <div className="w-full max-w-md">
        <h1 className="font-display text-4xl text-center mb-8 text-brown-700">Strandly Account Setup</h1>
        <div className="p-8 border border-brown-200 rounded-lg bg-cream-100 shadow-lg">
          <h2 className="font-display text-2xl mb-4 text-center">Personal Information (1/5)</h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="first_name">First Name *</label>
              <input id="first_name" type="text" name="first_name" value={formData.first_name} onChange={handleChange} required className="w-full p-3 bg-background border border-border/30 rounded-md focus:border-primary focus:ring-primary" />
            </div>
            <div>
              <label htmlFor="last_name">Last Name *</label>
              <input id="last_name" type="text" name="last_name" value={formData.last_name} onChange={handleChange} required className="w-full p-3 bg-background border border-border/30 rounded-md focus:border-primary focus:ring-primary" />
            </div>
            <div>
              <label htmlFor="phone_number">Phone Number</label>
              <input id="phone_number" type="tel" name="phone_number" value={formData.phone_number} onChange={handleChange} className="w-full p-3 bg-background border border-border/30 rounded-md focus:border-primary focus:ring-primary" />
            </div>
            <button type="submit" className="w-full p-3 bg-primary text-white rounded-md">Next</button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default PersonalPage;
