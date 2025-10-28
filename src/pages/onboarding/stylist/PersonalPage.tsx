import { logger } from '@/utils/logger';


import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Camera, User } from 'lucide-react';
import PhoneInput from 'react-phone-number-input';
import type { Value as E164Number } from 'react-phone-number-input';
import 'react-phone-number-input/style.css';
import { AccountTypeToggle } from '@/components/onboarding/AccountTypeToggle';

const PersonalPage = () => {
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [accountType, setAccountType] = useState<'individual' | 'business'>('individual');
  const [formData, setFormData] = useState({
    first_name: '',
    last_name: '',
    business_name: '',
    business_license: '',
    phone_number: '',
    avatar: null as File | null,
  });
  const [phone, setPhone] = useState<E164Number | undefined>();
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);


  useEffect(() => {
    // Load existing data if available
    const savedData = JSON.parse(localStorage.getItem('stylistOnboardingData') || '{}');
    
    logger.debug('🔍 PersonalPage: Checking localStorage data:', savedData);
    
    if (savedData.account_type) {
      setAccountType(savedData.account_type);
    }
    
    if (savedData.first_name) {
      setFormData(prev => ({
        ...prev,
        first_name: savedData.first_name || '',
        last_name: savedData.last_name || '',
        business_name: savedData.business_name || '',
        business_license: savedData.business_license || '',
      }));
    }
    if (savedData.phone_number) {
      setPhone(savedData.phone_number);
    }
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setFormData({ ...formData, avatar: file });
      const reader = new FileReader();
      reader.onload = (e) => {
        setAvatarPreview(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAvatarClick = () => {
    fileInputRef.current?.click();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const dataToSave = {
      ...formData,
      phone_number: phone,
      account_type: accountType,
    };
    localStorage.setItem('stylistOnboardingData', JSON.stringify(dataToSave));
    navigate('/onboarding/stylist/bio');
  };

  return (
    <div className="min-h-screen bg-cream flex flex-col items-center justify-center p-2 sm:p-4 font-body text-foreground">
      <div className="w-full max-w-md">
        <h1 className="font-display text-3xl sm:text-4xl text-center mb-4 sm:mb-6 text-brown-700">Strandly Account Setup</h1>
        <div className="p-4 sm:p-6 border border-brown-200 rounded-lg bg-cream-100 shadow-lg">
          <h2 className="font-display text-2xl mb-6 text-center">Personal Information</h2>
          
          {/* Account Type Toggle */}
          <AccountTypeToggle 
            value={accountType} 
            onChange={setAccountType}
            className="mb-6"
          />
          
          {/* Avatar Upload Section */}
          <div className="flex justify-center mb-6">
            <div className="relative">
              <div 
                onClick={handleAvatarClick}
                className="w-24 h-24 rounded-full bg-warm-beige border-4 border-strandly-brown/30 flex items-center justify-center cursor-pointer hover:border-strandly-brown/50 transition-colors"
              >
                {avatarPreview ? (
                  <img 
                    src={avatarPreview} 
                    alt="Avatar preview" 
                    className="w-full h-full rounded-full object-cover"
                  />
                ) : (
                  <User className="w-8 h-8 text-strandly-brown" />
                )}
              </div>
              <div className="absolute -bottom-1 -right-1 bg-strandly-brown rounded-full p-2 cursor-pointer hover:bg-strandly-brown/90 transition-colors">
                <Camera className="w-3 h-3 text-white" />
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleAvatarChange}
                className="hidden"
              />
            </div>
          </div>
          
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Conditional Fields Based on Account Type */}
            {accountType === 'business' ? (
              <>
                {/* Business Name */}
                <div>
                  <label htmlFor="business_name" className="block text-sm font-medium text-cocoa-brown mb-1">Business Name *</label>
                  <input 
                    id="business_name" 
                    type="text" 
                    name="business_name" 
                    value={formData.business_name} 
                    onChange={handleChange} 
                    required 
                    placeholder="Enter your business name"
                    className="w-full p-3 bg-warm-beige border border-strandly-brown/30 rounded-md focus:border-strandly-brown focus:ring-strandly-brown focus:outline-none" 
                  />
                </div>
                
                {/* Business License */}
                <div>
                  <label htmlFor="business_license" className="block text-sm font-medium text-cocoa-brown mb-1">Business License</label>
                  <input 
                    id="business_license" 
                    type="text" 
                    name="business_license" 
                    value={formData.business_license} 
                    onChange={handleChange} 
                    placeholder="Enter business license number (optional)"
                    className="w-full p-3 bg-warm-beige border border-strandly-brown/30 rounded-md focus:border-strandly-brown focus:ring-strandly-brown focus:outline-none" 
                  />
                </div>
              </>
            ) : (
              <>
                {/* Individual Name Fields */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="first_name" className="block text-sm font-medium text-cocoa-brown mb-1">First Name *</label>
                    <input 
                      id="first_name" 
                      type="text" 
                      name="first_name" 
                      value={formData.first_name} 
                      onChange={handleChange} 
                      required 
                      className="w-full p-3 bg-warm-beige border border-strandly-brown/30 rounded-md focus:border-strandly-brown focus:ring-strandly-brown focus:outline-none" 
                    />
                  </div>
                  <div>
                    <label htmlFor="last_name" className="block text-sm font-medium text-cocoa-brown mb-1">Last Name *</label>
                    <input 
                      id="last_name" 
                      type="text" 
                      name="last_name" 
                      value={formData.last_name} 
                      onChange={handleChange} 
                      required 
                      className="w-full p-3 bg-warm-beige border border-strandly-brown/30 rounded-md focus:border-strandly-brown focus:ring-strandly-brown focus:outline-none" 
                    />
                  </div>
                </div>
              </>
            )}
            
            {/* Phone Number with Flag Selector */}
            <div>
              <label htmlFor="phone_number" className="block text-sm font-medium text-cocoa-brown mb-1">Phone Number/ Business Line</label>
              <PhoneInput
                international
                defaultCountry="US"
                value={phone}
                onChange={setPhone}
                className="w-full [&_.PhoneInputInput]:w-full [&_.PhoneInputInput]:p-3 [&_.PhoneInputInput]:bg-warm-beige [&_.PhoneInputInput]:border [&_.PhoneInputInput]:border-strandly-brown/30 [&_.PhoneInputInput]:rounded-md [&_.PhoneInputInput]:focus:border-strandly-brown [&_.PhoneInputInput]:focus:ring-strandly-brown [&_.PhoneInputInput]:focus:outline-none [&_.PhoneInputCountrySelect]:bg-warm-beige [&_.PhoneInputCountrySelect]:border [&_.PhoneInputCountrySelect]:border-strandly-brown/30 [&_.PhoneInputCountrySelect]:rounded-l-md [&_.PhoneInputCountrySelect]:border-r-0"
                style={{
                  '--PhoneInputCountryFlag-height': '1.5em',
                  '--PhoneInputCountrySelectArrow-color': '#6B3F1D',
                } as React.CSSProperties}
              />
            </div>
            
            <button type="submit" className="w-full p-3 bg-strandly-brown text-white rounded-md hover:bg-strandly-brown/90 transition-colors font-medium">Next</button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default PersonalPage;
