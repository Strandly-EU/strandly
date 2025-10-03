import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { ArrowLeft, Edit, Star, Heart, MapPin } from "lucide-react";
import { useAuth } from '@/contexts/FinalAuthContext';
import { Link } from 'react-router-dom';

const ClientSidebar = () => {
  const { user } = useAuth();

  return (
    <Card className="bg-[#d9b994] border-[#6B3F1D]/20 shadow-elegant rounded-2xl p-6 md:p-8">
      <div className="flex justify-end mb-4">
        <Button variant="ghost" size="icon" className="text-foreground/70 hover:text-foreground">
          <Edit className="h-5 w-5" />
        </Button>
      </div>
      <div className="flex flex-col items-center text-center">
        <Avatar className="w-28 h-28 md:w-32 md:h-32 border-4 border-white/50 shadow-lg mb-4">
          <AvatarImage src={user?.avatar} alt={user?.firstName} />
          <AvatarFallback className="text-4xl bg-[#e7cfb1] text-foreground">
            {user?.firstName?.charAt(0)}
          </AvatarFallback>
        </Avatar>
        <h1 className="font-display text-3xl md:text-4xl text-foreground mb-1">
          {user?.firstName} {user?.lastName}
        </h1>
        <p className="text-foreground/80 text-sm">{user?.email}</p>
        <p className="text-foreground/80 text-sm mt-2">{user?.phone}</p>
        <p className="text-foreground/80 text-sm mt-1">Gender: Female</p>
      </div>
    </Card>
  );
};

const StylistCard = ({ name, specialty, location, rating, price, image, topRated }: { name: string, specialty: string, location: string, rating: number, price: number, image: string, topRated?: boolean }) => (
  <Card className="bg-white/60 rounded-2xl overflow-hidden shadow-soft hover:shadow-elegant transition-shadow duration-300 group">
    <div className="relative">
      <img src={image} alt={name} className="w-full h-48 object-cover" />
      <div className="absolute top-3 right-3 bg-white/80 backdrop-blur-sm rounded-full p-2 cursor-pointer">
        <Heart className="h-5 w-5 text-destructive/70 group-hover:text-destructive group-hover:fill-destructive transition-colors" />
      </div>
      {topRated && (
        <div className="absolute top-3 left-3 bg-primary text-primary-foreground text-xs font-semibold px-3 py-1 rounded-full">
          Top Rated
        </div>
      )}
    </div>
    <CardContent className="p-4">
      <div className="flex justify-between items-start">
        <div>
          <h3 className="font-display text-xl text-foreground">{name}</h3>
          <p className="text-sm text-foreground/80">{specialty}</p>
        </div>
        <div className="flex items-center gap-1 text-sm text-foreground">
          <Star className="h-4 w-4 text-yellow-500 fill-yellow-500" />
          <span>{rating.toFixed(1)}</span>
        </div>
      </div>
      <div className="flex items-center gap-2 text-sm text-foreground/80 mt-2">
        <MapPin className="h-4 w-4" />
        <span>{location}</span>
      </div>
      <div className="flex justify-between items-center mt-4">
        <p className="text-sm text-foreground/80">From <span className="font-bold text-foreground">€{price}</span></p>
        <Button variant="primary" size="sm" className="rounded-full">Book Now</Button>
      </div>
    </CardContent>
  </Card>
);

const FavoritesTab = () => (
  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
    <StylistCard name="AfroChic Styles" specialty="Cut & Color Expert" location="Musterstraße 12, 10115 Berlin" rating={5.0} price={85} image="/src/assets/braiding-service.jpg" topRated />
    <StylistCard name="Glow & Curl Studio" specialty="Braiding, Cornrows, Afro hair styling" location="Kaiserstraße 42, 60329 Frankfurt" rating={5.0} price={85} image="/src/assets/hair-dyeing.jpg" topRated />
  </div>
);

const AppointmentsTab = () => (
    <Card className="bg-white/60"><CardContent className="p-6">Appointments content goes here.</CardContent></Card>
);

const OrdersTab = () => (
    <Card className="bg-white/60"><CardContent className="p-6">Product Orders content goes here.</CardContent></Card>
);

const SettingsTab = () => (
    <Card className="bg-white/60"><CardContent className="p-6">Settings content goes here.</CardContent></Card>
);

export default function EditClientProfile() {
  return (
    <div className="bg-[#e7cfb1] min-h-screen text-[#1a0f0a] font-body">
      <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Link to="/">
            <Button variant="ghost" className="mb-4 text-sm hover:bg-black/5">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back
            </Button>
        </Link>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
          <aside className="lg:col-span-1">
            <ClientSidebar />
          </aside>
          <main className="lg:col-span-2">
            <Tabs defaultValue="favorites" className="w-full">
              <TabsList className="bg-transparent p-0 h-auto border-b border-[#6B3F1D]/20 mb-6 w-full justify-start">
                <TabsTrigger value="appointments" className="text-lg font-display pb-2 rounded-none data-[state=active]:shadow-none data-[state=active]:bg-transparent data-[state=active]:border-b-2 data-[state=active]:border-foreground mr-6">Appointments</TabsTrigger>
                <TabsTrigger value="favorites" className="text-lg font-display pb-2 rounded-none data-[state=active]:shadow-none data-[state=active]:bg-transparent data-[state=active]:border-b-2 data-[state=active]:border-foreground mr-6">Favorites</TabsTrigger>
                <TabsTrigger value="orders" className="text-lg font-display pb-2 rounded-none data-[state=active]:shadow-none data-[state=active]:bg-transparent data-[state=active]:border-b-2 data-[state=active]:border-foreground mr-6">Product Orders</TabsTrigger>
                <TabsTrigger value="settings" className="text-lg font-display pb-2 rounded-none data-[state=active]:shadow-none data-[state=active]:bg-transparent data-[state=active]:border-b-2 data-[state=active]:border-foreground">Settings</TabsTrigger>
              </TabsList>

              <TabsContent value="appointments">
                <AppointmentsTab />
              </TabsContent>
              <TabsContent value="favorites">
                <FavoritesTab />
              </TabsContent>
              <TabsContent value="orders">
                <OrdersTab />
              </TabsContent>
              <TabsContent value="settings">
                <SettingsTab />
              </TabsContent>
            </Tabs>
          </main>
        </div>
      </main>
    </div>
  );
}
