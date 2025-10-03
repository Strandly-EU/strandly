
import { useState, useEffect } from 'react';
import { useUser } from '@clerk/clerk-react';
import { createDirectus, rest, updateItem, uploadFiles, readItems } from '@directus/sdk';
import { hybridAuth } from '@/lib/auth-hybrid';

const directus = createDirectus(import.meta.env.VITE_DIRECTUS_URL).with(rest());

const ImagesPage = () => {
  const { user } = useUser();
  const [coverImage, setCoverImage] = useState<File | null>(null);
  const [portfolio, setPortfolio] = useState<File[]>([]);

  useEffect(() => {
    const createDirectusUser = async () => {
      if (user && !localStorage.getItem('directusUserCreated')) {
        const stylistOnboardingData = JSON.parse(localStorage.getItem('stylistOnboardingData') || '{}');
        
        await hybridAuth.createDirectusUserFromClerk({
          email: user.primaryEmailAddress!.emailAddress,
          firstName: user.firstName || stylistOnboardingData.firstName,
          lastName: user.lastName || stylistOnboardingData.lastName,
          userType: 'stylist',
          clerkId: user.id,
          phone_number: stylistOnboardingData.phone_number,
          location: stylistOnboardingData.location,
          experience: stylistOnboardingData.experience,
          head_line: stylistOnboardingData.head_line,
          specialties: stylistOnboardingData.specialties,
          bio: stylistOnboardingData.bio,
        });

        await user.update({ publicMetadata: { userType: 'stylist' } });

        localStorage.setItem('directusUserCreated', 'true');
      }
    };

    createDirectusUser();
  }, [user]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      if (e.target.name === 'cover_image') {
        setCoverImage(e.target.files[0]);
      } else {
        setPortfolio(Array.from(e.target.files));
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    try {
      let coverImageId = null;
      if (coverImage) {
        const coverImageData = new FormData();
        coverImageData.append('file', coverImage);
        const response = await directus.request(uploadFiles(coverImageData));
        coverImageId = response.id;
      }

      const portfolioIds = [];
      if (portfolio.length > 0) {
        const portfolioData = new FormData();
        portfolio.forEach(file => {
          portfolioData.append('files[]', file);
        });
        const response = await directus.request(uploadFiles(portfolioData));
        portfolioIds.push(...(response as any[]).map(file => file.id));
      }

      const stylistProfiles = await directus.request(readItems('stylists', { filter: { profile: { _eq: user.id } } }));
      if (stylistProfiles.length === 0) {
        throw new Error('Stylist profile not found');
      }
      const stylistId = stylistProfiles[0].id;

      await directus.request(updateItem('stylists', stylistId, {
        cover_image: coverImageId,
        portfolio: portfolioIds,
      }));

      window.location.href = '/search';

    } catch (err: any) {
      console.error(err);
    }
  };

  return (
    <div className="min-h-screen bg-background p-8 font-body text-foreground">
      <div className="max-w-2xl mx-auto">
        <h1 className="font-display text-4xl text-center mb-8">Upload Your Images</h1>
        <div className="p-8 border border-border/30 rounded-lg bg-background">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label>Cover Image</label>
              <input type="file" name="cover_image" onChange={handleFileChange} className="w-full p-3 bg-background border border-border/30 rounded-md" />
            </div>
            <div>
              <label>Portfolio Images</label>
              <input type="file" name="portfolio" onChange={handleFileChange} multiple className="w-full p-3 bg-background border border-border/30 rounded-md" />
            </div>
            <button type="submit" className="w-full p-3 bg-primary text-white rounded-md">Finish</button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default ImagesPage;
