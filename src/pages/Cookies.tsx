import { Link } from "react-router-dom";
import { HeaderSimple } from "@/components/layout/HeaderSimple";
import Footer from "@/components/layout/Footer";
import BackButton from "@/components/BackButton";
import { useLegalDocument } from "@/hooks/useLegalDocument";
import { Skeleton } from "@/components/ui/skeleton";

// Static fallback content
const FALLBACK_CONTENT_EN = `
<h3 class="text-xl font-display text-foreground mb-3">1. What Are Cookies?</h3>
<p class="mb-6 text-foreground leading-relaxed">
  Cookies are small text files that are stored on your device when you visit a website. They help websites remember your preferences and improve overall user experience.
</p>

<h3 class="text-xl font-display text-foreground mb-3">2. Types of Cookies We Use</h3>
<ul class="list-disc pl-6 space-y-3 mb-6 text-foreground">
  <li><strong>Essential Cookies:</strong> Required for the basic operation of our website.</li>
  <li><strong>Analytics Cookies:</strong> Help us understand how visitors use our website so we can improve it.</li>
  <li><strong>Support/Chat Cookies:</strong> Enable customer support and chat features.</li>
</ul>

<h3 class="text-xl font-display text-foreground mb-3">3. Your Choices</h3>
<p class="mb-6 text-foreground leading-relaxed">
  You can choose which cookies to allow using our cookie banner. Essential cookies are always active. You can also delete cookies in your browser settings at any time.
</p>

<h3 class="text-xl font-display text-foreground mb-3">4. More Information</h3>
<p class="text-foreground leading-relaxed">
  For more details about how we process your personal data, please see our <a href="/datenschutz" class="text-accent underline hover:text-[#6B3F1D] transition-colors">Privacy Policy</a>.
</p>
`;

const FALLBACK_CONTENT_DE = `
<h3 class="text-xl font-display text-foreground mb-3">1. Was sind Cookies?</h3>
<p class="mb-6 text-foreground leading-relaxed">
  Cookies sind kleine Textdateien, die auf Ihrem Gerät gespeichert werden, wenn Sie eine Website besuchen. Sie helfen dabei, Einstellungen zu speichern und die Nutzung der Website zu optimieren.
</p>

<h3 class="text-xl font-display text-foreground mb-3">2. Arten von Cookies, die wir verwenden</h3>
<ul class="list-disc pl-6 space-y-3 mb-6 text-foreground">
  <li><strong>Essentielle Cookies:</strong> Für den Betrieb der Website unbedingt erforderlich.</li>
  <li><strong>Analyse-Cookies:</strong> Helfen uns zu verstehen, wie Besucher die Website nutzen, um sie zu verbessern.</li>
  <li><strong>Support/Chat-Cookies:</strong> Ermöglichen Kunden-Support und Chat-Funktionen.</li>
</ul>

<h3 class="text-xl font-display text-foreground mb-3">3. Ihre Auswahlmöglichkeiten</h3>
<p class="mb-6 text-foreground leading-relaxed">
  Über unser Cookie-Banner können Sie auswählen, welche Cookies Sie zulassen möchten. Essentielle Cookies sind immer aktiv. Sie können Cookies jederzeit über die Einstellungen Ihres Browsers löschen.
</p>

<h3 class="text-xl font-display text-foreground mb-3">4. Weitere Informationen</h3>
<p class="text-foreground leading-relaxed">
  Details zur Verarbeitung personenbezogener Daten finden Sie in unserer <a href="/datenschutz" class="text-accent underline hover:text-[#6B3F1D] transition-colors">Datenschutzerklärung</a>.
</p>
`;

const Cookies = () => {
  const { data: documentEn, isLoading: isLoadingEn } = useLegalDocument('cookies', 'en');
  const { data: documentDe, isLoading: isLoadingDe } = useLegalDocument('cookies', 'de');
  
  const isLoading = isLoadingEn || isLoadingDe;
  
  // Use CMS content if available, otherwise use fallback
  const contentEn = documentEn?.content || FALLBACK_CONTENT_EN;
  const contentDe = documentDe?.content || FALLBACK_CONTENT_DE;
  const lastUpdated = documentEn?.last_updated 
    ? new Date(documentEn.last_updated).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
    : "August 5, 2025";

  return (
    <div className="min-h-screen bg-background">
      <HeaderSimple />
      <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="max-w-4xl mx-auto">
          <div className="mb-8">
            <BackButton />
          </div>
          
          {/* Header Section */}
          <div className="text-center mb-12">
            {isLoading ? (
              <>
                <Skeleton className="h-12 w-1/2 mx-auto mb-4" />
                <Skeleton className="h-6 w-1/3 mx-auto" />
              </>
            ) : (
              <>
                <h1 className="text-4xl sm:text-5xl md:text-6xl font-display text-foreground mb-4">
                  Cookie Policy
                </h1>
                <p className="font-body text-lg text-foreground/80">
                  Last updated: {lastUpdated}
                </p>
              </>
            )}
          </div>

          {isLoading ? (
            <div className="space-y-8">
              <Skeleton className="h-64 w-full rounded-xl" />
              <Skeleton className="h-64 w-full rounded-xl" />
            </div>
          ) : (
            <div className="space-y-8 font-body text-lg">
              {/* English Section */}
              <section className="bg-background/50 rounded-xl p-8 shadow-soft">
                <h2 className="text-2xl font-display text-foreground mb-6">
                  Cookie Policy (English)
                </h2>
                <p className="mb-6 text-foreground leading-relaxed">
                  This website, Strandly (strandlyeu.com), uses cookies to improve your browsing experience and provide essential website functionality.
                </p>
                <div dangerouslySetInnerHTML={{ __html: contentEn }} />
              </section>

              {/* German Section */}
              <section className="bg-background/50 rounded-xl p-8 shadow-soft">
                <h2 className="text-2xl font-display text-foreground mb-6">
                  Cookie-Richtlinie (Deutsch)
                </h2>
                <p className="mb-6 text-foreground leading-relaxed">
                  Diese Website, Strandly (strandlyeu.com), verwendet Cookies, um Ihre Nutzererfahrung zu verbessern und die grundlegende Funktionalität der Website zu gewährleisten.
                </p>
                <div dangerouslySetInnerHTML={{ __html: contentDe }} />
              </section>
            </div>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default Cookies;
