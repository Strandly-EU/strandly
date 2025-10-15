import React from 'react';
import { useStylistAuth } from '@/contexts/StylistAuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Calendar, Users, Star, Settings, Plus } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const StylistDashboardSimple: React.FC = () => {
  const { user } = useStylistAuth();
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-4xl font-display text-foreground">
            Welcome back, {user?.firstName}!
          </h1>
          <p className="text-muted-foreground mt-2">
            Manage your business and connect with clients
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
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
                onClick={() => navigate('/stylist/appointments')}
                variant="hero"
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
                <Users className="h-5 w-5 mr-2 text-strandly-brown" />
                Clients
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground text-sm mb-4">
                View your client base
              </p>
              <Button 
                onClick={() => navigate('/stylist/clients')}
                variant="hero-outline"
                size="sm"
                className="w-full"
              >
                View Clients
              </Button>
            </CardContent>
          </Card>

          <Card className="bg-background border-strandly-brown/30 shadow-warm">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg font-display flex items-center">
                <Star className="h-5 w-5 mr-2 text-strandly-brown" />
                Reviews
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground text-sm mb-4">
                Check your ratings
              </p>
              <Button 
                onClick={() => navigate('/stylist/reviews')}
                variant="hero-outline"
                size="sm"
                className="w-full"
              >
                View Reviews
              </Button>
            </CardContent>
          </Card>

          <Card className="bg-background border-strandly-brown/30 shadow-warm">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg font-display flex items-center">
                <Settings className="h-5 w-5 mr-2 text-strandly-brown" />
                Profile
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground text-sm mb-4">
                Update your profile
              </p>
              <Button 
                onClick={() => navigate('/stylist/profile')}
                variant="hero-outline"
                size="sm"
                className="w-full"
              >
                Edit Profile
              </Button>
            </CardContent>
          </Card>
        </div>

        {!user?.stylist && (
          <Card className="bg-background border-strandly-brown/30 shadow-warm">
            <CardHeader>
              <CardTitle className="text-xl font-display flex items-center">
                <Plus className="h-6 w-6 mr-2 text-strandly-brown" />
                Complete Your Profile
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground mb-4">
                Set up your stylist profile to start attracting clients
              </p>
              <Button 
                onClick={() => navigate('/stylist/onboarding')}
                variant="hero"
                size="lg"
              >
                Complete Setup
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
};

export default StylistDashboardSimple;
