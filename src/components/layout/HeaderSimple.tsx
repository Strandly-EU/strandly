import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Scissors, Menu, X, User, Search, Heart } from "lucide-react";
import { UserButton } from "@clerk/clerk-react";

export const HeaderSimple = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  
  const isClientRoute = location.pathname.startsWith('/client') || 
                       location.pathname.startsWith('/discovery') || 
                       location.pathname.startsWith('/favorites');
  
  const isStylistRoute = location.pathname.startsWith('/stylist');

  const handleScissorsClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    if (isStylistRoute) {
      navigate('/stylist/dashboard');
    } else {
      navigate('/client/dashboard');
    }
  };

  const navigationItems = [
    { name: 'Home', href: '/' },
    { name: 'Search', href: '/search' },
    { name: 'Blog', href: '/blog' },
  ];

  const clientNavigationItems = [
    { name: 'Discovery', href: '/discovery' },
    { name: 'Favorites', href: '/favorites' },
    { name: 'Dashboard', href: '/client/dashboard' },
  ];

  const stylistNavigationItems = [
    { name: 'Dashboard', href: '/stylist/dashboard' },
  ];

  const getNavigationItems = () => {
    if (isStylistRoute) {
      return [...navigationItems, ...stylistNavigationItems];
    } else if (isClientRoute) {
      return [...navigationItems, ...clientNavigationItems];
    }
    return navigationItems;
  };

  return (
    <header className="bg-background border-b border-[#6B3F1D]/30 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <div className="flex items-center">
            <Link to="/" className="flex items-center space-x-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={handleScissorsClick}
                className="p-0 h-auto hover:bg-transparent"
              >
                <Scissors className="h-8 w-8 text-[#6B3F1D]" />
              </Button>
              <span className="text-2xl font-display text-foreground">Strandly</span>
            </Link>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex space-x-8">
            {getNavigationItems().map((item) => (
              <Link
                key={item.name}
                to={item.href}
                className="text-foreground hover:text-[#6B3F1D] transition-colors duration-200"
              >
                {item.name}
              </Link>
            ))}
          </nav>

          {/* Auth Section */}
          <div className="flex items-center space-x-4">
            {/* Sign In Buttons */}
            <div className="hidden md:flex space-x-2">
              <Button
                variant="hero-outline"
                size="sm"
                onClick={() => navigate('/client/sign-in')}
                className="text-sm"
              >
                Client Sign In
              </Button>
              <Button
                variant="hero"
                size="sm"
                onClick={() => navigate('/stylist/sign-in')}
                className="text-sm"
              >
                Stylist Sign In
              </Button>
            </div>

            {/* User Button (when authenticated) */}
            <UserButton
              afterSignOutUrl="/"
              appearance={{
                elements: {
                  avatarBox: "w-8 h-8",
                }
              }}
            />

            {/* Mobile menu button */}
            <Button
              variant="ghost"
              size="sm"
              className="md:hidden"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            >
              {isMobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </Button>
          </div>
        </div>

        {/* Mobile Navigation */}
        {isMobileMenuOpen && (
          <div className="md:hidden">
            <div className="px-2 pt-2 pb-3 space-y-1 sm:px-3 bg-background border-t border-[#6B3F1D]/30">
              {getNavigationItems().map((item) => (
                <Link
                  key={item.name}
                  to={item.href}
                  className="block px-3 py-2 text-foreground hover:text-[#6B3F1D] transition-colors duration-200"
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  {item.name}
                </Link>
              ))}
              
              <div className="pt-4 space-y-2">
                <Button
                  variant="hero-outline"
                  size="sm"
                  onClick={() => {
                    navigate('/client/sign-in');
                    setIsMobileMenuOpen(false);
                  }}
                  className="w-full"
                >
                  Client Sign In
                </Button>
                <Button
                  variant="hero"
                  size="sm"
                  onClick={() => {
                    navigate('/stylist/sign-in');
                    setIsMobileMenuOpen(false);
                  }}
                  className="w-full"
                >
                  Stylist Sign In
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </header>
  );
};
