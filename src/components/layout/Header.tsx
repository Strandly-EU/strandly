import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Scissors, Menu, X, User } from "lucide-react";
import { SignedIn, SignedOut, UserButton, useUser } from "@clerk/clerk-react";

export const Header = () => {
  const navigate = useNavigate();
  const { user } = useUser();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  
  // Memoize userType to prevent unnecessary re-renders
  const userType = useMemo(() => {
    const detectedUserType = user?.publicMetadata?.userType as string | undefined;
    console.log('🔍 Header - User Type Detection:');
    console.log('  - User object:', user);
    console.log('  - Public metadata:', user?.publicMetadata);
    console.log('  - Detected userType:', detectedUserType);
    console.log('  - User ID:', user?.id);
    return detectedUserType;
  }, [user?.publicMetadata?.userType, user]);

  // Memoize profileLink to prevent unnecessary re-renders
  const profileLink = useMemo(() => {
    console.log('🔗 Header - Profile Link Generation:');
    console.log('  - userType:', userType);
    console.log('  - userType type:', typeof userType);
    console.log('  - userType === "stylist":', userType === "stylist");
    
    // If userType is explicitly "stylist", go to stylist profile
    if (userType === "stylist") {
      console.log('✅ Profile link generated: /edit-stylist-profile for stylist user');
      return "/edit-stylist-profile";
    }
    
    // For all other cases (client, undefined, null), go to client profile
    console.log('✅ Profile link generated: /edit-client-profile for userType:', userType);
    return "/edit-client-profile";
  }, [userType]);

  // Handle scissors button click with error handling
  const handleScissorsClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    console.log('✂️ Scissors button clicked!');
    console.log('User type:', userType);
    console.log('Profile link:', profileLink);
    console.log('User object:', user);
    console.log('User publicMetadata:', user?.publicMetadata);
    
    try {
      if (!profileLink) {
        console.error('❌ No profile link available');
        return;
      }
      
      console.log('🚀 Navigating to:', profileLink);
      console.log('🔍 Current user type from metadata:', user?.publicMetadata?.userType);
      
      // Add a small delay to ensure the navigation happens
      setTimeout(() => {
        navigate(profileLink);
      }, 100);
    } catch (error) {
      console.error('❌ Navigation failed:', error);
    }
  };

  return (
    <header className="sticky top-0 z-50 w-full bg-background/95 backdrop-blur border-b border-border">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between">
          <Link
            to="/"
            className="text-2xl font-bold text-primary"
            style={{ fontFamily: "'Prata', serif" }}
          >
            Strandly
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center space-x-8">
            <Link to="/" className="hover:text-primary font-bold">Home</Link>
            <button onClick={() => navigate("/search")} className="hover:text-primary font-bold">
              Search
            </button>
            <Link to="/blog" className="hover:text-primary font-bold">Blog</Link>
          </nav>

          {/* Desktop Auth Section */}
          <div className="hidden md:flex items-center space-x-4">
            <SignedIn>
              {userType && (
                <div className="flex items-center gap-2 px-3 py-2 rounded-full bg-[#e7cfb1] border border-[#6B3F1D]/30 shadow-sm">
                  {userType === 'stylist' ? (
                    <Scissors className="h-4 w-4 text-[#6B3F1D]" />
                  ) : (
                    <User className="h-4 w-4 text-[#6B3F1D]" />
                  )}
                  <span className="text-sm font-medium text-[#6B3F1D] capitalize">
                    {userType}
                  </span>
                </div>
              )}
              
              <Button 
                variant="ghost" 
                size="icon" 
                onClick={handleScissorsClick}
                className="hover:bg-[#6B3F1D]/10 hover:text-[#6B3F1D] transition-colors cursor-pointer relative z-10"
                title={`Edit ${userType || 'user'} profile`}
                data-testid="scissors-profile-button"
                style={{ 
                  minWidth: '48px', 
                  minHeight: '48px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                <Scissors className="h-5 w-5 pointer-events-none" />
              </Button>
              <UserButton afterSignOutUrl="/" userProfileUrl={profileLink} userProfileMode="navigation" />
            </SignedIn>
            <SignedOut>
              <Button asChild>
                <Link to="/login">Sign in</Link>
              </Button>
            </SignedOut>
          </div>

          {/* Mobile Menu Button */}
          <Button
            variant="ghost"
            size="icon"
            className="md:hidden"
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            aria-label="Toggle mobile menu"
          >
            {isMobileMenuOpen ? (
              <X className="h-6 w-6" />
            ) : (
              <Menu className="h-6 w-6" />
            )}
          </Button>
        </div>

        {/* Mobile Menu */}
        {isMobileMenuOpen && (
          <div className="md:hidden border-t border-border bg-background/95 backdrop-blur">
            <div className="px-4 py-4 space-y-4">
              {/* Mobile Navigation Links */}
              <nav className="space-y-3">
                <Link 
                  to="/" 
                  className="block py-2 text-lg font-medium hover:text-primary transition-colors"
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  Home
                </Link>
                <button 
                  onClick={() => {
                    navigate("/search");
                    setIsMobileMenuOpen(false);
                  }} 
                  className="block w-full text-left py-2 text-lg font-medium hover:text-primary transition-colors"
                >
                  Search
                </button>
                <Link 
                  to="/blog" 
                  className="block py-2 text-lg font-medium hover:text-primary transition-colors"
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  Blog
                </Link>
              </nav>

              {/* Mobile Auth Section */}
              <div className="pt-4 border-t border-border">
                <SignedIn>
                  {userType && (
                    <div className="mb-4">
                      <div className="flex items-center gap-2 px-3 py-2 rounded-full bg-[#e7cfb1] border border-[#6B3F1D]/30 shadow-sm">
                        {userType === 'stylist' ? (
                          <Scissors className="h-4 w-4 text-[#6B3F1D]" />
                        ) : (
                          <User className="h-4 w-4 text-[#6B3F1D]" />
                        )}
                        <span className="text-sm font-medium text-[#6B3F1D] capitalize">
                          {userType}
                        </span>
                      </div>
                    </div>
                  )}
                  
                  <div className="flex items-center justify-between">
                    <Button 
                      variant="ghost" 
                      size="sm"
                      onClick={handleScissorsClick}
                      className="flex items-center space-x-2 hover:bg-[#6B3F1D]/10 hover:text-[#6B3F1D] transition-colors flex-1 justify-start"
                    >
                      <Scissors className="h-4 w-4" />
                      <span>Edit Profile</span>
                    </Button>
                    <div className="ml-3">
                      <UserButton 
                        afterSignOutUrl="/" 
                        userProfileUrl={profileLink} 
                        userProfileMode="navigation"
                        appearance={{
                          elements: {
                            avatarBox: "w-10 h-10",
                            userButtonPopoverCard: "bg-background border border-border shadow-elegant",
                            userButtonPopoverActionButton: "hover:bg-[#6B3F1D]/10 text-foreground",
                            userButtonPopoverActionButtonText: "text-foreground",
                            userButtonPopoverActionButtonIcon: "text-foreground"
                          }
                        }}
                      />
                    </div>
                  </div>
                </SignedIn>
                <SignedOut>
                  <Button asChild className="w-full">
                    <Link to="/login">Sign in</Link>
                  </Button>
                </SignedOut>
              </div>
            </div>
          </div>
        )}
      </div>
    </header>
  );
};