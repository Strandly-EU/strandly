import { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { cn } from "@/lib/utils";
import { useFAQs } from "@/hooks/useCMSContent";

// Fallback FAQs
const FALLBACK_FAQS = [
  {
    question: "How does the app actually work?",
    answer: "Strandly connects you with verified Afro hair specialists in your area. Browse stylist profiles, view their portfolios, read reviews, and book appointments directly through the app. All payments are securely processed, and you can communicate with your stylist before your appointment."
  },
  {
    question: "Are the stylists experienced with Afro-textured hair?",
    answer: "Absolutely! All stylists on our platform are specifically chosen for their expertise with Afro-textured hair. They understand the unique needs of different hair textures and are trained in traditional and modern Afro hair styling techniques."
  },
  {
    question: "What types of styles can I book through the app?",
    answer: "Our stylists offer a wide range of services including braids (box braids, cornrows, Ghana braids), protective styles, wig installations, natural hair care, locs maintenance, twist-outs, silk presses, and color treatments specifically designed for Afro hair."
  }
];

export const FAQ = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const { data: cmsFaqs } = useFAQs();

  // Use CMS data or fallback
  const faqs = cmsFaqs && cmsFaqs.length > 0 
    ? cmsFaqs.map(f => ({ question: f.question, answer: f.answer }))
    : FALLBACK_FAQS;

  const toggleFAQ = (index: number) => {
    setOpenIndex(openIndex === index ? null : index);
  };

  return (
    <section className="py-16 sm:py-20 bg-background">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-prata font-bold text-foreground mb-4">
            Got Questions?
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            We're here to help! Check out our most frequently asked questions below.
          </p>
        </div>

        <div className="max-w-3xl mx-auto space-y-4">
          {faqs.map((faq, index) => (
            <div
              key={index}
              className="bg-card/50 backdrop-blur-sm border border-border rounded-lg overflow-hidden"
            >
              <button
                onClick={() => toggleFAQ(index)}
                className="w-full p-6 text-left flex items-center justify-between hover:bg-secondary/20 transition-colors"
              >
                <h3 className="text-lg font-semibold text-foreground pr-4">
                  {faq.question}
                </h3>
                {openIndex === index ? (
                  <ChevronUp className="h-5 w-5 text-primary flex-shrink-0" />
                ) : (
                  <ChevronDown className="h-5 w-5 text-primary flex-shrink-0" />
                )}
              </button>
              
              <div
                className={cn(
                  "overflow-hidden transition-all duration-300 ease-in-out",
                  openIndex === index ? "max-h-96 opacity-100" : "max-h-0 opacity-0"
                )}
              >
                <div className="p-6 pt-0 text-muted-foreground leading-relaxed">
                  {faq.answer}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};