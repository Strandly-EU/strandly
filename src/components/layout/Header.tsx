import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Menu, X, MapPin, User, Search } from "lucide-react";
import { cn } from "@/lib/utils";

export const Header = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const navigate = useNavigate();

  // Utility class for Open Sans font
  const openSans = "font-[Open_Sans], 'Open Sans', Arial, sans-serif";
  // Prata font for logo
  const prataFont = "'Prata', serif";

  return (
    <header
      className="sticky top-0 z-50 w-full bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-b border-border"
      style={{ fontFamily: "'Open Sans', Arial, sans-serif" }}
    >
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between">
          {/* Logo */}
          <div className="flex items-center">
            {/* Circle SVG Logo */}
            {/* <svg
              width="36"
              height="36"
              viewBox="0 0 36 36"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="mr-2"
            >
              <circle cx="18" cy="18" r="16" stroke="#6366F1" strokeWidth="4" fill="#EEF2FF" />
            </svg> */}
            <Link
              to="/"
              className="text-2xl font-display font-bold text-primary"
              style={{ fontFamily: prataFont }}
            >
              Strandly
            </Link>
          </div>

          {/* Desktop Navigation */}
          <nav
            className="hidden md:flex items-center space-x-8 font-body"
            style={{ fontFamily: "'Open Sans', Arial, sans-serif" }}
          >
            <Link
              to="/"
              className="text-foreground hover:text-primary transition-colors font-bold"
              style={{ fontFamily: "'Open Sans', Arial, sans-serif" }}
            >
              Home
            </Link>
            <button
              onClick={() => navigate('/search')}
              className="text-foreground hover:text-primary transition-colors font-bold"
              style={{ fontFamily: "'Open Sans', Arial, sans-serif" }}
            >
              Search
            </button>
            <a
              href="#"
              className="text-foreground hover:text-primary transition-colors font-bold"
              style={{ fontFamily: "'Open Sans', Arial, sans-serif" }}
            >
              Blog
            </a>
          </nav>

          {/* Desktop Actions */}
          <div
            className="hidden md:flex items-center space-x-4"
            style={{ fontFamily: "'Open Sans', Arial, sans-serif" }}
          >
            <Button variant="outline" size="sm" className="font-bold" style={{ fontFamily: "'Open Sans', Arial, sans-serif" }}>
              <User className="h-4 w-4 mr-2" />
              <span className="font-bold" style={{ fontFamily: "'Open Sans', Arial, sans-serif" }}>Log In</span>
            </Button>
            <Button variant="hero" size="sm" className="font-bold" style={{ fontFamily: "'Open Sans', Arial, sans-serif" }}>
              <span className="font-bold" style={{ fontFamily: "'Open Sans', Arial, sans-serif" }}>Sign Up</span>
            </Button>
          </div>

          {/* Mobile Menu Button */}
          <button
            className="md:hidden p-2"
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            style={{ fontFamily: "'Open Sans', Arial, sans-serif" }}
          >
            {isMenuOpen ? (
              <X className="h-6 w-6" />
            ) : (
              <Menu className="h-6 w-6" />
            )}
          </button>
        </div>

        {/* Mobile Menu */}
        <div
          className={cn(
            "md:hidden transition-all duration-300 ease-in-out",
            isMenuOpen ? "max-h-96 opacity-100" : "max-h-0 opacity-0 overflow-hidden"
          )}
          style={{ fontFamily: "'Open Sans', Arial, sans-serif" }}
        >
          <nav className="py-4 space-y-4 font-body">
            <Link
              to="/"
              onClick={() => setIsMenuOpen(false)}
              className="block text-foreground hover:text-primary transition-colors font-bold"
              style={{ fontFamily: "'Open Sans', Arial, sans-serif" }}
            >
              Home
            </Link>
            <button
              onClick={() => { setIsMenuOpen(false); navigate('/search'); }}
              className="block text-left w-full text-foreground hover:text-primary transition-colors font-bold"
              style={{ fontFamily: "'Open Sans', Arial, sans-serif" }}
            >
              Search
            </button>
            <a
              href="#"
              className="block text-foreground hover:text-primary transition-colors font-bold"
              style={{ fontFamily: "'Open Sans', Arial, sans-serif" }}
            >
              Blog
            </a>
            <div className="flex flex-col space-y-2 pt-4">
              <Button variant="outline" size="sm" className="font-bold" style={{ fontFamily: "'Open Sans', Arial, sans-serif" }}>
                <User className="h-4 w-4 mr-2" />
                <span className="font-bold" style={{ fontFamily: "'Open Sans', Arial, sans-serif" }}>Log In</span>
              </Button>
              <Button variant="hero" size="sm" className="font-bold" style={{ fontFamily: "'Open Sans', Arial, sans-serif" }}>
                <span className="font-bold" style={{ fontFamily: "'Open Sans', Arial, sans-serif" }}>Sign Up</span>
              </Button>
            </div>
          </nav>
        </div>
      </div>
    </header>
  );
};