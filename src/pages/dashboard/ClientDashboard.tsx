import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Calendar, Heart, User, Settings, Search } from 'lucide-react';
import { Link } from 'react-router-dom';

const ClientDashboard: React.FC = () => {
  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-display font-bold text-foreground mb-2">
            Welcome to Your Dashboard
          </h1>
          <p className="text-lg text-muted-foreground">
            Manage your appointments, favorites, and profile
          </p>
        </div>

        {/* Quick Actions Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card className="bg-background border-strandly-brown/30 shadow-warm">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-foreground">
                <Search className="h-5 w-5 text-strandly-brown" />
                Find Stylists
              </CardTitle>
              <CardDescription>
                Discover amazing stylists near you
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Link to="/search">
                <Button variant="hero" size="lg" className="w-full">
                  Browse Stylists
                </Button>
              </Link>
            </CardContent>
          </Card>

          <Card className="bg-background border-strandly-brown/30 shadow-warm">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-foreground">
                <Calendar className="h-5 w-5 text-strandly-brown" />
                My Appointments
              </CardTitle>
              <CardDescription>
                View and manage your bookings
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button variant="hero-outline" size="lg" className="w-full">
                View Bookings
              </Button>
            </CardContent>
          </Card>

          <Card className="bg-background border-strandly-brown/30 shadow-warm">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-foreground">
                <Heart className="h-5 w-5 text-strandly-brown" />
                Favorites
              </CardTitle>
              <CardDescription>
                Your saved stylists and styles
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Link to="/favorites">
                <Button variant="hero-outline" size="lg" className="w-full">
                  View Favorites
                </Button>
              </Link>
            </CardContent>
          </Card>

          <Card className="bg-background border-strandly-brown/30 shadow-warm">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-foreground">
                <User className="h-5 w-5 text-strandly-brown" />
                Profile
              </CardTitle>
              <CardDescription>
                Manage your account settings
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Link to="/edit-client-profile">
                <Button variant="hero-outline" size="lg" className="w-full">
                  Edit Profile
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>

        {/* Recent Activity */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="bg-background border-strandly-brown/30 shadow-warm">
            <CardHeader>
              <CardTitle className="text-foreground">Recent Appointments</CardTitle>
              <CardDescription>
                Your latest bookings and upcoming appointments
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="text-center py-8 text-muted-foreground">
                  <Calendar className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No appointments yet</p>
                  <p className="text-sm">Book your first appointment to get started!</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-background border-strandly-brown/30 shadow-warm">
            <CardHeader>
              <CardTitle className="text-foreground">Quick Settings</CardTitle>
              <CardDescription>
                Manage your account preferences
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <Link to="/settings">
                  <Button variant="secondary" className="w-full justify-start">
                    <Settings className="h-4 w-4 mr-2" />
                    Account Settings
                  </Button>
                </Link>
                <Link to="/edit-client-profile">
                  <Button variant="secondary" className="w-full justify-start">
                    <User className="h-4 w-4 mr-2" />
                    Edit Profile
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default ClientDashboard;


