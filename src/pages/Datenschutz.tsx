import { HeaderSimple } from "@/components/layout/HeaderSimple";
import Footer from "@/components/layout/Footer";
import BackButton from "@/components/BackButton";

const Datenschutz = () => {
  return (
    <div className="min-h-screen bg-background">
      <HeaderSimple />
      <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-16">
      <div className="mb-8">
          <BackButton />
        </div>
        <div className="max-w-4xl mx-auto">
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-display text-foreground mb-8">
            Datenschdocker build -f Dockerfile.prod -t your-app .utzerklärung
          </h1>
          
          <div className="prose prose-lg max-w-none text-foreground/80 font-body">
            <h2 className="text-2xl font-display text-foreground mt-8 mb-4">1. Datenschutz auf einen Blick</h2>
            
            <h3 className="text-xl font-display text-foreground mt-6 mb-3">Allgemeine Hinweise</h3>
            <p className="mb-4">
              Die folgenden Hinweise geben einen einfachen Überblick darüber, was mit Ihren personenbezogenen Daten passiert, wenn Sie diese Website besuchen. Personenbezogene Daten sind alle Daten, mit denen Sie persönlich identifiziert werden können. Ausführliche Informationen zum Thema Datenschutz entnehmen Sie unserer unter diesem Text aufgeführten Datenschutzerklärung.
            </p>
            
            <h3 className="text-xl font-display text-foreground mt-6 mb-3">Datenerfassung auf dieser Website</h3>
            <p className="mb-4">
              <strong>Wer ist verantwortlich für die Datenerfassung auf dieser Website?</strong><br />
              Die Datenverarbeitung auf dieser Website erfolgt durch den Websitebetreiber. Dessen Kontaktdaten können Sie dem Abschnitt „Hinweis zur Verantwortlichen Stelle" in dieser Datenschutzerklärung entnehmen.
            </p>
            
            <h2 className="text-2xl font-display text-foreground mt-8 mb-4">2. Hosting</h2>
            <p className="mb-4">
              Wir hosten die Inhalte unserer Website bei folgendem Anbieter:
            </p>
            <p className="mb-4">
              <strong>Netlify</strong><br />
              Netlify, Inc.<br />
              44 Tehama Street<br />
              San Francisco, CA 94105<br />
              USA
            </p>
            
            <h2 className="text-2xl font-display text-foreground mt-8 mb-4">3. Allgemeine Hinweise und Pflichtinformationen</h2>
            
            <h3 className="text-xl font-display text-foreground mt-6 mb-3">Datenschutz</h3>
            <p className="mb-4">
              Die Betreiber dieser Seiten nehmen den Schutz Ihrer persönlichen Daten sehr ernst. Wir behandeln Ihre personenbezogenen Daten vertraulich und entsprechend den gesetzlichen Datenschutzvorschriften sowie dieser Datenschutzerklärung.
            </p>
            
            <h3 className="text-xl font-display text-foreground mt-6 mb-3">Hinweis zur verantwortlichen Stelle</h3>
            <p className="mb-4">
              Die verantwortliche Stelle für die Datenverarbeitung auf dieser Website ist:
            </p>
            <p className="mb-4">
              Strandly GmbH<br />
              Musterstraße 123<br />
              12345 Berlin<br />
              Deutschland<br />
              Telefon: +49 (0) 30 12345678<br />
              E-Mail: info@strandlyeu.com
            </p>
            
            <h2 className="text-2xl font-display text-foreground mt-8 mb-4">4. Datenerfassung auf dieser Website</h2>
            
            <h3 className="text-xl font-display text-foreground mt-6 mb-3">Cookies</h3>
            <p className="mb-4">
              Unsere Internetseiten verwenden so genannte „Cookies". Cookies sind kleine Textdateien und richten auf Ihrem Endgerät keinen Schaden an. Sie werden entweder vorübergehend für die Dauer einer Sitzung (Session-Cookies) oder dauerhaft (dauerhafte Cookies) auf Ihrem Endgerät gespeichert. Session-Cookies werden nach Ende Ihres Besuchs automatisch gelöscht. Dauerhafte Cookies bleiben auf Ihrem Endgerät gespeichert, bis Sie diese selbst löschen oder eine automatische Löschung durch Ihren Webbrowser erfolgt.
            </p>
            
            <h3 className="text-xl font-display text-foreground mt-6 mb-3">Server-Log-Dateien</h3>
            <p className="mb-4">
              Der Provider der Seiten erhebt und speichert automatisch Informationen in so genannten Server-Log-Dateien, die Ihr Browser automatisch an uns übermittelt. Dies sind:
            </p>
            <ul className="list-disc pl-6 mb-4">
              <li>Browsertyp und Browserversion</li>
              <li>verwendetes Betriebssystem</li>
              <li>Referrer URL</li>
              <li>Hostname des zugreifenden Rechners</li>
              <li>Uhrzeit der Serveranfrage</li>
              <li>IP-Adresse</li>
            </ul>
            
            <h2 className="text-2xl font-display text-foreground mt-8 mb-4">5. Plugins und Tools</h2>
            
            <h3 className="text-xl font-display text-foreground mt-6 mb-3">Google Maps</h3>
            <p className="mb-4">
              Diese Seite nutzt über eine API den Kartendienst Google Maps. Anbieter ist die Google Ireland Limited („Google"), Gordon House, Barrow Street, Dublin 4, Irland.
            </p>
            <p className="mb-4">
              Zur Nutzung der Funktionen von Google Maps ist es notwendig, Ihre IP-Adresse zu speichern. Diese Informationen werden in der Regel an einen Server von Google in den USA übertragen und dort gespeichert. Der Anbieter dieser Seite hat keinen Einfluss auf diese Datenübertragung.
            </p>
            
            <h2 className="text-2xl font-display text-foreground mt-8 mb-4">6. Ihre Rechte nach der DSGVO</h2>
            <p className="mb-4">
              Sie haben folgende Rechte bezüglich Ihrer personenbezogenen Daten:
            </p>
            <ul className="list-disc pl-6 mb-4">
              <li><strong>Recht auf Auskunft</strong> (Art. 15 DSGVO): Sie können Auskunft über die von uns verarbeiteten personenbezogenen Daten verlangen.</li>
              <li><strong>Recht auf Berichtigung</strong> (Art. 16 DSGVO): Sie haben das Recht auf Berichtigung unrichtiger oder Vervollständigung unvollständiger Daten.</li>
              <li><strong>Recht auf Löschung</strong> (Art. 17 DSGVO): Sie können die Löschung Ihrer personenbezogenen Daten verlangen.</li>
              <li><strong>Recht auf Einschränkung der Verarbeitung</strong> (Art. 18 DSGVO): Sie können die Einschränkung der Verarbeitung verlangen.</li>
              <li><strong>Recht auf Datenübertragbarkeit</strong> (Art. 20 DSGVO): Sie haben das Recht, Ihre Daten in einem strukturierten, gängigen und maschinenlesbaren Format zu erhalten.</li>
              <li><strong>Widerspruchsrecht</strong> (Art. 21 DSGVO): Sie können der Verarbeitung Ihrer personenbezogenen Daten widersprechen.</li>
              <li><strong>Recht auf Beschwerde</strong> (Art. 77 DSGVO): Sie haben das Recht, sich bei einer Aufsichtsbehörde zu beschweren.</li>
            </ul>

            <h2 className="text-2xl font-display text-foreground mt-8 mb-4">7. Datensicherheit und SOC2 Compliance</h2>
            <p className="mb-4">
              Strandly ist nach SOC2 Type II zertifiziert und implementiert umfassende Sicherheitsmaßnahmen zum Schutz Ihrer Daten:
            </p>
            <ul className="list-disc pl-6 mb-4">
              <li><strong>Verschlüsselung:</strong> Alle Daten werden sowohl bei der Übertragung (TLS 1.3) als auch im Ruhezustand (AES-256) verschlüsselt.</li>
              <li><strong>Zugriffskontrolle:</strong> Multi-Faktor-Authentifizierung und rollenbasierte Zugriffskontrollen.</li>
              <li><strong>Überwachung:</strong> Kontinuierliche Überwachung und Protokollierung aller Systemzugriffe.</li>
              <li><strong>Backup und Recovery:</strong> Regelmäßige, verschlüsselte Backups mit getesteten Wiederherstellungsverfahren.</li>
              <li><strong>Physische Sicherheit:</strong> Unsere Server befinden sich in zertifizierten Rechenzentren mit strengen physischen Sicherheitsmaßnahmen.</li>
            </ul>

            <h2 className="text-2xl font-display text-foreground mt-8 mb-4">8. Datenverarbeitung für Buchungen</h2>
            <p className="mb-4">
              Bei der Buchung von Terminen verarbeiten wir folgende Daten:
            </p>
            <ul className="list-disc pl-6 mb-4">
              <li>Name und Kontaktdaten (E-Mail, Telefonnummer)</li>
              <li>Terminwünsche und Präferenzen</li>
              <li>Zahlungsinformationen (verschlüsselt verarbeitet)</li>
              <li>Kommunikationsverlauf</li>
            </ul>
            <p className="mb-4">
              <strong>Rechtsgrundlage:</strong> Art. 6 Abs. 1 lit. b DSGVO (Vertragserfüllung)<br />
              <strong>Speicherdauer:</strong> Bis zur vollständigen Abwicklung des Vertrags plus gesetzliche Aufbewahrungsfristen
            </p>

            <h2 className="text-2xl font-display text-foreground mt-8 mb-4">9. Marketing und Newsletter</h2>
            <p className="mb-4">
              Mit Ihrer Einwilligung (Art. 6 Abs. 1 lit. a DSGVO) senden wir Ihnen Newsletter und Marketing-E-Mails zu. Sie können sich jederzeit abmelden.
            </p>

            <h2 className="text-2xl font-display text-foreground mt-8 mb-4">10. Datenübertragung in Drittländer</h2>
            <p className="mb-4">
              Einige unserer Dienstleister (z.B. Google, Clerk) haben Server in den USA. Wir verwenden Standardvertragsklauseln (SCCs) und zusätzliche Garantien, um ein angemessenes Datenschutzniveau sicherzustellen.
            </p>

            <h2 className="text-2xl font-display text-foreground mt-8 mb-4">11. Kontakt und Datenschutzbeauftragter</h2>
            <p className="mb-4">
              Bei Fragen zum Datenschutz wenden Sie sich an:
            </p>
            <p className="mb-4">
              <strong>Datenschutzbeauftragter:</strong><br />
              Strandly GmbH<br />
              Datenschutz<br />
              Musterstraße 123<br />
              12345 Berlin<br />
              E-Mail: privacy@strandlyeu.com
            </p>

            <h2 className="text-2xl font-display text-foreground mt-8 mb-4">12. Änderungen dieser Datenschutzerklärung</h2>
            <p className="mb-4">
              Wir behalten uns vor, diese Datenschutzerklärung zu aktualisieren. Die aktuelle Version finden Sie stets auf dieser Seite.
            </p>
            
            <p className="mb-4 text-sm text-foreground/60">
              Stand: {new Date().toLocaleDateString('de-DE')}
            </p>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default Datenschutz;
