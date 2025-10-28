import { logger } from '@/utils/logger';

import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { MultiSelect } from '@/components/ui/MultiSelect';
import { ProgressBar } from '@/components/onboarding/ProgressBar';
import { Loader2, AlertCircle } from 'lucide-react';

interface Service {
  id: number;
  name: string;
}

interface ServiceOption {
  value: string;
  label: string;
}

const SpecialtiesPage = () => {
  const navigate = useNavigate();
  const [specialties, setSpecialties] = useState<string[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchServices = async () => {
      try {
        setIsLoading(true);
        setError(null);
        logger.debug('🔍 Fetching services from Directus...');
        
        // Try to fetch services from Directus
        const response = await fetch(`${import.meta.env.VITE_DIRECTUS_URL}/items/services`, {
          headers: {
            'Authorization': `Bearer ${import.meta.env.VITE_DIRECTUS_TOKEN}`,
            'Content-Type': 'application/json',
          },
        });
        
        if (response.ok) {
          const data = await response.json();
          logger.debug('✅ Services fetched from Directus:', data);
          setServices(data.data || []);
        } else {
          throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }
      } catch (err) {
        logger.error('❌ Failed to fetch services from Directus:', err);
        setError('Using default specialties. You can add custom ones later.');
        // Fallback to hardcoded services if API fails
        setServices([
          { id: 1, name: 'Hair Styling' },
          { id: 2, name: 'Hair Cutting' },
          { id: 3, name: 'Hair Coloring' },
          { id: 4, name: 'Hair Braiding' },
          { id: 5, name: 'Hair Extensions' },
          { id: 6, name: 'Hair Treatment' },
          { id: 7, name: 'Makeup' },
          { id: 8, name: 'Nail Art' },
          { id: 9, name: 'Eyebrow Shaping' },
          { id: 10, name: 'Hair Consultation' }
        ]);
      } finally {
        setIsLoading(false);
      }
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

  const serviceOptions: ServiceOption[] = services.map(service => ({
    value: String(service.id),
    label: service.name,
  }));

  return (
    <div className="min-h-screen bg-cream flex flex-col items-center justify-center p-8 font-body text-foreground">
      <div className="w-full max-w-md">
        <h1 className="font-display text-4xl text-center mb-8 text-brown-700">Strandly Account Setup</h1>
        <div className="p-8 border border-brown-200 rounded-lg bg-cream-100 shadow-lg">
          <h2 className="font-display text-2xl mb-4 text-center">Specialties</h2>
          <ProgressBar currentStep={3} totalSteps={6} className="mb-6" />
          
          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-md flex items-center gap-2">
              <AlertCircle className="h-4 w-4 text-red-600" />
              <p className="text-red-600 text-sm">{error}</p>
            </div>
          )}
          
          <form onSubmit={handleSubmit} className="space-y-4">
            {isLoading ? (
              <div className="flex items-center justify-center p-8">
                <div className="flex items-center gap-2 text-strandly-brown">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Loading specialties...</span>
                </div>
              </div>
            ) : (
              <MultiSelect
                options={serviceOptions}
                selected={specialties}
                onChange={setSpecialties}
                className="w-full"
              />
            )}
            <div className="flex justify-between">
              <button type="button" onClick={() => navigate('/onboarding/stylist/personal')} className="p-3 bg-warm-beige border border-strandly-brown text-strandly-brown rounded-md hover:bg-warm-beige/80 transition-colors font-medium">Back</button>
              <button type="submit" disabled={isLoading} className="p-3 bg-strandly-brown text-white rounded-md hover:bg-strandly-brown/90 transition-colors font-medium disabled:bg-gray-400 disabled:cursor-not-allowed">Next</button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default SpecialtiesPage;