import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Menu, X, Scissors } from "lucide-react";
import { cn } from "@/lib/utils";
import { SignedIn, SignedOut, UserButton, useUser } from "@clerk/clerk-react";

export const Header = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const navigate = useNavigate();
  const { user } = useUser();
  const userType = user?.publicMetadata?.userType as string | undefined;

  console.log('userType:', userType);

  const profileLink =
    userType === "stylist"
      ? "/edit-stylist-profile"
      : "/edit-client-profile";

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

          <nav className="hidden md:flex items-center space-x-8">
            <Link to="/" className="hover:text-primary font-bold">Home</Link>
            <button onClick={() => navigate("/search")} className="hover:text-primary font-bold">
              Search
            </button>
            <Link to="/blog" className="hover:text-primary font-bold">Blog</Link>
          </nav>

          <div className="hidden md:flex items-center space-x-4">
            <SignedIn>
              {userType && (
                <span className="inline-flex items-center rounded-full bg-[#6B3F1D]/10 px-3 py-1 text-sm font-medium text-[#6B3F1D] ring-1 ring-inset ring-[#6B3F1D]/20 capitalize">
                  {userType}
                </span>
              )}
              <Button variant="ghost" size="icon" onClick={() => navigate(profileLink)}>
                <Scissors className="h-5 w-5" />
              </Button>
              <UserButton afterSignOutUrl="/" userProfileUrl={profileLink} userProfileMode="navigation" />
            </SignedIn>
            <SignedOut>
              <Button asChild>
                <Link to="/login">Sign in</Link>
              </Button>
            </SignedOut>
          </div>
        </div>
      </div>
    </header>
  );
};