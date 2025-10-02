
import { useState, useMemo } from 'react';
import { useAuth } from '@/contexts/FinalAuthContext';
import { usePwaStylistWithProfile } from '@/hooks/use-directus';
import { getDirectusAssetUrl } from '@/lib/directus-blog';
import { Skeleton } from "@/components/ui/skeleton";
import { Loader2 } from "lucide-react";
import { PwaStylist } from '@/lib/directus';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import {
  ArrowLeft,
  Edit,
  Mail,
  Phone,
  Instagram,
  Globe,
  Upload,
  Trash2,
  ChevronDown,
} from "lucide-react";

// --- HEADER COMPONENT ---
const StylistProfileHeader = ({ stylistData }: { stylistData: PwaStylist }) => (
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
          <AvatarImage src={getDirectusAssetUrl(stylistData.profile.avatar)} alt="User" />
          <AvatarFallback>U</AvatarFallback>
        </Avatar>
      </div>
    </div>
    <Separator className="mt-4 bg-[#6B3F1D]/20" />
  </header>
);

// --- SIDEBAR COMPONENT ---
const StylistSidebar = ({ stylistData }: { stylistData: PwaStylist }) => (
  <Card className="bg-[#d9b994] border-[#6B3F1D]/30 rounded-2xl p-6 relative shadow-lg h-full">
    <Button variant="ghost" size="icon" className="absolute top-4 right-4 h-8 w-8 hover:bg-black/10">
      <Edit className="h-4 w-4" />
    </Button>
    <div className="flex flex-col items-center text-center">
      <Avatar className="w-28 h-28 mb-4 border-4 border-white/50 shadow-md">
        <AvatarImage src={getDirectusAssetUrl(stylistData.business_logo)} alt={stylistData.business_name} />
        <AvatarFallback className="text-3xl bg-[#c8a884]">{stylistData.business_name?.charAt(0)}</AvatarFallback>
      </Avatar>
      <h1 className="text-2xl font-display font-bold">{stylistData.business_name}</h1>
      <Separator className="my-6 bg-[#6B3F1D]/20" />
      
      <div className="text-left w-full space-y-5">
        <div>
          <h3 className="font-bold text-sm uppercase tracking-wider text-foreground/70 mb-1">Address</h3>
          <p className="text-sm">{stylistData.business_address}</p>
        </div>
        <div>
          <h3 className="font-bold text-sm uppercase tracking-wider text-foreground/70 mb-1">Contact</h3>
          <p className="text-sm">{stylistData.phone}</p>
          <p className="text-sm">{stylistData.profile.email}</p>
          <div className="flex gap-3 mt-2">
            <Instagram className="h-4 w-4 cursor-pointer hover:text-[#6B3F1D]" />
            <Globe className="h-4 w-4 cursor-pointer hover:text-[#6B3F1D]" />
          </div>
        </div>
        <Separator className="bg-[#6B3F1D]/20" />
         <div>
          <h3 className="font-bold text-sm uppercase tracking-wider text-foreground/70 mb-2">Stylist</h3>
          <div className="flex items-center gap-3">
              <Avatar className="w-10 h-10">
                  <AvatarImage src={getDirectusAssetUrl(stylistData.profile.avatar)} />
                  <AvatarFallback>{stylistData.profile.first_name?.charAt(0)}</AvatarFallback>
              </Avatar>
              <div>
                  <p className="font-semibold">{stylistData.profile.first_name} {stylistData.profile.last_name}</p>
                  <p className="text-xs text-foreground/80">{stylistData.experience}</p>
              </div>
          </div>
        </div>
        <div>
          <h3 className="font-bold text-sm uppercase tracking-wider text-foreground/70 mb-2">Achievements</h3>
          <div className="flex flex-wrap gap-2">
            {stylistData.achievements?.map((ach: string) => <Badge key={ach} variant="secondary" className="bg-white/50 border border-black/5 text-foreground/80 font-normal">{ach}</Badge>)}
          </div>
        </div>
         <div>
          <h3 className="font-bold text-sm uppercase tracking-wider text-foreground/70 mb-1">Bio</h3>
          <p className="text-sm text-foreground/80 leading-relaxed">{stylistData.bio}</p>
        </div>
      </div>
    </div>
  </Card>
);

