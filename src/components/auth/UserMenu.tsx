import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/FinalAuthContext";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { 
  User, 
  Settings, 
  LogOut, 
  Calendar, 
  Heart, 
  Scissors, 
  Users,
  ChevronDown,
  AlertTriangle
} from "lucide-react";

export const UserMenu = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const [showLogoutDialog, setShowLogoutDialog] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const handleLogoutClick = () => {
    console.log('🖱️ Logout button clicked!');
    setShowLogoutDialog(true);
    setIsOpen(false); // Close the dropdown menu
  };

  const handleLogoutConfirm = async () => {
    setIsLoggingOut(true);
    try {
      console.log('🚪 UserMenu: Starting logout...');
      await logout();
      console.log('✅ UserMenu: Logout successful');
      setShowLogoutDialog(false);
      navigate("/login"); // Redirect to login page
    } catch (error) {
      console.error('❌ UserMenu: Logout failed:', error);
      // Still redirect and close dialog even if logout fails
      setShowLogoutDialog(false);
      navigate("/login");
    } finally {
      setIsLoggingOut(false);
    }
  };

  const handleLogoutCancel = () => {
    setShowLogoutDialog(false);
  };

  const getInitials = (firstName: string, lastName: string) => {
    return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
  };

  const getUserTypeIcon = (userType: string) => {
    return userType === "stylist" ? Scissors : Users;
  };

  const getUserTypeColor = (userType: string) => {
    return userType === "stylist" ? "bg-cocoa-brown" : "bg-blue-600";
  };

  if (!user) {
    return (
      <div className="flex items-center gap-3">
        <Button 
          variant="ghost" 
          asChild
          className="font-body text-cocoa-brown/80 hover:text-cocoa-brown hover:bg-cocoa-brown/5 border border-transparent hover:border-cocoa-brown/20 transition-all duration-200"
        >
          <Link to="/login">
            Sign In
          </Link>
        </Button>
        <Button 
          asChild
          className="font-body bg-cocoa-brown hover:bg-cocoa-brown/90 text-white transition-all duration-200 shadow-sm hover:shadow-md"
        >
          <Link to="/signup">
            Sign Up
          </Link>
        </Button>
      </div>
    );
  }

  const UserTypeIcon = getUserTypeIcon(user.userType);

  return (
    <>
    <DropdownMenu open={isOpen} onOpenChange={setIsOpen}>
      <DropdownMenuTrigger asChild>
        <Button 
          variant="ghost" 
          className="relative h-12 w-auto px-3 py-2 hover:bg-cocoa-brown/5 transition-all duration-200 border border-transparent hover:border-cocoa-brown/20 rounded-lg"
        >
          <div className="flex items-center gap-3">
            <Avatar className="h-9 w-9 ring-2 ring-cocoa-brown/10">
              <AvatarImage src={user.avatar} alt={`${user.firstName} ${user.lastName}`} />
              <AvatarFallback className="text-sm font-semibold bg-cocoa-brown text-white">
                {getInitials(user.firstName, user.lastName)}
              </AvatarFallback>
            </Avatar>
            <div className="hidden sm:block text-left min-w-0 flex-1">
              <p className="text-sm font-semibold text-cocoa-brown font-body truncate">
                {user.firstName} {user.lastName}
              </p>
              <div className="flex items-center gap-1.5">
                <UserTypeIcon className="h-3.5 w-3.5 text-cocoa-brown/70" />
                <span className="text-xs font-medium text-cocoa-brown/70 font-body capitalize">
                  {user.userType}
                </span>
                {!user.isVerified && (
                  <Badge variant="outline" className="text-xs px-1.5 py-0.5 h-5 text-cocoa-brown/70 border-cocoa-brown/30">
                    Unverified
                  </Badge>
                )}
              </div>
            </div>
            <ChevronDown className="h-4 w-4 text-cocoa-brown/60 transition-transform duration-200" />
          </div>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-64" align="end" sideOffset={8}>
        <DropdownMenuLabel className="font-body p-4">
          <div className="flex items-center gap-3">
            <Avatar className="h-10 w-10 ring-2 ring-cocoa-brown/10">
              <AvatarImage src={user.avatar} alt={`${user.firstName} ${user.lastName}`} />
              <AvatarFallback className="text-sm font-semibold bg-cocoa-brown text-white">
                {getInitials(user.firstName, user.lastName)}
              </AvatarFallback>
            </Avatar>
            <div className="flex flex-col space-y-1 min-w-0 flex-1">
              <p className="text-sm font-semibold leading-none text-cocoa-brown truncate">
                {user.firstName} {user.lastName}
              </p>
              <p className="text-xs leading-none text-cocoa-brown/60 truncate">
                {user.email}
              </p>
              <div className="flex items-center gap-1.5">
                <UserTypeIcon className="h-3 w-3 text-cocoa-brown/60" />
                <span className="text-xs font-medium text-cocoa-brown/60 capitalize">
                  {user.userType}
                </span>
              </div>
            </div>
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator className="bg-cocoa-brown/10" />
        
        {/* Dashboard Link */}
        <DropdownMenuItem asChild className="hover:bg-cocoa-brown/5 focus:bg-cocoa-brown/5">
          <Link 
            to="/"
            className="font-body text-cocoa-brown/80 hover:text-cocoa-brown"
          >
            <User className="mr-3 h-4 w-4 text-cocoa-brown/60" />
            Dashboard
          </Link>
        </DropdownMenuItem>

        {/* User Type Specific Links */}
        {user.userType === "stylist" ? (
          <>
            <DropdownMenuItem asChild className="hover:bg-cocoa-brown/5 focus:bg-cocoa-brown/5">
              <Link to="/profile" className="font-body text-cocoa-brown/80 hover:text-cocoa-brown">
                <Scissors className="mr-3 h-4 w-4 text-cocoa-brown/60" />
                My Profile
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild className="hover:bg-cocoa-brown/5 focus:bg-cocoa-brown/5">
              <Link to="/bookings" className="font-body text-cocoa-brown/80 hover:text-cocoa-brown">
                <Calendar className="mr-3 h-4 w-4 text-cocoa-brown/60" />
                My Bookings
              </Link>
            </DropdownMenuItem>
          </>
        ) : (
          <>
            <DropdownMenuItem asChild className="hover:bg-cocoa-brown/5 focus:bg-cocoa-brown/5">
              <Link to="/client/favorites" className="font-body text-cocoa-brown/80 hover:text-cocoa-brown">
                <Heart className="mr-3 h-4 w-4 text-cocoa-brown/60" />
                Favorites
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild className="hover:bg-cocoa-brown/5 focus:bg-cocoa-brown/5">
              <Link to="/bookings" className="font-body text-cocoa-brown/80 hover:text-cocoa-brown">
                <Calendar className="mr-3 h-4 w-4 text-cocoa-brown/60" />
                My Bookings
              </Link>
            </DropdownMenuItem>
          </>
        )}

        <DropdownMenuSeparator className="bg-cocoa-brown/10" />
        
        {/* Settings */}
        <DropdownMenuItem asChild className="hover:bg-cocoa-brown/5 focus:bg-cocoa-brown/5">
          <Link to="/settings" className="font-body text-cocoa-brown/80 hover:text-cocoa-brown">
            <Settings className="mr-3 h-4 w-4 text-cocoa-brown/60" />
            Settings
          </Link>
        </DropdownMenuItem>

        <DropdownMenuSeparator className="bg-cocoa-brown/10" />
        
        {/* Logout */}
        <DropdownMenuItem 
          onClick={(e) => {
            e.preventDefault();
            handleLogoutClick();
          }} 
          className="font-body text-red-600 hover:text-red-700 hover:bg-red-50 focus:text-red-700 focus:bg-red-50"
        >
          <LogOut className="mr-3 h-4 w-4" />
          Log out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>

    {/* Logout Confirmation Dialog */}
    <Dialog open={showLogoutDialog} onOpenChange={setShowLogoutDialog}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-red-100">
              <AlertTriangle className="h-5 w-5 text-red-600" />
            </div>
            <div>
              <DialogTitle className="font-display text-lg font-semibold text-cocoa-brown">
                Confirm Logout
              </DialogTitle>
              <DialogDescription className="font-body text-cocoa-brown/70">
                Are you sure you want to sign out? You'll need to sign in again to access your account.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>
        <DialogFooter className="flex-col-reverse sm:flex-row sm:justify-end sm:space-x-2">
          <Button
            type="button"
            variant="outline"
            onClick={handleLogoutCancel}
            disabled={isLoggingOut}
            className="font-body"
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={handleLogoutConfirm}
            disabled={isLoggingOut}
            className="font-body bg-red-600 hover:bg-red-700"
          >
            {isLoggingOut ? (
              <>
                <div className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                Signing out...
              </>
            ) : (
              <>
                <LogOut className="mr-2 h-4 w-4" />
                Sign Out
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
    </>
  );
};





