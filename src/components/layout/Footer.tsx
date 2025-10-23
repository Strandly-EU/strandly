import { Button } from "@/components/ui/button";
import { Instagram, Facebook, Twitter, Youtube } from "lucide-react";

import { Link } from "react-router-dom";

export const Footer = () => {
  return (
    <footer className="bg-primary text-primary-foreground">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        {/* Newsletter Section */}
        {/* <div className="py-12 border-b border-primary-foreground/20">
          <div className="max-w-2xl mx-auto text-center">
            <h3 className="text-2xl font-prata mb-4">
              Take Your Stylist Search Anywhere
            </h3>
            <p className="text-primary-foreground/80 mb-6">
              Get the Strandly app and discover amazing Afro hair stylists on-the-go.
              Book appointments, view portfolios, and connect with specialists near you.
            </p>
            <Button 
              variant="outline" 
              size="lg" 
              className="bg-primary-foreground text-primary hover:bg-primary-foreground/90"
              onClick={() => window.open('https://apps.apple.com/app/strandly', '_blank')}
            >
              Download the App
            </Button>
          </div>
        </div> */}

        {/* Footer Links */}
        <div className="py-12">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            {/* Logo and Description */}
            <div className="col-span-1 md:col-span-2">
              <h2 className="text-2xl font-display font-bold mb-4">Strandly</h2>
              <p className="text-primary-foreground/80 mb-6 max-w-md">
                Connecting you with Europe's best Afro hair specialists. 
                Book appointments, discover new styles, and celebrate your natural beauty.
              </p>
              <div className="flex space-x-4">
                <Button 
                  variant="ghost" 
                  size="icon" 
                  className="text-primary-foreground hover:bg-primary-foreground/10"
                  onClick={() => window.open('https://instagram.com/strandly', '_blank')}
                >
                  <Instagram className="h-5 w-5" />
                </Button>
                <Button 
                  variant="ghost" 
                  size="icon" 
                  className="text-primary-foreground hover:bg-primary-foreground/10"
                  onClick={() => window.open('https://facebook.com/strandly', '_blank')}
                >
                  <Facebook className="h-5 w-5" />
                </Button>
                <Button 
                  variant="ghost" 
                  size="icon" 
                  className="text-primary-foreground hover:bg-primary-foreground/10"
                  onClick={() => window.open('https://twitter.com/strandly', '_blank')}
                >
                  <Twitter className="h-5 w-5" />
                </Button>
                <Button 
                  variant="ghost" 
                  size="icon" 
                  className="text-primary-foreground hover:bg-primary-foreground/10"
                  onClick={() => window.open('https://youtube.com/strandly', '_blank')}
                >
                  <Youtube className="h-5 w-5" />
                </Button>
              </div>
            </div>

            {/* Quick Links */}
            <div>
              <h4 className="font-semibold mb-4 font-body">Quick Links</h4>
              <ul className="space-y-2">
                <li>
                  <Link to="/" className="text-primary-foreground/80 hover:text-primary-foreground transition-colors font-body">Home</Link>
                </li>
                <li>
                  <Link to="/search" className="text-primary-foreground/80 hover:text-primary-foreground transition-colors font-body">Find Stylists</Link>
                </li>
                <li>
                  <a href="#" className="text-primary-foreground/80 hover:text-primary-foreground transition-colors font-body">About Us</a>
                </li>
                <li>
                  <Link to="/blog" className="text-primary-foreground/80 hover:text-primary-foreground transition-colors font-body">Blog</Link>
                </li>
              </ul>
            </div>

            {/* Legal */}
            <div>
              <h4 className="font-semibold mb-4 font-body">Legal</h4>
              <ul className="space-y-2">
                <li>
                  <a href="/impressum" className="text-primary-foreground/80 hover:text-primary-foreground transition-colors">
                    Impressum
                  </a>
                </li>
                <li>
                  <a href="/datenschutz" className="text-primary-foreground/80 hover:text-primary-foreground transition-colors">
                    Datenschutz
                  </a>
                </li>
                <li>
                  <a href="/terms" className="text-primary-foreground/80 hover:text-primary-foreground transition-colors">
                    Terms of Service
                  </a>
                </li>
                <li>
                  <a href="/cookies" className="text-primary-foreground/80 hover:text-primary-foreground transition-colors">
                    Cookie Policy
                  </a>
                </li>
                <li>
                  <a href="/contact" className="text-primary-foreground/80 hover:text-primary-foreground transition-colors">
                    Contact Us
                  </a>
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* Copyright */}
        <div className="py-6 border-t border-primary-foreground/20">
          <div className="flex flex-col md:flex-row justify-between items-center">
            <p className="text-primary-foreground/60 text-sm">
              © 2024 Strandly. All rights reserved.
            </p>
            <p className="text-primary-foreground/60 text-sm mt-2 md:mt-0">
              Celebrating Afro hair beauty across Europe
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
};