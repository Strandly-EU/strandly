import { HeaderSimple } from "@/components/layout/HeaderSimple";
import { Footer } from "@/components/layout/Footer";

const Cookies = () => {
  return (
    <div className="min-h-screen bg-background">
      <HeaderSimple />
      <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-display text-foreground mb-8">
            Cookie Policy
          </h1>
          
          <div className="prose prose-lg max-w-none text-foreground/80 font-body">
            <h2 className="text-2xl font-display text-foreground mt-8 mb-4">What are Cookies?</h2>
            <p className="mb-4">
              Cookies are small text files that are placed on your computer or mobile device when you visit our website. They are widely used to make websites work more efficiently and to provide information to website owners.
            </p>
            
            <h2 className="text-2xl font-display text-foreground mt-8 mb-4">How We Use Cookies</h2>
            <p className="mb-4">
              Strandly uses cookies to enhance your browsing experience, analyze site traffic, and personalize content. We use both session cookies (which expire when you close your browser) and persistent cookies (which stay on your device until you delete them).
            </p>
            
            <h2 className="text-2xl font-display text-foreground mt-8 mb-4">Types of Cookies We Use</h2>
            
            <h3 className="text-xl font-display text-foreground mt-6 mb-3">Essential Cookies</h3>
            <p className="mb-4">
              These cookies are necessary for the website to function properly. They enable basic functions like page navigation, access to secure areas of the website, and remember your preferences. The website cannot function properly without these cookies.
            </p>
            
            <h3 className="text-xl font-display text-foreground mt-6 mb-3">Analytics Cookies</h3>
            <p className="mb-4">
              These cookies help us understand how visitors interact with our website by collecting and reporting information anonymously. This helps us improve our website's performance and user experience.
            </p>
            
            <h3 className="text-xl font-display text-foreground mt-6 mb-3">Marketing Cookies</h3>
            <p className="mb-4">
              These cookies are used to track visitors across websites. The intention is to display ads that are relevant and engaging for the individual user and thereby more valuable for publishers and third party advertisers.
            </p>
            
            <h3 className="text-xl font-display text-foreground mt-6 mb-3">Preference Cookies</h3>
            <p className="mb-4">
              These cookies enable the website to remember information that changes the way the website behaves or looks, like your preferred language or the region that you are in.
            </p>
            
            <h2 className="text-2xl font-display text-foreground mt-8 mb-4">Third-Party Cookies</h2>
            <p className="mb-4">
              We may also use third-party cookies from services like Google Analytics to help us understand how our website is used. These cookies are subject to the respective privacy policies of these third parties.
            </p>
            
            <h2 className="text-2xl font-display text-foreground mt-8 mb-4">Managing Your Cookie Preferences</h2>
            <p className="mb-4">
              You can control and/or delete cookies as you wish. You can delete all cookies that are already on your computer and you can set most browsers to prevent them from being placed. If you do this, however, you may have to manually adjust some preferences every time you visit a site and some services and functionalities may not work.
            </p>
            
            <h2 className="text-2xl font-display text-foreground mt-8 mb-4">Browser Settings</h2>
            <p className="mb-4">
              Most web browsers allow you to control cookies through their settings preferences. However, limiting the ability of websites to set cookies may worsen your overall user experience.
            </p>
            
            <h2 className="text-2xl font-display text-foreground mt-8 mb-4">Contact Us</h2>
            <p className="mb-4">
              If you have any questions about our use of cookies, please contact us at info@strandlyeu.com.
            </p>
            
            <p className="mb-4 text-sm text-foreground/60">
              Last updated: {new Date().toLocaleDateString('de-DE')}
            </p>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default Cookies;
