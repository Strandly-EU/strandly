import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Calendar, Heart, User, Settings, Search } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useClientBookings } from '@/hooks/useClientBookings';
import { AddToCalendarButton } from '@/components/shared/AddToCalendarButton';
import { Clock } from 'lucide-react';

const ClientDashboard: React.FC = () => {
  const { bookings, loading } = useClientBookings();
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
              {loading ? (
                <div className="text-center py-8">
                  <div className="w-8 h-8 border-4 border-strandly-brown border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                  <p className="text-muted-foreground">Loading appointments...</p>
                </div>
              ) : bookings.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Calendar className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No appointments yet</p>
                  <p className="text-sm">Book your first appointment to get started!</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {bookings.map((booking) => (
                    <div key={booking.id} className="flex flex-col sm:flex-row sm:items-center justify-between p-4 bg-strandly-brown/5 rounded-lg border border-strandly-brown/10">
                      <div className="mb-4 sm:mb-0">
                        <h4 className="font-display font-bold text-foreground">{booking.stylist_name}</h4>
                        <p className="text-sm text-muted-foreground">
                          {booking.services.map(s => s.name).join(', ')}
                        </p>
                        <div className="flex items-center gap-4 mt-2 text-sm text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <Calendar className="h-3 w-3" />
                            {new Date(booking.appointment_date).toLocaleDateString()}
                          </span>
                          <span className="flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {booking.appointment_time}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <AddToCalendarButton
                          event={{
                            title: `Appointment with ${booking.stylist_name}`,
                            description: `Service: ${booking.services.map(s => s.name).join(', ')}\nNotes: ${booking.notes || 'None'}`,
                            startTime: `${booking.appointment_date} ${booking.appointment_time}`,
                            endTime: booking.end_time ? `${booking.appointment_date} ${booking.end_time}` : `${booking.appointment_date} ${booking.appointment_time}`, // Fallback if end_time missing
                            location: 'Strandly Appointment'
                          }}
                        />
                        <Button variant="outline" size="sm" asChild>
                          <Link to={`/booking/${booking.id}`}>Details</Link>
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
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