// --- GALLERY TAB ---
const GalleryTab = ({ galleryImages }: { galleryImages: string[] }) => (
  <div className="space-y-6">
      <Button variant="outline" className="bg-white/60 border-[#6B3F1D]/30 hover:bg-white/80">
          <Upload className="mr-2 h-4 w-4" />
          Upload a photo
      </Button>
      <Card className="bg-white/60 border-[#6B3F1D]/30 rounded-2xl shadow-sm">
          <CardHeader>
              <CardTitle className="font-display text-xl">Your Gallery</CardTitle>
          </CardHeader>
          <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  {galleryImages.map((src: string, i: number) => (
                      <div key={i} className="relative group rounded-lg overflow-hidden">
                          <img src={src} alt={`Gallery image ${i + 1}`} className="object-cover aspect-[1/1] w-full h-full transition-transform duration-300 group-hover:scale-105" />
                          <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                          <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                              <Button variant="destructive" size="icon" className="h-8 w-8">
                                  <Trash2 className="h-4 w-4" />
                              </Button>
                          </div>
                      </div>
                  ))}
              </div>
          </CardContent>
      </Card>
  </div>
);

// --- BUSINESS HOURS TAB ---
const BusinessHoursTab = () => (
  <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
      <div className="lg:col-span-2 space-y-6">
          <Card className="bg-white/60 border-[#6B3F1D]/30 rounded-2xl p-6 space-y-5 shadow-sm">
              {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map(day => (
                  <div key={day} className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
                      <div className="flex items-center gap-4">
                          <Switch id={day} defaultChecked={day !== 'Saturday' && day !== 'Sunday'} />
                          <Label htmlFor={day} className="w-24 text-sm font-medium">{day}</Label>
                      </div>
                      {day !== 'Saturday' && day !== 'Sunday' ? (
                          <div className="flex items-center gap-2 pl-10 sm:pl-0">
                              <Input type="time" defaultValue="10:00" className="w-32 bg-white/80 border-[#6B3F1D]/30" />
                              <span className="text-muted-foreground text-sm">to</span>
                              <Input type="time" defaultValue="19:00" className="w-32 bg-white/80 border-[#6B3F1D]/30" />
                          </div>
                      ) : <p className="text-muted-foreground text-sm pl-10 sm:pl-0">Closed</p>}
                  </div>
              ))}
          </Card>
          <Card className="bg-white/60 border-[#6B3F1D]/30 rounded-2xl p-6 shadow-sm">
              <h3 className="font-bold font-display">Outside business hours</h3>
              <p className="text-sm text-muted-foreground mt-1 mb-4">Set your availability for times outside regular business hours, like for public holidays, one-off availability, or on special days when you're not usually open.</p>
              <Button variant="secondary" className="bg-black/10 hover:bg-black/20 text-foreground">Set Up</Button>
          </Card>
      </div>
      <div className="lg:col-span-1">
          <Card className="bg-white/60 border-[#6B3F1D]/30 rounded-2xl p-6 shadow-sm">
              <CardHeader className="p-0 mb-4">
                  <CardTitle className="font-display text-xl">Business Hours</CardTitle>
              </CardHeader>
              <CardContent className="p-0 space-y-2 text-sm">
                  <p>Monday: 10:00 AM – 7:00 PM</p>
                  <p>Tuesday: 10:00 AM – 7:00 PM</p>
                  <p>Wednesday: 10:00 AM – 7:00 PM</p>
                  <p>Thursday: 10:00 AM – 7:00 PM</p>
                  <p>Friday: 10:00 AM – 7:00 PM</p>
                  <p>Saturday: Closed</p>
                  <p>Sunday: Closed</p>
              </CardContent>
          </Card>
      </div>
  </div>
);

