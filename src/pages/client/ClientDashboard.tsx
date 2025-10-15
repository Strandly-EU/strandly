import React from 'react';
import { useClientAuth } from '@/contexts/ClientAuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Search, Heart, Calendar, User } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const ClientDashboard: React.FC = () => {
  const { user } = useClientAuth();
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-4xl font-display text-foreground">
            Welcome back, {user?.firstName}!
          </h1>
          <p className="text-muted-foreground mt-2">
            Discover amazing stylists and book your next appointment
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card className="bg-background border-strandly-brown/30 shadow-warm">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg font-display flex items-center">
                <Search className="h-5 w-5 mr-2 text-strandly-brown" />
                Find Stylists
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground text-sm mb-4">
                Discover talented stylists in your area
              </p>
              <Button 
                onClick={() => navigate('/discovery')}
                variant="hero"
                size="sm"
                className="w-full"
              >
                Browse Stylists
              </Button>
            </CardContent>
          </Card>

          <Card className="bg-background border-strandly-brown/30 shadow-warm">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg font-display flex items-center">
                <Heart className="h-5 w-5 mr-2 text-strandly-brown" />
                Favorites
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground text-sm mb-4">
                View your favorite stylists
              </p>
              <Button 
                onClick={() => navigate('/favorites')}
                variant="hero-outline"
                size="sm"
                className="w-full"
              >
                View Favorites
              </Button>
            </CardContent>
          </Card>

          <Card className="bg-background border-strandly-brown/30 shadow-warm">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg font-display flex items-center">
                <Calendar className="h-5 w-5 mr-2 text-strandly-brown" />
                Appointments
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground text-sm mb-4">
                Manage your bookings
              </p>
              <Button 
                onClick={() => navigate('/appointments')}
                variant="hero-outline"
                size="sm"
                className="w-full"
              >
                View Bookings
              </Button>
            </CardContent>
          </Card>

          <Card className="bg-background border-strandly-brown/30 shadow-warm">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg font-display flex items-center">
                <User className="h-5 w-5 mr-2 text-strandly-brown" />
                Profile
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground text-sm mb-4">
                Update your information
              </p>
              <Button 
                onClick={() => navigate('/profile')}
                variant="hero-outline"
                size="sm"
                className="w-full"
              >
                Edit Profile
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default ClientDashboard;
