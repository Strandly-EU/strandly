import React, { useState, useContext } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Menu, X, LayoutDashboard, Calendar } from "lucide-react";
import { useBookings } from '@/hooks/useBookings';
import { UserButton, useAuth, useUser } from "@clerk/clerk-react";
import { UnifiedAuthContext } from "@/contexts/UnifiedAuthContext";
import { useUserTypeDetection } from "@/hooks/useUserTypeDetection";
import logoImage from "@/assets/strandly-logo.png";

export const HeaderSimple = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const { isSignedIn } = useAuth();
  const { user: clerkUser } = useUser();
  const { detectUserType } = useUserTypeDetection();
  const [userType, setUserType] = useState<'stylist' | 'client' | null>(null);
  const { bookings, fetchBookings } = useBookings();
  
  // Fetch bookings when user is client
  React.useEffect(() => {
    if (userType === 'client') {
      fetchBookings();
    }
  }, [userType, fetchBookings]);

  const upcomingCount = React.useMemo(() => {
    if (!bookings) return 0;
    return bookings.filter(b => 
      new Date(b.appointment_date) > new Date() && 
      (b.status === 'confirmed' || b.status === 'pending')
    ).length;
  }, [bookings]);
  
  // Safely get unified auth context (may be undefined if provider not available)
  const unifiedAuthContext = useContext(UnifiedAuthContext);
  const unifiedUser = unifiedAuthContext?.user || null;

  // Detect user type when component mounts or user changes
  React.useEffect(() => {
    if (isSignedIn && clerkUser) {
      const checkUserType = async () => {
        const detectedType = await detectUserType();
        setUserType(detectedType);
      };
      checkUserType();
    } else {
      setUserType(null);
    }
  }, [isSignedIn, clerkUser, detectUserType]);
  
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
      navigate('/');
    }
  };

  const navigationItems = [
    { name: 'Home', href: '/' },
    { name: 'Search', href: '/search' },
    { name: 'Blog', href: '/blog' },
  ];

  const clientNavigationItems = [
    { name: 'Favorites', href: '/favorites' },
  ];

  const stylistNavigationItems: Array<{ name: string; href: string }> = [
    // Dashboard is now a special button next to avatar
  ];

  const getNavigationItems = () => {
    const baseItems = [...navigationItems];
    
    if (isSignedIn) {
      // If we have unified user data, use it
      if (unifiedUser) {
        if (unifiedUser.userType === 'stylist') {
          return [...baseItems, ...stylistNavigationItems];
        } else if (unifiedUser.userType === 'client') {
          return [...baseItems, ...clientNavigationItems];
        }
      }
      
      // Fallback to route-based navigation for authenticated users without unified data
      if (isStylistRoute) {
        return [...baseItems, ...stylistNavigationItems];
      } else if (isClientRoute) {
        return [...baseItems, ...clientNavigationItems];
      }
    }
    
    // For unauthenticated users, show basic navigation
    return baseItems;
  };

  return (
    <header className="bg-background border-b border-strandly-brown/30 sticky top-0 z-50">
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
                <img src={logoImage} alt="Strandly Logo" className="h-8 w-8 object-contain" />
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
                className="text-foreground hover:text-cocoa-brown transition-colors duration-200"
              >
                {item.name}
              </Link>
            ))}
          </nav>

          {/* Auth Section */}
          <div className="flex items-center space-x-4">
            {isSignedIn ? (
              /* Authenticated User Section */
              <div className="flex items-center space-x-3">
                {/* Stylist Dashboard Button */}
                {userType === 'stylist' && (
                  <Button
                    onClick={() => navigate('/stylist/dashboard')}
                    className="bg-warm-beige hover:bg-warm-beige/90 text-cocoa-brown border-2 border-cocoa-brown rounded-full px-4 py-2 font-medium transition-all duration-200 hover:shadow-md"
                    size="sm"
                  >
                    <LayoutDashboard className="w-4 h-4 mr-2" />
                    Dashboard
                  </Button>
                )}

                {/* Client Appointments Button */}
                {userType === 'client' && (
                  <Button
                    onClick={() => navigate('/appointments')}
                    variant="ghost"
                    className="relative text-cocoa-brown hover:bg-warm-beige/50 rounded-full w-10 h-10 p-0"
                    title="My Appointments"
                  >
                    <Calendar className="w-5 h-5" />
                    {upcomingCount > 0 && (
                      <span className="absolute -top-1 -right-1 bg-strandly-brown text-white text-[10px] font-bold rounded-full min-w-[18px] h-[18px] flex items-center justify-center px-1 border-2 border-warm-beige">
                        {upcomingCount}
                      </span>
                    )}
                  </Button>
                )}

                {/* User Info */}
                {unifiedUser && (
                  <div className="hidden md:flex items-center space-x-2 text-sm">
                    <span className="text-muted-foreground">
                      Welcome, {unifiedUser.firstName || clerkUser?.firstName || 'User'}
                    </span>
                    <span className="px-2 py-1 bg-primary/10 text-primary rounded-full text-xs font-medium">
                      {unifiedUser.userType === 'stylist' ? 'Stylist' : 'Client'}
                    </span>
                  </div>
                )}

                {/* User Button */}
                <UserButton
                  afterSignOutUrl="/"
                  appearance={{
                    elements: {
                      avatarBox: "w-8 h-8",
                    }
                  }}
                />
              </div>
            ) : (
              /* Unauthenticated User Section */
              <div className="hidden md:flex space-x-2">
                <Button
                  variant="hero-outline"
                  size="sm"
                  onClick={() => navigate('/welcome')}
                  className="text-sm"
                >
                  Client Sign In
                </Button>
                <Button
                  variant="hero"
                  size="sm"
                  onClick={() => navigate('/welcome')}
                  className="text-sm"
                >
                  Stylist Sign In
                </Button>
              </div>
            )}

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
            <div className="px-2 pt-2 pb-3 space-y-1 sm:px-3 bg-background border-t border-strandly-brown/30">
              {getNavigationItems().map((item) => (
                <Link
                  key={item.name}
                  to={item.href}
                  className="block px-3 py-2 text-foreground hover:text-cocoa-brown transition-colors duration-200"
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  {item.name}
                </Link>
              ))}
              
              {/* Mobile Auth Section */}
              <div className="pt-4 space-y-2">
                {isSignedIn ? (
                  <div className="space-y-2">
                    {unifiedUser && (
                      <div className="px-3 py-2 text-sm text-muted-foreground">
                        Welcome, {unifiedUser.firstName || clerkUser?.firstName || 'User'}
                      </div>
                    )}
                    <div className="px-3 py-2">
                      <UserButton
                        afterSignOutUrl="/"
                        appearance={{
                          elements: {
                            avatarBox: "w-8 h-8",
                          }
                        }}
                      />
                    </div>
                  </div>
                ) : (
                  <>
                    <Button
                      variant="hero-outline"
                      size="sm"
                      onClick={() => {
                        navigate('/welcome');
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
                        navigate('/welcome');
                        setIsMobileMenuOpen(false);
                      }}
                      className="w-full"
                    >
                      Stylist Sign In
                    </Button>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </header>
  );
};
