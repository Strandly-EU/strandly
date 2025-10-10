import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useUnifiedAuth } from "@/contexts/UnifiedAuthContext";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { HeroSection } from "@/components/sections/HeroSection";
import { UnifiedFeaturedStylists } from "@/components/sections/UnifiedFeaturedStylists";
import { HowItWorks } from "@/components/sections/HowItWorks";
import { Services } from "@/components/sections/Services";
import { Testimonials } from "@/components/sections/Testimonials";
import { FAQ } from "@/components/sections/FAQ";

const Index = () => {
  const { user, isLoading } = useUnifiedAuth();
  const navigate = useNavigate();

  useEffect(() => {
    // Check if user is a stylist and redirect to dashboard
    if (!isLoading && user?.user_type === 'stylist') {
      console.log('🏠 Index: Redirecting stylist to dashboard');
      navigate('/dashboard', { replace: true });
      return;
    }

    // Also check localStorage as fallback
    const localStorageUserType = localStorage.getItem('user_type') as 'client' | 'stylist' | null;
    if (!isLoading && localStorageUserType === 'stylist') {
      console.log('🏠 Index: Redirecting stylist to dashboard (localStorage fallback)');
      navigate('/dashboard', { replace: true });
      return;
    }

    // Check for stylist data as additional confirmation
    const hasStylistData = localStorage.getItem('stylistDataSynced') || localStorage.getItem('stylistOnboardingData');
    if (!isLoading && hasStylistData && !user?.user_type) {
      console.log('🏠 Index: Found stylist data, redirecting to dashboard');
      localStorage.setItem('user_type', 'stylist');
      navigate('/dashboard', { replace: true });
      return;
    }
  }, [user, isLoading, navigate]);

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main>
        <HeroSection />
        <UnifiedFeaturedStylists />
        <HowItWorks />
        <Services />
        <Testimonials />
        <FAQ />
      </main>
      <Footer />
    </div>
  );
};

export default Index;
