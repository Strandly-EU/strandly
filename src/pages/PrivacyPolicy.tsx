import { HeaderSimple } from "@/components/layout/HeaderSimple";
import { Footer } from "@/components/layout/Footer";
import BackButton from "@/components/BackButton";

const PrivacyPolicy = () => {
  return (
    <div className="min-h-screen bg-background">
      <HeaderSimple />
      <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="max-w-4xl mx-auto">
          <div className="mb-8">
            <BackButton />
          </div>
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-display text-foreground mb-8">
            Privacy Policy
          </h1>
          
          <div className="prose prose-lg max-w-none text-foreground/80 font-body">
            <p className="mb-6">
              Effective Date: 01.08.2025
            </p>
            <p className="mb-6">
              At Strandly, we value your privacy and are committed to protecting your personal data. This Privacy Policy explains how we collect, use, and protect your information when you visit our website, join our waitlist, or use our services.
            </p>
            
            <h2 className="text-2xl font-display text-foreground mt-8 mb-4">1. Information We Collect</h2>
            <p className="mb-4">
              When you interact with Strandly, we may collect:
            </p>
            <ul className="list-disc pl-6 mb-6">
              <li>Personal Information: Name, email address, phone number (if provided).</li>
              <li>Account Details: When you join the waitlist or register on our app.</li>
              <li>Usage Data: IP address, browser type, and how you use our website.</li>
              <li>Cookie Data: Essential, analytics, and support cookies (with your consent).</li>
            </ul>
            <p className="mb-6">
              We only collect information that is necessary to provide our services and improve your experience.
            </p>
            
            <h2 className="text-2xl font-display text-foreground mt-8 mb-4">2. Legal Basis for Processing (GDPR)</h2>
            <p className="mb-4">
              We process your personal data based on the following legal grounds:
            </p>
            <ul className="list-disc pl-6 mb-6">
              <li><strong>Consent:</strong> For analytics cookies and marketing communications (you can withdraw at any time).</li>
              <li><strong>Legitimate Interest:</strong> For essential website functionality and service provision.</li>
              <li><strong>Contract Performance:</strong> To provide our services when you join the waitlist.</li>
            </ul>
            
            <h2 className="text-2xl font-display text-foreground mt-8 mb-4">3. How We Use Your Information</h2>
            <p className="mb-4">
              We use your information to:
            </p>
            <ul className="list-disc pl-6 mb-6">
              <li>Provide and manage our services (e.g., booking with stylists).</li>
              <li>Communicate updates, promotions, and important notices.</li>
              <li>Improve our website, app, and user experience.</li>
              <li>Comply with legal obligations.</li>
              <li>Analyze website usage to improve our services (with consent).</li>
            </ul>
            <p className="mb-6">
              We never sell your data to third parties.
            </p>
            
            <h2 className="text-2xl font-display text-foreground mt-8 mb-4">4. Data Retention</h2>
            <p className="mb-4">
              We retain your personal data for the following periods:
            </p>
            <ul className="list-disc pl-6 mb-6">
              <li><strong>Waitlist Data:</strong> 2 years from the date of collection, or until you request deletion.</li>
              <li><strong>Website Analytics:</strong> 26 months (Google Analytics standard).</li>
              <li><strong>Cookie Data:</strong> As specified in our Cookie Policy.</li>
              <li><strong>Support/Chat Data:</strong> 1 year from the last interaction.</li>
            </ul>
            <p className="mb-6">
              After these periods, we will securely delete or anonymize your data.
            </p>
            
            <h2 className="text-2xl font-display text-foreground mt-8 mb-4">5. Data Sharing</h2>
            <p className="mb-4">
              We only share your data with:
            </p>
            <ul className="list-disc pl-6 mb-6">
              <li>Service providers who support our website and app functionality (Supabase, Google Analytics, Tawk.to).</li>
              <li>Legal authorities if required by law.</li>
            </ul>
            <p className="mb-6">
              All third-party providers are required to keep your data secure and comply with GDPR.
            </p>
            
            <h2 className="text-2xl font-display text-foreground mt-8 mb-4">6. Data Security</h2>
            <p className="mb-4">
              We implement industry-standard security measures to protect your information against unauthorized access, loss, or misuse, including:
            </p>
            <ul className="list-disc pl-6 mb-6">
              <li>Encryption of data in transit and at rest.</li>
              <li>Regular security assessments and updates.</li>
              <li>Access controls and authentication measures.</li>
              <li>Secure data storage with Row Level Security (RLS).</li>
            </ul>
            
            <h2 className="text-2xl font-display text-foreground mt-8 mb-4">7. Data Breach Notification</h2>
            <p className="mb-4">
              In the unlikely event of a data breach that affects your personal data, we will:
            </p>
            <ul className="list-disc pl-6 mb-6">
              <li>Notify the relevant supervisory authority within 72 hours.</li>
              <li>Inform affected individuals without undue delay.</li>
              <li>Take immediate steps to contain and remediate the breach.</li>
              <li>Document all breach-related activities.</li>
            </ul>
            
            <h2 className="text-2xl font-display text-foreground mt-8 mb-4">8. Your Rights (GDPR)</h2>
            <p className="mb-4">
              If you are in the European Union, you have the right to:
            </p>
            <ul className="list-disc pl-6 mb-6">
              <li><strong>Access:</strong> Request a copy of your personal data.</li>
              <li><strong>Rectification:</strong> Request correction of inaccurate data.</li>
              <li><strong>Erasure:</strong> Request deletion of your data ("right to be forgotten").</li>
              <li><strong>Portability:</strong> Receive your data in a structured, machine-readable format.</li>
              <li><strong>Restriction:</strong> Limit how we process your data.</li>
              <li><strong>Objection:</strong> Object to processing based on legitimate interests.</li>
              <li><strong>Withdrawal:</strong> Withdraw consent at any time.</li>
            </ul>
            <p className="mb-4">
              To exercise your rights, contact us at: <a href="mailto:privacy@strandly.com" className="text-accent hover:underline">privacy@strandly.com</a>
            </p>
            <p className="mb-6">
              We will respond to your request within 30 days.
            </p>
            
            <h2 className="text-2xl font-display text-foreground mt-8 mb-4">9. International Data Transfers</h2>
            <p className="mb-4">
              Your data may be transferred to and processed in countries outside the European Economic Area (EEA). We ensure appropriate safeguards are in place, including:
            </p>
            <ul className="list-disc pl-6 mb-6">
              <li>Standard Contractual Clauses (SCCs) for data transfers.</li>
              <li>Adequacy decisions by the European Commission.</li>
              <li>Other appropriate safeguards as required by GDPR.</li>
            </ul>
            
            <h2 className="text-2xl font-display text-foreground mt-8 mb-4">10. Changes to This Privacy Policy</h2>
            <p className="mb-6">
              We may update this policy from time to time. Any changes will be posted here with a new effective date. We will notify you of significant changes via email or through our website.
            </p>
            
            <h2 className="text-2xl font-display text-foreground mt-8 mb-4">11. Contact Us</h2>
            <p className="mb-4">
              If you have any questions about this Privacy Policy or want to exercise your GDPR rights, reach us at:
            </p>
            <p className="mb-4">
              Email: <a href="mailto:privacy@strandly.co" className="text-accent hover:underline">privacy@strandly.co</a>
              <br />
              Data Protection Officer: <a href="mailto:dpo@strandly.co" className="text-accent hover:underline">dpo@strandly.co</a>
            </p>
            <p className="mb-6">
              You also have the right to lodge a complaint with your local data protection authority.
            </p>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default PrivacyPolicy;
