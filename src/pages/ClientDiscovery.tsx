import { HeaderSimple } from "@/components/layout/HeaderSimple";
import { Footer } from "@/components/layout/Footer";
import { HeroSection } from "@/components/sections/HeroSection";
import { UnifiedFeaturedStylists } from "@/components/sections/UnifiedFeaturedStylists";
import { HowItWorks } from "@/components/sections/HowItWorks";
import { Services } from "@/components/sections/Services";
import { Testimonials } from "@/components/sections/Testimonials";
import { FAQ } from "@/components/sections/FAQ";
import { CookieConsentBanner, CookieSettingsModal } from "@/components/CookieConsentBanner";
import { useCookieConsent } from "@/hooks/useCookieConsent";

const ClientDiscovery = () => {
  const {
    acceptAll,
    rejectAll,
    showCookieSettings,
    hideCookieSettings,
    showSettings,
    saveCustomSettings
  } = useCookieConsent();

  return (
    <div className="min-h-screen bg-background">
      <HeaderSimple />
      <main>
        <HeroSection />
        <UnifiedFeaturedStylists />
        <HowItWorks />
        <Services />
        <Testimonials />
        <FAQ />
      </main>
      <Footer />
      
      {/* Cookie Consent Banner */}
      <CookieConsentBanner
        onAccept={acceptAll}
        onReject={rejectAll}
        onCustomize={showCookieSettings}
      />
      
      {/* Cookie Settings Modal */}
      <CookieSettingsModal
        isOpen={showSettings}
        onClose={hideCookieSettings}
        onSave={saveCustomSettings}
      />
    </div>
  );
};

export default ClientDiscovery;
