import { HeaderSimple } from "@/components/layout/HeaderSimple";
import { Footer } from "@/components/layout/Footer";

const Impressum = () => {
  return (
    <div className="min-h-screen bg-background">
      <HeaderSimple />
      <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-display text-foreground mb-8">
            Impressum
          </h1>
          
          <div className="prose prose-lg max-w-none text-foreground/80 font-body">
            <h2 className="text-2xl font-display text-foreground mt-8 mb-4">Angaben gemäß § 5 TMG</h2>
            
            <p className="mb-4">
              <strong>Strandly GmbH</strong><br />
              Musterstraße 123<br />
              12345 Berlin<br />
              Deutschland
            </p>
            
            <h3 className="text-xl font-display text-foreground mt-6 mb-3">Vertreten durch:</h3>
            <p className="mb-4">Geschäftsführer: [Name]</p>
            
            <h3 className="text-xl font-display text-foreground mt-6 mb-3">Kontakt:</h3>
            <p className="mb-4">
              Telefon: +49 (0) 30 12345678<br />
              E-Mail: info@strandlyeu.com
            </p>
            
            <h3 className="text-xl font-display text-foreground mt-6 mb-3">Registereintrag:</h3>
            <p className="mb-4">
              Eintragung im Handelsregister.<br />
              Registergericht: Amtsgericht Charlottenburg<br />
              Registernummer: HRB 123456 B
            </p>
            
            <h3 className="text-xl font-display text-foreground mt-6 mb-3">Umsatzsteuer-ID:</h3>
            <p className="mb-4">
              Umsatzsteuer-Identifikationsnummer gemäß § 27 a Umsatzsteuergesetz:<br />
              DE123456789
            </p>
            
            <h3 className="text-xl font-display text-foreground mt-6 mb-3">Verantwortlich für den Inhalt nach § 55 Abs. 2 RStV:</h3>
            <p className="mb-4">
              [Name]<br />
              Musterstraße 123<br />
              12345 Berlin
            </p>
            
            <h2 className="text-2xl font-display text-foreground mt-8 mb-4">Haftungsausschluss</h2>
            
            <h3 className="text-xl font-display text-foreground mt-6 mb-3">Haftung für Inhalte</h3>
            <p className="mb-4">
              Als Diensteanbieter sind wir gemäß § 7 Abs.1 TMG für eigene Inhalte auf diesen Seiten nach den allgemeinen Gesetzen verantwortlich. Nach §§ 8 bis 10 TMG sind wir als Diensteanbieter jedoch nicht unter der Verpflichtung, übermittelte oder gespeicherte fremde Informationen zu überwachen oder nach Umständen zu forschen, die auf eine rechtswidrige Tätigkeit hinweisen.
            </p>
            
            <h3 className="text-xl font-display text-foreground mt-6 mb-3">Haftung für Links</h3>
            <p className="mb-4">
              Unser Angebot enthält Links zu externen Websites Dritter, auf deren Inhalte wir keinen Einfluss haben. Deshalb können wir für diese fremden Inhalte auch keine Gewähr übernehmen. Für die Inhalte der verlinkten Seiten ist stets der jeweilige Anbieter oder Betreiber der Seiten verantwortlich.
            </p>
            
            <h3 className="text-xl font-display text-foreground mt-6 mb-3">Urheberrecht</h3>
            <p className="mb-4">
              Die durch die Seitenbetreiber erstellten Inhalte und Werke auf diesen Seiten unterliegen dem deutschen Urheberrecht. Die Vervielfältigung, Bearbeitung, Verbreitung und jede Art der Verwertung außerhalb der Grenzen des Urheberrechtes bedürfen der schriftlichen Zustimmung des jeweiligen Autors bzw. Erstellers.
            </p>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default Impressum;
