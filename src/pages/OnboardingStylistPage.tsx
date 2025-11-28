import { logger } from '@/utils/logger';

import { useState, useEffect, useCallback } from 'react';
import { useUser } from '@clerk/clerk-react';
import { createDirectus, rest, readItems, updateItem, uploadFiles } from '@directus/sdk';
import { User, Briefcase, Wrench, Clock, Camera, Check } from 'lucide-react';
import PhoneInput from 'react-phone-number-input';
import 'react-phone-number-input/style.css';
import { GoogleMap, useJsApiLoader, Marker } from '@react-google-maps/api';

const directus = createDirectus(import.meta.env.VITE_DIRECTUS_URL).with(rest());

const containerStyle = {
  width: '100%',
  height: '400px'
};

const OnboardingStylistPage = () => {
  const { user } = useUser();
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    bio: '',
    head_line: '',
    social_instagram: '',
    social_tiktok: '',
    social_facebook: '',
    social_whatsapp: '',
    social_website: '',
    booking_url: '',
    skills: [] as number[],
    cover_image: null as File | null,
    portfolio: [] as File[],
  });
  const [phone, setPhone] = useState<string | undefined>();
  const [availability, setAvailability] = useState({
    monday: { start: '09:00', end: '17:00', closed: false },
    tuesday: { start: '09:00', end: '17:00', closed: false },
    wednesday: { start: '09:00', end: '17:00', closed: false },
    thursday: { start: '09:00', end: '17:00', closed: false },
    friday: { start: '09:00', end: '17:00', closed: false },
    saturday: { start: '10:00', end: '16:00', closed: true },
    sunday: { start: '10:00', end: '16:00', closed: true },
  });
  const [services, setServices] = useState<any[]>([]);
  const [servicesLoading, setServicesLoading] = useState(true);
  const [, setMap] = useState<google.maps.Map | null>(null);
  const [markerPosition, setMarkerPosition] = useState<{ lat: number; lng: number } | null>(null);

  const LIBRARIES: ("places" | "geocoding")[] = ['places', 'geocoding'];
  const { isLoaded } = useJsApiLoader({
    id: 'google-map-script',
    googleMapsApiKey: import.meta.env.VITE_GOOGLE_MAPS_API_KEY,
    libraries: LIBRARIES
  });

  const onLoad = useCallback(function callback(mapInstance: google.maps.Map) {
    setMap(mapInstance)
  }, [])

  const onUnmount = useCallback(function callback() {
    setMap(null)
  }, [])

  const handleMapClick = (e: google.maps.MapMouseEvent) => {
    if (e.latLng) {
      setMarkerPosition({ lat: e.latLng.lat(), lng: e.latLng.lng() });
    }
  };

  const handleGetCurrentLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition((position) => {
        setMarkerPosition({ lat: position.coords.latitude, lng: position.coords.longitude });
      });
    }
  };

  useEffect(() => {
    const fetchServices = async () => {
      try {
        const response = await directus.request(readItems('services'));
        setServices(Array.isArray(response) ? response : []);
      } catch (error) {
        logger.error("Error fetching services:", error);
      } finally {
        setServicesLoading(false);
      }
    };
    fetchServices();
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      if (e.target.name === 'cover_image') {
        setFormData({ ...formData, cover_image: e.target.files[0] });
      } else {
        setFormData({ ...formData, portfolio: Array.from(e.target.files) });
      }
    }
  };

  const handleSkillChange = (skillId: number) => {
    const newSkills = formData.skills.includes(skillId)
      ? formData.skills.filter(id => id !== skillId)
      : [...formData.skills, skillId];
    setFormData({ ...formData, skills: newSkills });
  };

  const handleAvailabilityChange = (day: string, field: string, value: string | boolean) => {
    const dayKey = day as keyof typeof availability;
    setAvailability(prev => ({
      ...prev,
      [dayKey]: {
        ...prev[dayKey],
        [field]: value,
      },
    }));
  };

  const nextStep = () => setStep(step + 1);
  const prevStep = () => setStep(step - 1);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    try {
      // 1. Upload images
      let coverImageId = null;
      if (formData.cover_image) {
        const coverImageData = new FormData();
        coverImageData.append('file', formData.cover_image);
        const response = await directus.request(uploadFiles(coverImageData));
        coverImageId = response.id;
      }

      const portfolioIds = [];
      if (formData.portfolio.length > 0) {
        const portfolioData = new FormData();
        formData.portfolio.forEach(file => {
          portfolioData.append('files[]', file);
        });
        const response = await directus.request(uploadFiles(portfolioData));
        portfolioIds.push(...(response as any[]).map(file => file.id));
      }

      // 2. Find the stylist profile
      const stylistProfiles = await directus.request(readItems('stylists', { filter: { profile: { _eq: user.id } } }));
      if (stylistProfiles.length === 0) {
        throw new Error('Stylist profile not found');
      }
      const stylistId = stylistProfiles[0].id;

      // 3. Format availability data
      const formattedAvailability = Object.entries(availability).reduce((acc: Record<string, any>, [day, value]) => {
        acc[day] = value.closed ? 'closed' : { start: value.start, end: value.end };
        return acc;
      }, {});

      // 4. Update the stylist profile
      await directus.request(updateItem('stylists', stylistId, {
        bio: formData.bio,
        location: markerPosition ? { type: 'Point', coordinates: [markerPosition.lng, markerPosition.lat] } : undefined,
        head_line: formData.head_line,
        social_instagram: formData.social_instagram,
        social_tiktok: formData.social_tiktok,
        social_facebook: formData.social_facebook,
        social_whatsapp: formData.social_whatsapp,
        social_website: formData.social_website,
        booking_url: formData.booking_url,
        skills: formData.skills,
        availability: formattedAvailability,
        cover_image: coverImageId,
        portfolio: portfolioIds,
        phone: phone,
      }));

      // 5. Redirect to profile page
      window.location.href = '/profile';

    } catch (err: any) {
      // logger.error(err);
    }
  };

  const steps = [
    { icon: User, label: 'Profile' },
    { icon: Briefcase, label: 'Business' },
    { icon: Wrench, label: 'Skills' },
    { icon: Clock, label: 'Availability' },
    { icon: Camera, label: 'Images' },
  ];

  return (
    <div className="min-h-screen bg-background p-4 sm:p-8 font-body text-foreground">
      <div className="max-w-4xl mx-auto">
        <h1 className="font-display text-3xl sm:text-4xl text-center mb-8">Complete Your Stylist Profile</h1>
        {/* Steps Indicator */}
        <div className="flex items-center justify-center mb-12 overflow-x-auto">
          <div className="flex items-center">
            {steps.map((stepInfo, index) => (
              <div key={index} className="flex items-center">
                <div className={`flex flex-col items-center ${step > index + 1 ? 'text-primary' : step === index + 1 ? 'text-primary' : 'text-gray-400'}`}>
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center border-2 ${step > index + 1 ? 'border-primary bg-primary text-white' : step === index + 1 ? 'border-primary' : 'border-gray-400'}`}>
                    {step > index + 1 ? <Check /> : <stepInfo.icon />}
                  </div>
                  <p className="mt-2 text-sm text-center">{stepInfo.label}</p>
                </div>
                {index < steps.length - 1 && <div className={`flex-1 h-px mx-2 sm:mx-4 ${step > index + 1 ? 'bg-primary' : 'bg-gray-300'}`}></div>}
              </div>
            ))}
          </div>
        </div>

        <div className="p-4 sm:p-8 border border-border/30 rounded-lg bg-background">
          {step === 1 && (
            <div>
              <h2 className="font-display text-2xl mb-4">Step 1: Profile Details</h2>
              <form onSubmit={(e) => { e.preventDefault(); nextStep(); }} className="space-y-4">
                <div>
                  <label>Headline</label>
                  <input type="text" name="head_line" value={formData.head_line} onChange={handleChange} className="w-full p-3 bg-background border border-border/30 rounded-md focus:border-primary focus:ring-primary" />
                </div>
                <div>
                  <label>Bio</label>
                  <textarea name="bio" value={formData.bio} onChange={handleChange} className="w-full p-3 bg-background border border-border/30 rounded-md focus:border-primary focus:ring-primary" />
                </div>
                <div>
                  <label>Location</label>
                  <button type="button" onClick={handleGetCurrentLocation} className="w-full p-3 bg-secondary text-white rounded-md mb-4">Use Current Location</button>
                  {isLoaded && (
                    <GoogleMap
                      mapContainerStyle={containerStyle}
                      center={markerPosition || { lat: 52.52, lng: 13.405 } }
                      zoom={10}
                      onLoad={onLoad}
                      onUnmount={onUnmount}
                      onClick={handleMapClick}
                    >
                      {markerPosition && <Marker position={markerPosition} />}
                    </GoogleMap>
                  )}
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
              <h2 className="font-display text-2xl mb-4">Step 2: Business Details</h2>
              <form onSubmit={(e) => { e.preventDefault(); nextStep(); }} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label>Booking URL</label>
                    <input type="text" name="booking_url" value={formData.booking_url} onChange={handleChange} className="w-full p-3 bg-background border border-border/30 rounded-md focus:border-primary focus:ring-primary" />
                  </div>
                  <div>
                    <label>Instagram</label>
                    <input type="text" name="social_instagram" value={formData.social_instagram} onChange={handleChange} className="w-full p-3 bg-background border border-border/30 rounded-md focus:border-primary focus:ring-primary" />
                  </div>
                  <div>
                    <label>TikTok</label>
                    <input type="text" name="social_tiktok" value={formData.social_tiktok} onChange={handleChange} className="w-full p-3 bg-background border border-border/30 rounded-md focus:border-primary focus:ring-primary" />
                  </div>
                  <div>
                    <label>Facebook</label>
                    <input type="text" name="social_facebook" value={formData.social_facebook} onChange={handleChange} className="w-full p-3 bg-background border border-border/30 rounded-md focus:border-primary focus:ring-primary" />
                  </div>
                  <div>
                    <label>WhatsApp</label>
                    <input type="text" name="social_whatsapp" value={formData.social_whatsapp} onChange={handleChange} className="w-full p-3 bg-background border border-border/30 rounded-md focus:border-primary focus:ring-primary" />
                  </div>
                  <div>
                    <label>Website</label>
                    <input type="text" name="social_website" value={formData.social_website} onChange={handleChange} className="w-full p-3 bg-background border border-border/30 rounded-md focus:border-primary focus:ring-primary" />
                  </div>
                </div>
                <div className="flex justify-between mt-4">
                  <button type="button" onClick={prevStep} className="p-3 bg-gray-300 rounded-md">Back</button>
                  <button type="submit" className="p-3 bg-primary text-white rounded-md">Next</button>
                </div>
              </form>
            </div>
          )}
          {step === 3 && (
            <div>
              <h2 className="font-display text-2xl mb-4">Step 3: Skills</h2>
              {servicesLoading ? (
                <div className="flex justify-center items-center h-32">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                </div>
              ) : (
                <form onSubmit={(e) => { e.preventDefault(); nextStep(); }} className="space-y-4">
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                    {services.map(service => (
                      <div key={service.id} className="flex items-center">
                        <input type="checkbox" id={`skill-${service.id}`} checked={formData.skills.includes(service.id)} onChange={() => handleSkillChange(service.id)} className="mr-2" />
                        <label htmlFor={`skill-${service.id}`}>{service.name}</label>
                      </div>
                    ))}
                  </div>
                  <div className="flex justify-between mt-4">
                    <button type="button" onClick={prevStep} className="p-3 bg-gray-300 rounded-md">Back</button>
                    <button type="submit" className="p-3 bg-primary text-white rounded-md">Next</button>
                  </div>
                </form>
              )}
            </div>
          )}
          {step === 4 && (
            <div>
              <h2 className="font-display text-2xl mb-4">Step 4: Availability</h2>
              <form onSubmit={(e) => { e.preventDefault(); nextStep(); }} className="space-y-4">
                {Object.keys(availability).map(day => {
                  const dayKey = day as keyof typeof availability;
                  return (
                    <div key={day} className="grid grid-cols-1 sm:grid-cols-4 gap-4 items-center">
                      <label className="capitalize sm:col-span-1">{day}</label>
                      <div className="flex items-center sm:col-span-1">
                        <input type="checkbox" checked={availability[dayKey].closed} onChange={(e) => handleAvailabilityChange(dayKey, 'closed', e.target.checked)} className="mr-2" />
                        <label>Closed</label>
                      </div>
                      <input type="time" value={availability[dayKey].start} onChange={(e) => handleAvailabilityChange(dayKey, 'start', e.target.value)} disabled={availability[dayKey].closed} className="w-full p-2 border rounded sm:col-span-1" />
                      <input type="time" value={availability[dayKey].end} onChange={(e) => handleAvailabilityChange(dayKey, 'end', e.target.value)} disabled={availability[dayKey].closed} className="w-full p-2 border rounded sm:col-span-1" />
                    </div>
                  );
                })}
                <div className="flex justify-between mt-4">
                  <button type="button" onClick={prevStep} className="p-3 bg-gray-300 rounded-md">Back</button>
                  <button type="submit" className="p-3 bg-primary text-white rounded-md">Next</button>
                </div>
              </form>
            </div>
          )}
          {step === 5 && (
            <div>
              <h2 className="font-display text-2xl mb-4">Step 5: Images</h2>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label>Cover Image</label>
                  <input type="file" name="cover_image" onChange={handleFileChange} className="w-full p-3 bg-background border border-border/30 rounded-md" />
                </div>
                <div>
                  <label>Portfolio Images</label>
                  <input type="file" name="portfolio" onChange={handleFileChange} multiple className="w-full p-3 bg-background border border-border/30 rounded-md" />
                </div>
                <div className="flex justify-between mt-4">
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

export default OnboardingStylistPage;
