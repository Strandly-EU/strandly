import { HeaderSimple } from "@/components/layout/HeaderSimple";
import { Footer } from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Mail, Phone, MapPin } from "lucide-react";

const Contact = () => {
  return (
    <div className="min-h-screen bg-background">
      <HeaderSimple />
      <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-display text-foreground mb-8 text-center">
            Contact Us
          </h1>
          
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
            {/* Contact Information */}
            <div>
              <h2 className="text-2xl font-display text-foreground mb-6">Get in Touch</h2>
              <p className="text-foreground/80 mb-8 font-body">
                Have questions about our services or need help with your booking? 
                We're here to help you find the perfect stylist for your Afro hair needs.
              </p>
              
              <div className="space-y-6">
                <div className="flex items-start gap-4">
                  <Mail className="w-6 h-6 text-[#6B3F1D] mt-1 flex-shrink-0" />
                  <div>
                    <h3 className="font-semibold text-foreground mb-1">Email</h3>
                    <p className="text-foreground/80 font-body">info@strandlyeu.com</p>
                    <p className="text-foreground/60 text-sm font-body">We'll respond within 24 hours</p>
                  </div>
                </div>
                
                <div className="flex items-start gap-4">
                  <Phone className="w-6 h-6 text-[#6B3F1D] mt-1 flex-shrink-0" />
                  <div>
                    <h3 className="font-semibold text-foreground mb-1">Phone</h3>
                    <p className="text-foreground/80 font-body">+49 (0) 30 12345678</p>
                    <p className="text-foreground/60 text-sm font-body">Mon-Fri 9AM-6PM CET</p>
                  </div>
                </div>
                
                <div className="flex items-start gap-4">
                  <MapPin className="w-6 h-6 text-[#6B3F1D] mt-1 flex-shrink-0" />
                  <div>
                    <h3 className="font-semibold text-foreground mb-1">Address</h3>
                    <p className="text-foreground/80 font-body">
                      Strandly GmbH<br />
                      Musterstraße 123<br />
                      12345 Berlin, Deutschland
                    </p>
                  </div>
                </div>
              </div>
            </div>
            
            {/* Contact Form */}
            <div>
              <h2 className="text-2xl font-display text-foreground mb-6">Send us a Message</h2>
              <form className="space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="firstName" className="text-foreground font-body">First Name</Label>
                    <Input
                      id="firstName"
                      type="text"
                      placeholder="Your first name"
                      className="mt-1 bg-[#e7cfb1] border-[#6B3F1D]/30 focus:border-[#6B3F1D] focus:ring-[#6B3F1D]"
                    />
                  </div>
                  <div>
                    <Label htmlFor="lastName" className="text-foreground font-body">Last Name</Label>
                    <Input
                      id="lastName"
                      type="text"
                      placeholder="Your last name"
                      className="mt-1 bg-[#e7cfb1] border-[#6B3F1D]/30 focus:border-[#6B3F1D] focus:ring-[#6B3F1D]"
                    />
                  </div>
                </div>
                
                <div>
                  <Label htmlFor="email" className="text-foreground font-body">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="your.email@example.com"
                    className="mt-1 bg-[#e7cfb1] border-[#6B3F1D]/30 focus:border-[#6B3F1D] focus:ring-[#6B3F1D]"
                  />
                </div>
                
                <div>
                  <Label htmlFor="subject" className="text-foreground font-body">Subject</Label>
                  <Input
                    id="subject"
                    type="text"
                    placeholder="What's this about?"
                    className="mt-1 bg-[#e7cfb1] border-[#6B3F1D]/30 focus:border-[#6B3F1D] focus:ring-[#6B3F1D]"
                  />
                </div>
                
                <div>
                  <Label htmlFor="message" className="text-foreground font-body">Message</Label>
                  <Textarea
                    id="message"
                    placeholder="Tell us how we can help you..."
                    rows={6}
                    className="mt-1 bg-[#e7cfb1] border-[#6B3F1D]/30 focus:border-[#6B3F1D] focus:ring-[#6B3F1D]"
                  />
                </div>
                
                <Button
                  type="submit"
                  className="w-full bg-[#6B3F1D] hover:bg-[#6B3F1D]/90 text-white font-body"
                >
                  Send Message
                </Button>
              </form>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default Contact;
