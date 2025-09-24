import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useHybridAuth } from "@/contexts/HybridAuthContext";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
  ChevronDown
} from "lucide-react";

export const UserMenu = () => {
  const { user, signOut } = useHybridAuth();
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);



  const handleLogout = () => {
    signOut();
    navigate("/");
    setIsOpen(false);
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
      <div className="flex items-center gap-2">
        <Button variant="ghost" asChild>
          <Link to="/login" className="font-body">
            Sign In
          </Link>
        </Button>
        <Button asChild>
          <Link to="/signup" className="font-body">
            Sign Up
          </Link>
        </Button>
      </div>
    );
  }

  const UserTypeIcon = getUserTypeIcon(user.userType);

  return (
    <DropdownMenu open={isOpen} onOpenChange={setIsOpen}>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className="relative h-10 w-auto px-2 hover:bg-muted/50">
          <div className="flex items-center gap-2">
            <Avatar className="h-8 w-8">
              <AvatarImage src={user.avatar} alt={`${user.firstName} ${user.lastName}`} />
              <AvatarFallback className="text-xs font-body">
                {getInitials(user.firstName, user.lastName)}
              </AvatarFallback>
            </Avatar>
            <div className="hidden sm:block text-left">
              <p className="text-sm font-medium text-foreground font-body">
                {user.firstName} {user.lastName}
              </p>
              <div className="flex items-center gap-1">
                <UserTypeIcon className="h-3 w-3 text-muted-foreground" />
                <span className="text-xs text-muted-foreground font-body capitalize">
                  {user.userType}
                </span>
                {!user.isVerified && (
                  <Badge variant="outline" className="text-xs px-1 py-0 h-4">
                    Unverified
                  </Badge>
                )}
              </div>
            </div>
            <ChevronDown className="h-4 w-4 text-muted-foreground" />
          </div>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-56" align="end">
        <DropdownMenuLabel className="font-body">
          <div className="flex flex-col space-y-1">
            <p className="text-sm font-medium leading-none">
              {user.firstName} {user.lastName}
            </p>
            <p className="text-xs leading-none text-muted-foreground">
              {user.email}
            </p>
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        
        {/* Dashboard Link */}
        <DropdownMenuItem asChild>
          <Link 
            to={user.userType === "stylist" ? "/stylist/dashboard" : "/client/dashboard"}
            className="font-body"
          >
            <User className="mr-2 h-4 w-4" />
            Dashboard
          </Link>
        </DropdownMenuItem>

        {/* User Type Specific Links */}
        {user.userType === "stylist" ? (
          <>
            <DropdownMenuItem asChild>
              <Link to="/stylist/profile" className="font-body">
                <Scissors className="mr-2 h-4 w-4" />
                My Profile
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link to="/stylist/bookings" className="font-body">
                <Calendar className="mr-2 h-4 w-4" />
                My Bookings
              </Link>
            </DropdownMenuItem>
          </>
        ) : (
          <>
            <DropdownMenuItem asChild>
              <Link to="/client/favorites" className="font-body">
                <Heart className="mr-2 h-4 w-4" />
                Favorites
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link to="/client/bookings" className="font-body">
                <Calendar className="mr-2 h-4 w-4" />
                My Bookings
              </Link>
            </DropdownMenuItem>
          </>
        )}

        <DropdownMenuSeparator />
        
        {/* Settings */}
        <DropdownMenuItem asChild>
          <Link to="/settings" className="font-body">
            <Settings className="mr-2 h-4 w-4" />
            Settings
          </Link>
        </DropdownMenuItem>

        <DropdownMenuSeparator />
        
        {/* Logout */}
        <DropdownMenuItem onClick={handleLogout} className="font-body text-red-600 focus:text-red-600">
          <LogOut className="mr-2 h-4 w-4" />
          Log out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};




