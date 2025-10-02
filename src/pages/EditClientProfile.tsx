
import { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import {
  ArrowLeft,
  Edit,
  Star,
  Heart,
} from "lucide-react";

// --- MOCK DATA ---
const clientData = {
  firstName: "Jane",
  lastName: "Doe",
  email: "janedoe25@gmail.com",
  phone: "+49 351 123 4567",
  gender: "Female",
  avatarUrl: "https://images.unsplash.com/photo-1508214751196-bcfd4ca60f91?q=80&w=2670&auto=format&fit=crop",
};

const favoriteStylists = [
    {
        name: "AfroChic Styles",
        expertise: "Cut & Color Expert",
        location: "Musterstraße 12, 10115 Berlin",
        rating: 5.0,
        price: 85,
        imageUrl: "https://images.unsplash.com/photo-1521590832167-7bcbfaa6381f?q=80&w=2670&auto=format&fit=crop"
    },
    {
        name: "Glow & Curl Studio",
        expertise: "Braiding, Cornrows, Afro hair styling",
        location: "Kaiserstraße 42, 60329 Frankfurt",
        rating: 5.0,
        price: 85,
        imageUrl: "https://images.unsplash.com/photo-1623366302587-b35b172d71a5?q=80&w=2670&auto=format&fit=crop"
    }
];

// --- SIDEBAR ---
const ClientSidebar = () => (
    <Card className="bg-[#d9b994] border-[#6B3F1D]/30 rounded-2xl p-6 relative shadow-lg h-full">
        <Button variant="ghost" size="icon" className="absolute top-4 right-4 h-8 w-8 hover:bg-black/10">
            <Edit className="h-4 w-4" />
        </Button>
        <div className="flex flex-col items-center text-center">
            <Avatar className="w-28 h-28 mb-4 border-4 border-white/50 shadow-md">
                <AvatarImage src={clientData.avatarUrl} alt={`${clientData.firstName} ${clientData.lastName}`} />
                <AvatarFallback className="text-3xl bg-[#c8a884]">{clientData.firstName.charAt(0)}</AvatarFallback>
            </Avatar>
            <h1 className="text-2xl font-display font-bold">{clientData.firstName} {clientData.lastName}</h1>
        </div>
        <Separator className="my-6 bg-[#6B3F1D]/20" />
        <div className="text-left w-full space-y-4 text-sm">
            <div><Label className="text-xs text-foreground/70">First Name</Label><p>{clientData.firstName}</p></div>
            <div><Label className="text-xs text-foreground/70">Last Name</Label><p>{clientData.lastName}</p></div>
            <div><Label className="text-xs text-foreground/70">Email</Label><p>{clientData.email}</p></div>
            <div><Label className="text-xs text-foreground/70">Phone Number</Label><p>{clientData.phone}</p></div>
            <div><Label className="text-xs text-foreground/70">Gender</Label><p>{clientData.gender}</p></div>
        </div>
    </Card>
);

// --- FAVORITES TAB ---
const FavoritesTab = () => (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {favoriteStylists.map(stylist => (
            <Card key={stylist.name} className="bg-white/60 border-[#6B3F1D]/30 rounded-2xl shadow-sm overflow-hidden group">
                <div className="relative">
                    <img src={stylist.imageUrl} alt={stylist.name} className="h-48 w-full object-cover" />
                    <Badge className="absolute top-2 left-2 bg-white/80 text-foreground">Top Rated</Badge>
                    <Button variant="ghost" size="icon" className="absolute top-2 right-2 bg-white/80 rounded-full h-8 w-8">
                        <Heart className="h-4 w-4 text-red-500 fill-current" />
                    </Button>
                </div>
                <CardContent className="p-4">
                    <h3 className="font-bold font-display">{stylist.name}</h3>
                    <p className="text-xs text-muted-foreground">{stylist.expertise}</p>
                    <div className="flex items-center justify-between mt-4">
                        <div className="flex items-center gap-1">
                            <Star className="h-4 w-4 text-yellow-500 fill-current" />
                            <span>{stylist.rating.toFixed(1)}</span>
                        </div>
                        <Button variant="secondary" className="h-8 bg-black/80 text-white hover:bg-black">Book Now</Button>
                    </div>
                    <p className="text-sm mt-2">From €{stylist.price}</p>
                </CardContent>
            </Card>
        ))}
    </div>
);

// --- MAIN COMPONENT ---
export default function EditClientProfile() {
    return (
        <div className="bg-[#e7cfb1] min-h-screen text-[#1a0f0a] font-body">
            <header className="container mx-auto px-4 sm:px-6 lg:px-8 py-4">
                <div className="flex justify-between items-center">
                <nav className="hidden md:flex items-center gap-8 text-sm font-medium">
                    <a href="#" className="hover:text-[#6B3F1D] transition-colors">Home</a>
                    <a href="#" className="hover:text-[#6B3F1D] transition-colors">Search</a>
                    <a href="#" className="hover:text-[#6B3F1D] transition-colors">Shop</a>
                </nav>
                <div className="absolute left-1/2 -translate-x-1/2">
                    <Avatar className="w-12 h-12 border-2 border-[#6B3F1D]/30">
                    <AvatarImage src="/strandly-marker.svg" alt="Strandly" />
                    <AvatarFallback className="bg-[#d9b994]">S</AvatarFallback>
                    </Avatar>
                </div>
                <div className="flex items-center gap-4">
                    <Button variant="outline" className="rounded-full border-[#6B3F1D]/50 bg-transparent hover:bg-white/30 text-sm">Download App</Button>
                    <Avatar>
                    <AvatarImage src={clientData.avatarUrl} alt="User" />
                    <AvatarFallback>U</AvatarFallback>
                    </Avatar>
                </div>
                </div>
                <Separator className="mt-4 bg-[#6B3F1D]/20" />
            </header>

            <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
                <Button variant="ghost" className="mb-4 text-sm hover:bg-black/5">
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Back
                </Button>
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
                                <Card className="bg-white/60"><CardContent className="p-6">Appointments content goes here.</CardContent></Card>
                            </TabsContent>
                            <TabsContent value="favorites">
                                <FavoritesTab />
                            </TabsContent>
                            <TabsContent value="orders">
                                <Card className="bg-white/60"><CardContent className="p-6">Product Orders content goes here.</CardContent></Card>
                            </TabsContent>
                            <TabsContent value="settings">
                                <Card className="bg-white/60"><CardContent className="p-6">Settings content goes here.</CardContent></Card>
                            </TabsContent>
                        </Tabs>
                    </main>
                </div>
            </main>
        </div>
    );
}
