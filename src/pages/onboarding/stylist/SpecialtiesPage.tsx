
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { createDirectus, rest, readItems } from '@directus/sdk';
import { MultiSelect } from '@/components/ui/MultiSelect';

const directus = createDirectus(import.meta.env.VITE_DIRECTUS_URL).with(rest());

const SpecialtiesPage = () => {
  const navigate = useNavigate();
  const [specialties, setSpecialties] = useState<string[]>([]);
  const [services, setServices] = useState<any[]>([]);

  useEffect(() => {
    const fetchServices = async () => {
      const response = await directus.request(readItems('services'));
      setServices(response as any[]);
    };
    fetchServices();

    const savedData = JSON.parse(localStorage.getItem('stylistOnboardingData') || '{}');
    setSpecialties((savedData.specialties || []).map(String));
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const savedData = JSON.parse(localStorage.getItem('stylistOnboardingData') || '{}');
    localStorage.setItem('stylistOnboardingData', JSON.stringify({ ...savedData, specialties: specialties.map(Number) }));
    navigate('/onboarding/stylist/bio');
  };

  const serviceOptions = services.map(service => ({
    value: String(service.id),
    label: service.name,
  }));

  return (
    <div className="min-h-screen bg-cream flex flex-col items-center justify-center p-8 font-body text-foreground">
      <div className="w-full max-w-md">
        <h1 className="font-display text-4xl text-center mb-8 text-brown-700">Strandly Account Setup</h1>
        <div className="p-8 border border-brown-200 rounded-lg bg-cream-100 shadow-lg">
          <h2 className="font-display text-2xl mb-4 text-center">Specialties (3/5)</h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <MultiSelect
              options={serviceOptions}
              selected={specialties}
              onChange={setSpecialties}
              className="w-full"
            />
            <div className="flex justify-between">
              <button type="button" onClick={() => navigate('/onboarding/stylist/professional')} className="p-3 bg-[#e7cfb1] border border-[#6B3F1D] text-[#6B3F1D] rounded-md hover:bg-[#e7cfb1]/80 transition-colors font-medium">Back</button>
              <button type="submit" className="p-3 bg-[#6B3F1D] text-white rounded-md hover:bg-[#6B3F1D]/90 transition-colors font-medium">Next</button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default SpecialtiesPage;
