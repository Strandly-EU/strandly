import { HeaderSimple } from "@/components/layout/HeaderSimple";
import { Footer } from "@/components/layout/Footer";
import { HeroSection } from "@/components/sections/HeroSection";
import { UnifiedFeaturedStylists } from "@/components/sections/UnifiedFeaturedStylists";
import { HowItWorks } from "@/components/sections/HowItWorks";
import { Services } from "@/components/sections/Services";
import { Testimonials } from "@/components/sections/Testimonials";
import { FAQ } from "@/components/sections/FAQ";

const Index = () => {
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
    </div>
  );
};

export default Index;
