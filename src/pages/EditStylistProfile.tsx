import { useState, useMemo, useEffect } from 'react';
import { useAuth } from '@/contexts/FinalAuthContext';
import { getDirectusAssetUrl } from '@/lib/directus-blog';
import { Loader2, ArrowLeft, Edit, Upload, Trash2, Star, Briefcase, Clock, PlusCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import directus, { readItems } from '@/lib/directus-client';
import { Link } from 'react-router-dom';

const StylistSidebar = ({ stylistData }: { stylistData: any }) => (
  <Card className="bg-[#d9b994] border-[#6B3F1D]/20 shadow-elegant rounded-2xl p-6 md:p-8">
    <div className="flex justify-end mb-4">
      <Button variant="ghost" size="icon" className="text-foreground/70 hover:text-foreground">
        <Edit className="h-5 w-5" />
      </Button>
    </div>
    <div className="flex flex-col items-center text-center">
      <Avatar className="w-28 h-28 md:w-32 md:h-32 border-4 border-white/50 shadow-lg mb-4">
        <AvatarImage src={stylistData.avatarUrl} alt={stylistData.profile.first_name} />
        <AvatarFallback className="text-4xl bg-[#e7cfb1] text-foreground">
            {stylistData.profile.first_name?.charAt(0)}
        </AvatarFallback>
      </Avatar>
      <h1 className="font-display text-3xl md:text-4xl text-foreground mb-1">
        {stylistData.profile.first_name} {stylistData.profile.last_name}
      </h1>
      <p className="text-foreground/80 text-sm">{stylistData.head_line}</p>
      <div className="text-left w-full mt-6">
        <h3 className="font-display text-lg text-foreground mb-2">Bio</h3>
        <p className="text-foreground/80 text-sm mb-4">{stylistData.bio}</p>
        <h3 className="font-display text-lg text-foreground mb-2">Years of Experience</h3>
        <p className="text-foreground/80 text-sm mb-4">8+ years in Afro textured hair styling</p>
        <h3 className="font-display text-lg text-foreground mb-2">Achievements</h3>
        <div className="flex flex-wrap gap-2">
            <Badge variant="secondary">Top Rated</Badge>
            <Badge variant="secondary">+1.5k Booked</Badge>
        </div>
      </div>
    </div>
  </Card>
);

const ServicesTab = () => (
    <Card className="bg-white/60"><CardContent className="p-6">Services content goes here.</CardContent></Card>
);
const BusinessHoursTab = () => (
    <Card className="bg-white/60"><CardContent className="p-6">Business Hours content goes here.</CardContent></Card>
);

const GalleryImage = ({ src, onRemove }: { src: string, onRemove: () => void }) => (
    <div className="relative group aspect-square">
        <img src={src} alt="gallery image" className="w-full h-full rounded-lg object-cover" />
        <div className="absolute top-2 right-2">
            <Button size="icon" variant="destructive" className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity" onClick={onRemove}>
                <Trash2 className="h-4 w-4" />
            </Button>
        </div>
    </div>
);

const GalleryTab = ({ galleryImages }: { galleryImages: any[] }) => (
  <Card className="bg-white/60 rounded-2xl shadow-soft">
    <CardContent className="p-6">
        <div className="flex justify-between items-center mb-6">
            <h3 className="font-display text-2xl text-foreground">Your Gallery</h3>
            <Button variant="outline">
                <Upload className="mr-2 h-4 w-4" />
                Upload a photo
            </Button>
        </div>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        {galleryImages.map((image, index) => (
          <GalleryImage key={index} src={image} onRemove={() => console.log('remove image')} />
        ))}
      </div>
    </CardContent>
  </Card>
);

export default function EditStylistProfile() {
  const { user } = useAuth();
  const [stylist, setStylist] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchStylistData = async () => {
      if (!user) return;

      try {
        setIsLoading(true);
        const users = await directus.request(readItems('users', {
          filter: { id: { _eq: user.directusId } },
        }));

        if (users.length === 0) {
          throw new Error('Directus user not found');
        }
        const directusUser = users[0];

        const stylists = await directus.request(readItems('stylists', {
          filter: { user_id: { _eq: directusUser.id } },
          deep: { profile: '*', portfolio: '*' } as any,
        }));

        if (stylists.length === 0) {
          throw new Error('Stylist profile not found');
        }
        setStylist(stylists[0]);
      } catch (err: any) {
        setError(err.message);
      } finally {
        setIsLoading(false);
      }
    };

    fetchStylistData();
  }, [user]);

  const stylistData = useMemo(() => {
    if (!stylist) return null;
    return {
      ...stylist,
      avatarUrl: stylist.profile?.avatar ? getDirectusAssetUrl(stylist.profile.avatar) : ''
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
    return <div>Error: {error || 'Stylist data could not be loaded.'}</div>;
  }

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
