
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Instagram, Globe, Music } from 'lucide-react';

const BioPage = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    headline: '',
    bio: '',
    social_instagram: '',
    social_website: '',
    social_tiktok: ''
  });

  useEffect(() => {
    const savedData = JSON.parse(localStorage.getItem('stylistOnboardingData') || '{}');
    setFormData({
      headline: savedData.headline || '',
      bio: savedData.bio || '',
      social_instagram: savedData.social_instagram || '',
      social_website: savedData.social_website || '',
      social_tiktok: savedData.social_tiktok || ''
    });
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const savedData = JSON.parse(localStorage.getItem('stylistOnboardingData') || '{}');
    localStorage.setItem('stylistOnboardingData', JSON.stringify({ 
      ...savedData, 
      ...formData,
      social_links: {
        instagram: formData.social_instagram,
        website: formData.social_website,
        tiktok: formData.social_tiktok
      }
    }));
    navigate('/onboarding/stylist/images');
  };

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4 sm:p-6 lg:p-8 font-body text-foreground">
      <div className="w-full max-w-4xl mx-auto">
        <h1 className="font-display text-2xl sm:text-3xl md:text-4xl lg:text-5xl text-center mb-6 sm:mb-8 text-foreground">Tell Us About Yourself</h1>
        <div className="p-4 sm:p-6 lg:p-8 border border-strandly-brown/30 rounded-lg bg-background shadow-warm">
          <h2 className="font-display text-xl sm:text-2xl lg:text-3xl mb-6 sm:mb-8 text-center text-foreground">Bio & Social Media</h2>
          <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-6">
            {/* Headline Field */}
            <div>
              <label htmlFor="headline" className="block text-sm sm:text-base font-medium text-foreground mb-2 sm:mb-3">
                Professional Headline *
              </label>
              <input
                type="text"
                id="headline"
                name="headline"
                value={formData.headline}
                onChange={handleChange}
                required
                placeholder="e.g., Expert Afro Hair Stylist with 10+ Years Experience"
                className="w-full p-3 sm:p-4 bg-warm-beige border border-strandly-brown/30 rounded-md focus:border-strandly-brown focus:ring-strandly-brown text-foreground placeholder:text-foreground/60 text-sm sm:text-base"
              />
            </div>

            {/* Bio Field */}
            <div>
              <label htmlFor="bio" className="block text-sm sm:text-base font-medium text-foreground mb-2 sm:mb-3">
                Tell us about your experience, style, and what makes you unique... *
              </label>
              <textarea
                id="bio"
                name="bio"
                value={formData.bio}
                onChange={handleChange}
                required
                rows={6}
                placeholder="Share your story, expertise, and what clients can expect from your services..."
                className="w-full p-3 sm:p-4 bg-warm-beige border border-strandly-brown/30 rounded-md focus:border-strandly-brown focus:ring-strandly-brown text-foreground placeholder:text-foreground/60 text-sm sm:text-base resize-y"
              />
            </div>

            {/* Social Media Fields */}
            <div className="space-y-4 sm:space-y-6">
              <h3 className="font-display text-lg sm:text-xl text-foreground mb-4 sm:mb-6">Social Media (Optional)</h3>
              
              {/* Social Media Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
                {/* Instagram */}
                <div>
                  <label htmlFor="social_instagram" className="block text-sm sm:text-base font-medium text-foreground mb-2 sm:mb-3">
                    <Instagram className="inline w-4 h-4 sm:w-5 sm:h-5 mr-2" />
                    Instagram Handle
                  </label>
                  <input
                    type="text"
                    id="social_instagram"
                    name="social_instagram"
                    value={formData.social_instagram}
                    onChange={handleChange}
                    placeholder="@yourusername or full URL"
                    className="w-full p-3 sm:p-4 bg-warm-beige border border-strandly-brown/30 rounded-md focus:border-strandly-brown focus:ring-strandly-brown text-foreground placeholder:text-foreground/60 text-sm sm:text-base"
                  />
                </div>

                {/* Website */}
                <div>
                  <label htmlFor="social_website" className="block text-sm sm:text-base font-medium text-foreground mb-2 sm:mb-3">
                    <Globe className="inline w-4 h-4 sm:w-5 sm:h-5 mr-2" />
                    Website
                  </label>
                  <input
                    type="url"
                    id="social_website"
                    name="social_website"
                    value={formData.social_website}
                    onChange={handleChange}
                    placeholder="https://yourwebsite.com"
                    className="w-full p-3 sm:p-4 bg-warm-beige border border-strandly-brown/30 rounded-md focus:border-strandly-brown focus:ring-strandly-brown text-foreground placeholder:text-foreground/60 text-sm sm:text-base"
                  />
                </div>

                {/* TikTok */}
                <div className="sm:col-span-2 lg:col-span-1">
                  <label htmlFor="social_tiktok" className="block text-sm sm:text-base font-medium text-foreground mb-2 sm:mb-3">
                    <Music className="inline w-4 h-4 sm:w-5 sm:h-5 mr-2" />
                    TikTok Handle
                  </label>
                  <input
                    type="text"
                    id="social_tiktok"
                    name="social_tiktok"
                    value={formData.social_tiktok}
                    onChange={handleChange}
                    placeholder="@yourusername"
                    className="w-full p-3 sm:p-4 bg-warm-beige border border-strandly-brown/30 rounded-md focus:border-strandly-brown focus:ring-strandly-brown text-foreground placeholder:text-foreground/60 text-sm sm:text-base"
                  />
                </div>
              </div>
            </div>

            {/* Navigation Buttons */}
            <div className="flex flex-col sm:flex-row justify-between gap-4 sm:gap-6 pt-6 sm:pt-8">
                     <button
                       type="button"
                       onClick={() => navigate('/onboarding/stylist/personal')}
                       className="w-full sm:w-auto px-6 py-3 sm:py-4 bg-background border border-strandly-brown/30 text-strandly-brown rounded-lg hover:bg-strandly-brown/10 transition-colors font-medium text-sm sm:text-base"
                     >
                       Back
                     </button>
              <button 
                type="submit" 
                className="w-full sm:w-auto px-6 py-3 sm:py-4 bg-strandly-brown text-white rounded-lg hover:bg-strandly-brown/90 transition-colors font-medium shadow-warm text-sm sm:text-base"
              >
                Next
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default BioPage;
