import { HeaderSimple } from "@/components/layout/HeaderSimple";
import { Footer } from "@/components/layout/Footer";
import BackButton from "@/components/BackButton";

const Datenschutz = () => {
  return (
    <div className="min-h-screen bg-background">
      <HeaderSimple />
      <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="max-w-4xl mx-auto">
          <div className="mb-8">
            <BackButton />
          </div>
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-display text-foreground mb-8">
            Datenschutzerklärung
          </h1>
          
          <div className="prose prose-lg max-w-none text-foreground/80 font-body">
            <p className="mb-6">
              Ihre Privatsphäre ist uns wichtig. Diese Datenschutzerklärung erläutert, welche personenbezogenen Daten Strandly verarbeitet, wie Strandly sie verarbeitet und zu welchen Zwecken.
            </p>
            
            <h2 className="text-2xl font-display text-foreground mt-8 mb-4">Informationen, die wir sammeln</h2>
            <p className="mb-6">
              Wir erheben Daten, um effektiv zu arbeiten und Ihnen die besten Erfahrungen mit unseren Diensten zu bieten. Sie stellen einige dieser Daten direkt zur Verfügung, z. B. wenn Sie ein Konto erstellen, während andere Daten automatisch basierend auf Ihrer Interaktion mit unseren Diensten erfasst werden.
            </p>
            
            <h2 className="text-2xl font-display text-foreground mt-8 mb-4">Wie wir Ihre Informationen verwenden</h2>
            <p className="mb-6">
              Wir verwenden die von uns gesammelten Informationen, um unsere Dienste bereitzustellen, zu warten und zu verbessern, um neue zu entwickeln und um Strandly und unsere Benutzer zu schützen. Wir verwenden diese Informationen auch, um Ihnen maßgeschneiderte Inhalte anzubieten – wie z. B. relevantere Suchergebnisse und Anzeigen.
            </p>
            
            <h2 className="text-2xl font-display text-foreground mt-8 mb-4">Ihre Rechte gemäß DSGVO</h2>
            <p className="mb-6">
              Sie haben das Recht, auf Ihre personenbezogenen Daten zuzugreifen, sie zu berichtigen oder zu löschen sowie das Recht, die Verarbeitung Ihrer Daten einzuschränken oder ihr zu widersprechen. Um diese Rechte auszuüben, kontaktieren Sie uns bitte unter <a href="mailto:privacy@strandly.com" className="text-accent hover:underline">privacy@strandly.com</a>
            </p>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default Datenschutz;
