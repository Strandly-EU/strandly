import { HeaderSimple } from "@/components/layout/HeaderSimple";
import { Footer } from "@/components/layout/Footer";
import BackButton from "@/components/BackButton";

const Impressum = () => {
  return (
    <div className="min-h-screen bg-background">
      <HeaderSimple />
      <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="max-w-4xl mx-auto">
          <div className="mb-8">
            <BackButton />
          </div>
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-display text-foreground mb-8">
            Impressum
          </h1>
          
          <div className="prose prose-lg max-w-none text-foreground/80 font-body">
            <p className="mb-6">
              <strong>Strandly</strong>
              <br />
              Sheila Chelangat
              <br />
              Gehestraße 13
              <br />
              01127 Dresden
              <br />
              Deutschland
            </p>
            <p className="mb-6">
              <strong>Vertreten durch:</strong>
              <br />
              Sheila Chelangat
            </p>
            <p className="mb-6">
              <strong>Kontakt:</strong>
              <br />
              E-Mail: <a href="mailto:contact@strandly.com" className="text-accent hover:underline">contact@strandly.com</a>
            </p>
            <p className="mb-6">
              <strong>Geschäftsinformationen:</strong>
              <ul className="list-disc pl-6 mb-6">
                <li>Geschäftstyp: Einzelunternehmen</li>
                <li>Registriert in: Dresden, Deutschland</li>
              </ul>
            </p>
            <p className="mb-6">
              <strong>Verantwortlich für den Inhalt (§ 55 Abs. 2 RStV):</strong>
              <br />
              Sheila Chelangat
            </p>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default Impressum;
