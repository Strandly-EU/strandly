import { HeaderSimple } from "@/components/layout/HeaderSimple";
import Footer from "@/components/layout/Footer";
import BackButton from "@/components/BackButton";

const Terms = () => {
  return (
    <div className="min-h-screen bg-background">
      <HeaderSimple />
      <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-16">
      <div className="mb-8">
          <BackButton />
        </div>
        <div className="max-w-4xl mx-auto">
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-display text-foreground mb-8">
            Terms of Service
          </h1>
          
          <div className="prose prose-lg max-w-none text-foreground/80 font-body">
            <h2 className="text-2xl font-display text-foreground mt-8 mb-4">1. Acceptance of Terms</h2>
            <p className="mb-4">
              By accessing and using Strandly, you accept and agree to be bound by the terms and provision of this agreement.
            </p>
            
            <h2 className="text-2xl font-display text-foreground mt-8 mb-4">2. Use License</h2>
            <p className="mb-4">
              Permission is granted to temporarily download one copy of Strandly per device for personal, non-commercial transitory viewing only. This is the grant of a license, not a transfer of title, and under this license you may not:
            </p>
            <ul className="list-disc pl-6 mb-4">
              <li>modify or copy the materials</li>
              <li>use the materials for any commercial purpose or for any public display</li>
              <li>attempt to reverse engineer any software contained on Strandly</li>
              <li>remove any copyright or other proprietary notations from the materials</li>
            </ul>
            
            <h2 className="text-2xl font-display text-foreground mt-8 mb-4">3. Disclaimer</h2>
            <p className="mb-4">
              The materials on Strandly are provided on an 'as is' basis. Strandly makes no warranties, expressed or implied, and hereby disclaims and negates all other warranties including without limitation, implied warranties or conditions of merchantability, fitness for a particular purpose, or non-infringement of intellectual property or other violation of rights.
            </p>
            
            <h2 className="text-2xl font-display text-foreground mt-8 mb-4">4. Limitations</h2>
            <p className="mb-4">
              In no event shall Strandly or its suppliers be liable for any damages (including, without limitation, damages for loss of data or profit, or due to business interruption) arising out of the use or inability to use the materials on Strandly, even if Strandly or a Strandly authorized representative has been notified orally or in writing of the possibility of such damage.
            </p>
            
            <h2 className="text-2xl font-display text-foreground mt-8 mb-4">5. Accuracy of Materials</h2>
            <p className="mb-4">
              The materials appearing on Strandly could include technical, typographical, or photographic errors. Strandly does not warrant that any of the materials on its website are accurate, complete or current.
            </p>
            
            <h2 className="text-2xl font-display text-foreground mt-8 mb-4">6. Links</h2>
            <p className="mb-4">
              Strandly has not reviewed all of the sites linked to our website and is not responsible for the contents of any such linked site. The inclusion of any link does not imply endorsement by Strandly of the site.
            </p>
            
            <h2 className="text-2xl font-display text-foreground mt-8 mb-4">7. Modifications</h2>
            <p className="mb-4">
              Strandly may revise these terms of service for its website at any time without notice. By using this website you are agreeing to be bound by the then current version of these terms of service.
            </p>
            
            <h2 className="text-2xl font-display text-foreground mt-8 mb-4">8. Data Protection and Privacy</h2>
            <p className="mb-4">
              We are committed to protecting your privacy and personal data in accordance with GDPR and SOC2 Type II standards. Our data processing practices are detailed in our Privacy Policy.
            </p>
            
            <h2 className="text-2xl font-display text-foreground mt-8 mb-4">9. Security and SOC2 Compliance</h2>
            <p className="mb-4">
              Strandly maintains SOC2 Type II certification and implements comprehensive security measures including:
            </p>
            <ul className="list-disc pl-6 mb-4">
              <li>End-to-end encryption for all data transmission and storage</li>
              <li>Multi-factor authentication and role-based access controls</li>
              <li>Continuous monitoring and logging of all system access</li>
              <li>Regular security audits and penetration testing</li>
              <li>Secure backup and disaster recovery procedures</li>
            </ul>
            
            <h2 className="text-2xl font-display text-foreground mt-8 mb-4">10. User Responsibilities</h2>
            <p className="mb-4">
              As a user of our platform, you agree to:
            </p>
            <ul className="list-disc pl-6 mb-4">
              <li>Provide accurate and up-to-date information</li>
              <li>Maintain the confidentiality of your account credentials</li>
              <li>Use the platform only for lawful purposes</li>
              <li>Respect the rights and privacy of other users</li>
              <li>Report any security concerns or suspicious activity</li>
            </ul>
            
            <h2 className="text-2xl font-display text-foreground mt-8 mb-4">11. Service Availability</h2>
            <p className="mb-4">
              We strive to maintain 99.9% uptime but cannot guarantee uninterrupted service. We reserve the right to perform maintenance, updates, or modifications that may temporarily affect service availability.
            </p>
            
            <h2 className="text-2xl font-display text-foreground mt-8 mb-4">12. Intellectual Property</h2>
            <p className="mb-4">
              All content, trademarks, and intellectual property on Strandly are owned by us or our licensors. You may not use our intellectual property without written permission.
            </p>
            
            <h2 className="text-2xl font-display text-foreground mt-8 mb-4">13. Termination</h2>
            <p className="mb-4">
              We may terminate or suspend your account at any time for violation of these terms. You may terminate your account at any time by contacting us.
            </p>
            
            <h2 className="text-2xl font-display text-foreground mt-8 mb-4">14. Governing Law</h2>
            <p className="mb-4">
              These terms and conditions are governed by and construed in accordance with the laws of Germany and you irrevocably submit to the exclusive jurisdiction of the courts in that state or location.
            </p>
            
            <h2 className="text-2xl font-display text-foreground mt-8 mb-4">15. Contact Information</h2>
            <p className="mb-4">
              For questions about these terms, please contact us at:
            </p>
            <p className="mb-4">
              Strandly GmbH<br />
              Musterstraße 123<br />
              12345 Berlin<br />
              Deutschland<br />
              E-Mail: legal@strandlyeu.com
            </p>
            
            <p className="mb-4 text-sm text-foreground/60">
              Last updated: {new Date().toLocaleDateString('en-US')}
            </p>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default Terms;
