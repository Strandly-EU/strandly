import { HeaderSimple } from "@/components/layout/HeaderSimple";
import { Footer } from "@/components/layout/Footer";
import BackButton from "@/components/BackButton";

const Terms = () => {
  return (
    <div className="min-h-screen bg-background">
      <HeaderSimple />
      <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="max-w-4xl mx-auto">
          <div className="mb-8">
            <BackButton />
          </div>
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-display text-foreground mb-8">
            Terms of Service
          </h1>
          
          <div className="prose prose-lg max-w-none text-foreground/80 font-body">
            <p className="mb-6">
              Effective Date: 01.08.2025
            </p>
            <p className="mb-6">
              Welcome to Strandly, the platform connecting clients and Afro hairstylists across Europe. By using our website or services, you agree to the following terms:
            </p>

            <h2 className="text-2xl font-display text-foreground mt-8 mb-4">Our Service</h2>
            <p className="mb-6">
              Strandly is a booking platform. We connect clients with hairstylists but do not operate salons or provide hairstyling services directly.
            </p>

            <h2 className="text-2xl font-display text-foreground mt-8 mb-4">Bookings & Payments</h2>
            <ul className="list-disc pl-6 mb-6">
              <li>Bookings are agreements between clients and stylists.</li>
              <li>Payments and cancellations follow the stylist's terms.</li>
              <li>Strandly is not responsible for service quality but encourages honest reviews to maintain trust.</li>
            </ul>

            <h2 className="text-2xl font-display text-foreground mt-8 mb-4">User Responsibilities</h2>
            <ul className="list-disc pl-6 mb-6">
              <li>Provide accurate information when using the platform.</li>
              <li>Respect stylists and other users in all interactions.</li>
              <li>Do not misuse Strandly for spam, fraud, or harmful activity.</li>
            </ul>

            <h2 className="text-2xl font-display text-foreground mt-8 mb-4">Stylist Responsibilities</h2>
            <ul className="list-disc pl-6 mb-6">
              <li>Share accurate service details and pricing.</li>
              <li>Deliver safe, professional services.</li>
              <li>Comply with local regulations and licensing requirements.</li>
            </ul>

            <h2 className="text-2xl font-display text-foreground mt-8 mb-4">Liability</h2>
            <p className="mb-6">
              Strandly acts solely as a platform.
              We are not liable for damages, injuries, or dissatisfaction arising from services booked through our site.
            </p>

            <h2 className="text-2xl font-display text-foreground mt-8 mb-4">Privacy</h2>
            <p className="mb-6">
              We value your privacy.
              See our <a href="/privacy-policy" className="text-accent hover:underline">Privacy Policy</a> for details on how we handle your personal data in line with GDPR.
            </p>

            <h2 className="text-2xl font-display text-foreground mt-8 mb-4">Contact</h2>
            <p className="mb-6">
              Questions about these terms? Reach us at:
              <br />
              Email: <a href="mailto:legal@strandlyeu.com" className="text-accent hover:underline">legal@strandlyeu.com</a>
            </p>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default Terms;
