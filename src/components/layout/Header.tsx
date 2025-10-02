import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Menu, X, MapPin, User, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { SignedIn, SignedOut, UserButton } from "@clerk/clerk-react";
import { useAuth } from "@/contexts/FinalAuthContext";

export const Header = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const navigate = useNavigate();
  const { user } = useAuth();
  const profileLink = user?.userType === 'stylist' ? '/edit-stylist-profile' : '/edit-client-profile';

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
            <Link
              to="/blog"
              className="text-foreground hover:text-primary transition-colors font-bold"
              style={{ fontFamily: "'Open Sans', Arial, sans-serif" }}
            >
              Blog
            </Link>
          </nav>

          {/* Desktop Actions */}
          <div
            className="hidden md:flex items-center space-x-4"
            style={{ fontFamily: "'Open Sans', Arial, sans-serif" }}
          >
            <SignedIn>
              {user && user.userType && (
                <span className="inline-flex items-center rounded-full bg-[#6B3F1D]/10 px-3 py-1 text-sm font-medium text-[#6B3F1D] ring-1 ring-inset ring-[#6B3F1D]/20 capitalize">
                  {user.userType}
                </span>
              )}
              <Link to={profileLink} className="text-foreground hover:text-primary transition-colors">
                <User className="h-5 w-5" />
              </Link>
              <UserButton afterSignOutUrl="/" />
            </SignedIn>
            <SignedOut>
              <Button asChild>
                <Link to="/login">Sign in</Link>
              </Button>
            </SignedOut>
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
            <Link
              to="/blog"
              onClick={() => setIsMenuOpen(false)}
              className="block text-foreground hover:text-primary transition-colors font-bold"
              style={{ fontFamily: "'Open Sans', Arial, sans-serif" }}
            >
              Blog
            </Link>
            <div className="pt-4">
              <SignedIn>
                {user && user.userType && (
                  <span className="inline-flex items-center rounded-full bg-[#6B3F1D]/10 px-3 py-1 text-sm font-medium text-[#6B3F1D] ring-1 ring-inset ring-[#6B3F1D]/20 capitalize mb-2">
                    {user.userType}
                  </span>
                )}
                <Link to={profileLink} onClick={() => setIsMenuOpen(false)} className="block text-foreground hover:text-primary transition-colors mb-2">
                  <Button variant="ghost" className="w-full justify-start">
                    <User className="h-5 w-5 mr-2" />
                    Profile
                  </Button>
                </Link>
                <UserButton afterSignOutUrl="/" />
              </SignedIn>
              <SignedOut>
                <Button asChild>
                  <Link to="/login">Sign in</Link>
                </Button>
              </SignedOut>
            </div>
          </nav>
        </div>
      </div>
    </header>
  );
};