import { useState } from "react";
import { useAuth } from "@/contexts/FinalAuthContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useQuery } from "@tanstack/react-query";
import { directus } from "@/lib/directus-client";
import { readItems } from "@directus/sdk";
import { 
  Calendar, 
  Clock, 
  MapPin, 
  User, 
  Phone, 
  Mail, 
  Scissors, 
  Star,
  Filter,
  Search,
  MoreVertical,
  CheckCircle,
  XCircle,
  AlertCircle
} from "lucide-react";
import { 
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface Booking {
  id: string;
  clientName: string;
  clientEmail: string;
  clientPhone: string;
  service: string;
  date: string;
  time: string;
  duration: number;
  location: string;
  status: 'confirmed' | 'pending' | 'cancelled' | 'completed';
  price: number;
  notes?: string;
  rating?: number;
  review?: string;
  customer_id?: any;
  stylist_id?: any;
  appointment_date?: string;
}

const mockBookings: Booking[] = [
  {
    id: "1",
    clientName: "Sarah Adebayo",
    clientEmail: "sarah@example.com",
    clientPhone: "+49 123 456 789",
    service: "Box Braids",
    date: "2024-01-15",
    time: "10:00",
    duration: 180,
    location: "Berlin, Germany",
    status: "confirmed",
    price: 120,
    notes: "Medium length, natural hair"
  },
  {
    id: "2",
    clientName: "Amara Okoye",
    clientEmail: "amara@example.com",
    clientPhone: "+49 987 654 321",
    service: "Wig Installation",
    date: "2024-01-18",
    time: "14:00",
    duration: 120,
    location: "Munich, Germany",
    status: "pending",
    price: 150,
    notes: "First time client"
  },
  {
    id: "3",
    clientName: "Zara Johnson",
    clientEmail: "zara@example.com",
    clientPhone: "+49 555 123 456",
    service: "Cornrows",
    date: "2024-01-12",
    time: "09:00",
    duration: 90,
    location: "Hamburg, Germany",
    status: "completed",
    price: 80,
    notes: "Regular client",
    rating: 5,
    review: "Amazing work! Will definitely book again."
  }
];

const getStatusColor = (status: string) => {
  switch (status) {
    case 'confirmed':
      return 'bg-green-100 text-green-800 border-green-200';
    case 'pending':
      return 'bg-yellow-100 text-yellow-800 border-yellow-200';
    case 'cancelled':
      return 'bg-red-100 text-red-800 border-red-200';
    case 'completed':
      return 'bg-blue-100 text-blue-800 border-blue-200';
    default:
      return 'bg-gray-100 text-gray-800 border-gray-200';
  }
};

const getStatusIcon = (status: string) => {
  switch (status) {
    case 'confirmed':
      return <CheckCircle className="h-4 w-4" />;
    case 'pending':
      return <AlertCircle className="h-4 w-4" />;
    case 'cancelled':
      return <XCircle className="h-4 w-4" />;
    case 'completed':
      return <CheckCircle className="h-4 w-4" />;
    default:
      return <AlertCircle className="h-4 w-4" />;
  }
};

export default function Bookings() {
  const { user } = useAuth();
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  // Fetch user's appointments/bookings from Directus
  const { data: bookingsData, isLoading: bookingsLoading, error: bookingsError } = useQuery({
    queryKey: ['user-bookings', user?.directusId],
    queryFn: async () => {
      if (!user?.directusId) return [];
      
      const appointments = await directus.request(readItems('appointments', {
        filter: { 
          _or: [
            { customer_id: { _eq: parseInt(user.directusId) } },
            { stylist_id: { _eq: parseInt(user.directusId) } }
          ]
        },
        fields: ['*', 'customer_id.*', 'stylist_id.*'],
        sort: ['-appointment_date']
      }));
      
      return appointments || [];
    },
    enabled: !!user?.directusId
  });

  // Transform Directus data to Booking interface
  const transformedBookings: Booking[] = bookingsData?.map((appointment: any) => {
    const appointmentDate = new Date(appointment.appointment_date);
    const isStylist = user?.userType === 'stylist';
    
    return {
      id: appointment.id.toString(),
      clientName: isStylist 
        ? appointment.customer_id?.first_name + ' ' + appointment.customer_id?.last_name
        : appointment.stylist_id?.first_name + ' ' + appointment.stylist_id?.last_name,
      clientEmail: isStylist 
        ? appointment.customer_id?.email 
        : appointment.stylist_id?.email,
      clientPhone: isStylist 
        ? appointment.customer_id?.phone 
        : appointment.stylist_id?.phone,
      service: appointment.notes || 'Hair Styling Service',
      date: appointmentDate.toISOString().split('T')[0],
      time: appointmentDate.toTimeString().split(' ')[0].substring(0, 5),
      duration: 120, // Default duration
      location: appointment.location || 'Location TBD',
      status: appointment.status === 'pending' ? 'pending' : 
              appointment.status === 'confirmed' ? 'confirmed' :
              appointment.status === 'cancelled' ? 'cancelled' : 'completed',
      price: appointment.price || 0,
      notes: appointment.notes,
      customer_id: appointment.customer_id,
      stylist_id: appointment.stylist_id,
      appointment_date: appointment.appointment_date
    };
  }) || [];

  const filteredBookings = transformedBookings.filter(booking => {
    const matchesSearch = booking.clientName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         booking.service.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === "all" || booking.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const isStylist = user?.userType === 'stylist';

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 sm:px-6 md:px-8 lg:px-12 xl:px-16 py-8 sm:py-12 md:py-16 lg:py-20">
        {/* Header */}
        <div className="mb-8 sm:mb-12">
          <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-display font-bold text-foreground mb-4">
            {isStylist ? 'My Bookings' : 'My Appointments'}
          </h1>
          <p className="text-base md:text-lg lg:text-xl font-body text-foreground/80">
            {isStylist 
              ? 'Manage your client appointments and bookings' 
              : 'Track your upcoming and past appointments'
            }
          </p>
        </div>

        {/* Search and Filter */}
        <div className="mb-6 sm:mb-8">
          <div className="flex flex-col sm:flex-row gap-4 sm:gap-6">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-foreground/60" />
                <input
                  type="text"
                  placeholder="Search bookings..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 border border-[#6B3F1D]/30 rounded-lg bg-[#e7cfb1] text-foreground placeholder-foreground/60 focus:border-[#6B3F1D] focus:ring-[#6B3F1D] focus:ring-2 focus:ring-opacity-20 transition-all duration-200"
                />
              </div>
            </div>
            <div className="flex gap-2">
              <Button
                variant={statusFilter === "all" ? "default" : "outline"}
                onClick={() => setStatusFilter("all")}
                className="font-body"
              >
                All
              </Button>
              <Button
                variant={statusFilter === "confirmed" ? "default" : "outline"}
                onClick={() => setStatusFilter("confirmed")}
                className="font-body"
              >
                Confirmed
              </Button>
              <Button
                variant={statusFilter === "pending" ? "default" : "outline"}
                onClick={() => setStatusFilter("pending")}
                className="font-body"
              >
                Pending
              </Button>
            </div>
          </div>
        </div>

        {/* Loading State */}
        {bookingsLoading && (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#6B3F1D]"></div>
            <span className="ml-3 text-foreground font-body">Loading bookings...</span>
          </div>
        )}

        {/* Error State */}
        {bookingsError && (
          <Card className="p-8 text-center border-red-200 bg-red-50">
            <CardContent>
              <XCircle className="h-12 w-12 text-red-400 mx-auto mb-4" />
              <h3 className="text-lg font-display font-semibold text-red-800 mb-2">
                Failed to load bookings
              </h3>
              <p className="text-red-600 font-body">
                {bookingsError instanceof Error ? bookingsError.message : 'An error occurred while loading your bookings'}
              </p>
            </CardContent>
          </Card>
        )}

        {/* Bookings List */}
        {!bookingsLoading && !bookingsError && (
          <div className="space-y-4 sm:space-y-6">
            {filteredBookings.length === 0 ? (
            <Card className="p-8 text-center">
              <CardContent>
                <Calendar className="h-12 w-12 text-foreground/40 mx-auto mb-4" />
                <h3 className="text-lg font-display font-semibold text-foreground mb-2">
                  No bookings found
                </h3>
                <p className="text-foreground/60 font-body">
                  {searchTerm || statusFilter !== "all" 
                    ? "Try adjusting your search or filter criteria"
                    : "You don't have any bookings yet"
                  }
                </p>
              </CardContent>
            </Card>
          ) : (
            filteredBookings.map((booking) => (
              <Card key={booking.id} className="border-[#6B3F1D]/30 shadow-soft">
                <CardHeader className="pb-4">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <CardTitle className="text-xl font-display font-semibold text-foreground">
                          {isStylist ? booking.clientName : booking.service}
                        </CardTitle>
                        <Badge className={`${getStatusColor(booking.status)} border`}>
                          <div className="flex items-center gap-1">
                            {getStatusIcon(booking.status)}
                            <span className="capitalize">{booking.status}</span>
                          </div>
                        </Badge>
                      </div>
                      <CardDescription className="text-foreground/70 font-body">
                        {isStylist ? booking.service : `with ${booking.clientName}`}
                      </CardDescription>
                    </div>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="sm">
                          <MoreVertical className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem className="font-body">
                          View Details
                        </DropdownMenuItem>
                        <DropdownMenuItem className="font-body">
                          Edit Booking
                        </DropdownMenuItem>
                        <DropdownMenuItem className="font-body text-red-600">
                          Cancel Booking
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
                    <div className="flex items-center gap-2">
                      <Calendar className="h-4 w-4 text-foreground/60" />
                      <div>
                        <p className="text-sm font-medium text-foreground font-body">
                          {new Date(booking.date).toLocaleDateString()}
                        </p>
                        <p className="text-xs text-foreground/60 font-body">
                          {booking.time}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Clock className="h-4 w-4 text-foreground/60" />
                      <div>
                        <p className="text-sm font-medium text-foreground font-body">
                          {booking.duration} min
                        </p>
                        <p className="text-xs text-foreground/60 font-body">
                          Duration
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <MapPin className="h-4 w-4 text-foreground/60" />
                      <div>
                        <p className="text-sm font-medium text-foreground font-body">
                          {booking.location}
                        </p>
                        <p className="text-xs text-foreground/60 font-body">
                          Location
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="h-4 w-4 rounded-full bg-[#6B3F1D] flex items-center justify-center">
                        <span className="text-white text-xs font-bold">€</span>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-foreground font-body">
                          €{booking.price}
                        </p>
                        <p className="text-xs text-foreground/60 font-body">
                          Total
                        </p>
                      </div>
                    </div>
                  </div>

                  {booking.notes && (
                    <div className="mt-4 p-3 bg-background/50 rounded-lg border border-[#6B3F1D]/20">
                      <p className="text-sm text-foreground/80 font-body">
                        <strong>Notes:</strong> {booking.notes}
                      </p>
                    </div>
                  )}

                  {booking.review && (
                    <div className="mt-4 p-3 bg-background/50 rounded-lg border border-[#6B3F1D]/20">
                      <div className="flex items-center gap-2 mb-2">
                        <div className="flex items-center gap-1">
                          {[...Array(5)].map((_, i) => (
                            <Star 
                              key={i} 
                              className={`h-4 w-4 ${i < (booking.rating || 0) ? 'text-yellow-400 fill-current' : 'text-gray-300'}`} 
                            />
                          ))}
                        </div>
                        <span className="text-sm font-medium text-foreground font-body">
                          {booking.rating}/5
                        </span>
                      </div>
                      <p className="text-sm text-foreground/80 font-body italic">
                        "{booking.review}"
                      </p>
                    </div>
                  )}

                  <div className="flex flex-col sm:flex-row gap-2 mt-4">
                    <Button 
                      variant="outline" 
                      size="sm" 
                      className="font-body flex-1 sm:flex-none"
                    >
                      View Details
                    </Button>
                    {booking.status === 'pending' && (
                      <Button 
                        size="sm" 
                        className="font-body flex-1 sm:flex-none"
                      >
                        Confirm
                      </Button>
                    )}
                    {booking.status === 'confirmed' && (
                      <Button 
                        variant="outline" 
                        size="sm" 
                        className="font-body flex-1 sm:flex-none"
                      >
                        Reschedule
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))
          )}
          </div>
        )}
      </div>
    </div>
  );
}