// --- SERVICES TAB ---
const ServicesTab = () => (
  <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
      <div className="lg:col-span-2 space-y-6">
          <DropdownMenu>
              <DropdownMenuTrigger asChild>
                  <Button variant="outline" className="w-full justify-between bg-white/60 border-[#6B3F1D]/30 hover:bg-white/80">
                      Service category <ChevronDown className="h-4 w-4" />
                  </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-[--radix-dropdown-menu-trigger-width] bg-[#e7cfb1] border-[#6B3F1D]/30">
                  <DropdownMenuItem>Braids & Protective Styles</DropdownMenuItem>
                  <DropdownMenuItem>Wig & Weave Installation</DropdownMenuItem>
                  <DropdownMenuItem>Natural Hair Care & Styling</DropdownMenuItem>
              </DropdownMenuContent>
          </DropdownMenu>

          <Card className="bg-white/60 border-[#6B3F1D]/30 rounded-2xl p-6 shadow-sm">
              <h3 className="font-bold font-display mb-4">Braids & Protective Styles</h3>
              <div className="space-y-6">
                  <div className="space-y-3">
                      <div className="flex items-center gap-3">
                          <Checkbox id="knotless" />
                          <Label htmlFor="knotless" className="font-semibold">Knotless braids</Label>
                      </div>
                      <div className="pl-8 space-y-3">
                          <Input placeholder="Description" className="bg-white/80 border-[#6B3F1D]/30" />
                          <div className="flex gap-3">
                              <Input placeholder="Duration" className="bg-white/80 border-[#6B3F1D]/30" />
                              <Input placeholder="Price" className="bg-white/80 border-[#6B3F1D]/30" />
                          </div>
                          <Input placeholder="Extra detail, etc. Short, Medium" className="bg-white/80 border-[#6B3F1D]/30" />
                          <Button variant="secondary" size="sm" className="bg-black/10 hover:bg-black/20 text-foreground">Add Service</Button>
                      </div>
                  </div>
                  <Separator className="bg-[#6B3F1D]/20" />
                  <div className="flex items-center gap-3"><Checkbox id="boxbraids" /><Label htmlFor="boxbraids" className="font-semibold">Box braids</Label></div>
                  <Separator className="bg-[#6B3F1D]/20" />
                  <div className="flex items-center gap-3"><Checkbox id="cornrows" /><Label htmlFor="cornrows" className="font-semibold">Cornrows</Label></div>
              </div>
          </Card>
          <Button variant="secondary" className="bg-black/10 hover:bg-black/20 text-foreground">Add another service</Button>
      </div>
      <div className="lg:col-span-1">
          <Card className="bg-white/60 border-[#6B3F1D]/30 rounded-2xl p-6 shadow-sm">
              <CardHeader className="p-0 mb-4">
                  <CardTitle className="font-display text-xl">List of Services</CardTitle>
              </CardHeader>
              <CardContent className="p-0 space-y-4">
                  <div className="border-b border-[#6B3F1D]/20 pb-3">
                      <h4 className="font-semibold">Knotless Braids</h4>
                      <p className="text-sm text-muted-foreground mt-1">Lightweight, natural-looking braids with flexible styling.</p>
                      <div className="flex justify-between items-center mt-2">
                          <span className="text-sm font-medium">4 hrs</span>
                          <span className="font-bold text-lg">€140.00+</span>
                      </div>
                  </div>
                  <div className="border-b border-[#6B3F1D]/20 pb-3">
                      <h4 className="font-semibold">Box Braids</h4>
                      <p className="text-sm text-muted-foreground mt-1">Classic braids, neat and long-lasting.</p>
                      <div className="flex justify-between items-center mt-2">
                          <span className="text-sm font-medium">4 hrs</span>
                          <span className="font-bold text-lg">€120.00+</span>
                      </div>
                  </div>
              </CardContent>
          </Card>
      </div>
  </div>
);


// --- MAIN COMPONENT ---
export default function EditStylistProfile() {
  const { user } = useAuth();
  const { data: stylist, isLoading, error } = usePwaStylistWithProfile(user?.id as string);

  const stylistData = useMemo(() => {
    if (!stylist) return null;
    return {
      ...stylist,
      avatarUrl: stylist.profile.avatar ? getDirectusAssetUrl(stylist.profile.avatar) : ''
    };
  }, [stylist]);

  const galleryImages = useMemo(() => {
    if (!stylist?.portfolio) return [];
    return stylist.portfolio.map((item: any) => getDirectusAssetUrl(item.directus_files_id));
  }, [stylist]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (error || !stylistData) {
    return <div>Error loading stylist data.</div>;
  }

  return (
    <div className="bg-[#e7cfb1] min-h-screen text-[#1a0f0a] font-body">
      <StylistProfileHeader stylistData={stylistData} />

      <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Button variant="ghost" className="mb-4 text-sm hover:bg-black/5">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back
        </Button>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
          <aside className="lg:col-span-1">
            <StylistSidebar stylistData={stylistData} />
          </aside>

          <main className="lg:col-span-2">
            <Tabs defaultValue="gallery" className="w-full">
              <TabsList className="bg-transparent p-0 h-auto border-b border-[#6B3F1D]/20 mb-6 w-full justify-start">
                <TabsTrigger value="services" className="text-lg font-display pb-2 rounded-none data-[state=active]:shadow-none data-[state=active]:bg-transparent data-[state=active]:border-b-2 data-[state=active]:border-foreground mr-6">Services</TabsTrigger>
                <TabsTrigger value="hours" className="text-lg font-display pb-2 rounded-none data-[state=active]:shadow-none data-[state=active]:bg-transparent data-[state=active]:border-b-2 data-[state=active]:border-foreground mr-6">Business Hours</TabsTrigger>
                <TabsTrigger value="gallery" className="text-lg font-display pb-2 rounded-none data-[state=active]:shadow-none data-[state=active]:bg-transparent data-[state=active]:border-b-2 data-[state=active]:border-foreground">Gallery</TabsTrigger>
              </TabsList>

              <TabsContent value="services">
                <ServicesTab />
              </TabsContent>
              <TabsContent value="hours">
                <BusinessHoursTab />
              </TabsContent>
              <TabsContent value="gallery">
                <GalleryTab galleryImages={galleryImages} />
              </TabsContent>
            </Tabs>
          </main>
        </div>
      </main>
    </div>
  );
}
