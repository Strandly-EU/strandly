import { useState, useEffect, useRef } from 'react';
import { useUnifiedAuth } from '@/contexts/UnifiedAuthContext';

import { ArrowLeft, Edit, Upload, Trash2, Briefcase, PlusCircle, Phone, Mail, Instagram, Save, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Link } from 'react-router-dom';
import { UserTypeBanner } from '@/components/ui/UserTypeBanner';
import { simpleDirectusApi, type StylistWithProfileData, SimpleService } from '@/lib/simple-directus-api';

const DIRECTUS_URL = import.meta.env.VITE_DIRECTUS_URL || 'https://strandly.onrender.com';
const getAssetURL = (id: string | undefined) => id ? `${DIRECTUS_URL}/assets/${id}` : undefined;

type FormData = Partial<StylistWithProfileData['stylist'] & StylistWithProfileData['profile']>;

const StylistSidebar = () => {
  const { user, isLoading: isAuthLoading, refetchUser } = useUnifiedAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [formData, setFormData] = useState<FormData>({});

  useEffect(() => {
    if (user) {
      setFormData({
        ...user.stylistProfile,
        ...user.profile,
      });
    }
  }, [user]);

  const handleEdit = () => {
    if (user) {
      setFormData({
        ...user.stylistProfile,
        ...user.profile,
      });
    }
    setIsEditing(true);
  };

  const handleSave = async () => {
    if (!user?.stylistProfile || !user?.profile) return;

    try {
      setIsSaving(true);
      
      const stylistData: Partial<StylistWithProfileData['stylist']> = {
        business_name: formData.business_name,
        bio: formData.bio,
        social_instagram: formData.social_instagram,
        social_website: formData.social_website,
        specialities: formData.specialities,
        years_experience: formData.years_experience,
        headline: formData.headline,
      };

      const userData: Partial<StylistWithProfileData['profile']> = {
        first_name: formData.first_name,
        last_name: formData.last_name,
        phone_number: formData.phone_number,
      };

      await Promise.all([
        simpleDirectusApi.updateStylistProfile(user.stylistProfile.id, stylistData),
        simpleDirectusApi.updateUserProfile(user.profile.id, userData),
      ]);

      refetchUser?.();
      setIsEditing(false);
    } catch (error) {
      console.error('Failed to save profile:', error);
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancel = () => {
    setIsEditing(false);
  };

  if (isAuthLoading) {
    return (
      <Card className="bg-[#d9b994] border-[#6B3F1D]/20 shadow-elegant rounded-2xl p-6 md:p-8">
        <div className="animate-pulse">
          <div className="h-8 bg-foreground/20 rounded mb-4"></div>
          <div className="h-32 bg-foreground/20 rounded mb-4"></div>
          <div className="space-y-3">
            <div className="h-4 bg-foreground/20 rounded"></div>
            <div className="h-4 bg-foreground/20 rounded"></div>
            <div className="h-4 bg-foreground/20 rounded"></div>
          </div>
        </div>
      </Card>
    );
  }

  const coverImageUrl = getAssetURL(user?.stylistProfile?.cover_image);
  const avatarUrl = getAssetURL(user?.profile?.avatar);

  return (
  <Card className="bg-[#d9b994] border-[#6B3F1D]/20 shadow-elegant rounded-2xl p-6 md:p-8">
    <div className="flex justify-end mb-4">
        {isEditing ? (
          <div className="flex gap-2">
            <Button 
              variant="ghost" 
              size="icon" 
              className="text-green-600 hover:text-green-700"
              onClick={handleSave}
              disabled={isSaving}
            >
              <Save className="h-5 w-5" />
            </Button>
            <Button 
              variant="ghost" 
              size="icon" 
              className="text-red-600 hover:text-red-700"
              onClick={handleCancel}
            >
              <X className="h-5 w-5" />
            </Button>
          </div>
        ) : (
          <Button variant="ghost" size="icon" className="text-foreground/70 hover:text-foreground" onClick={handleEdit}>
        <Edit className="h-5 w-5" />
      </Button>
        )}
    </div>
    <div className="flex flex-col items-center text-center">
        <div className="relative">
      <Avatar className="w-28 h-28 md:w-32 md:h-32 border-4 border-white/50 shadow-lg mb-4">
            <AvatarImage 
              src={coverImageUrl || avatarUrl}
              alt={user?.stylistProfile?.business_name || user?.firstName} 
            />
        <AvatarFallback className="text-4xl bg-[#e7cfb1] text-foreground">
              {(user?.stylistProfile?.business_name || user?.firstName)?.charAt(0)}
        </AvatarFallback>
      </Avatar>
          <div className="absolute -bottom-2 -right-2 bg-[#6B3F1D] rounded-full p-1">
            <Edit className="h-3 w-3 text-white" />
          </div>
        </div>
      <h1 className="font-display text-3xl md:text-4xl text-foreground mb-1">
          {user?.stylistProfile?.business_name || 'Your Business'}
      </h1>
        <div className="text-left w-full mt-6 space-y-4">
          {isEditing ? (
            <>
              <div>
                <Label htmlFor="first_name" className="text-foreground/80 text-sm font-medium">First Name</Label>
                <Input
                  id="first_name"
                  value={formData.first_name}
                  onChange={(e) => setFormData((prev) => ({ ...prev, first_name: e.target.value }))}
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="last_name" className="text-foreground/80 text-sm font-medium">Last Name</Label>
                <Input
                  id="last_name"
                  value={formData.last_name}
                  onChange={(e) => setFormData((prev) => ({ ...prev, last_name: e.target.value }))}
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="phone_number" className="text-foreground/80 text-sm font-medium">Phone Number</Label>
                <Input
                  id="phone_number"
                  value={formData.phone_number}
                  onChange={(e) => setFormData((prev) => ({ ...prev, phone_number: e.target.value }))}
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="business_name" className="text-foreground/80 text-sm font-medium">Business Name</Label>
                <Input
                  id="business_name"
                  value={formData.business_name}
                  onChange={(e) => setFormData((prev) => ({ ...prev, business_name: e.target.value }))}
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="headline" className="text-foreground/80 text-sm font-medium">Headline</Label>
                <Input
                  id="headline"
                  value={formData.headline}
                  onChange={(e) => setFormData((prev) => ({ ...prev, headline: e.target.value }))}
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="bio" className="text-foreground/80 text-sm font-medium">Bio</Label>
                <Textarea
                  id="bio"
                  value={formData.bio}
                  onChange={(e) => setFormData((prev) => ({ ...prev, bio: e.target.value }))}
                  className="mt-1"
                  rows={3}
                />
              </div>
              <div>
                <Label htmlFor="years_experience" className="text-foreground/80 text-sm font-medium">Years of Experience</Label>
                <Input
                  id="years_experience"
                  type="number"
                  value={formData.years_experience}
                  onChange={(e) => setFormData((prev) => ({ ...prev, years_experience: parseInt(e.target.value, 10) || 0 }))}
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="specialities" className="text-foreground/80 text-sm font-medium">Specialities (comma-separated)</Label>
                <Input
                  id="specialities"
                  value={formData.specialities?.join(', ')}
                  onChange={(e) => setFormData((prev) => ({ ...prev, specialities: e.target.value.split(',').map(s => s.trim()) }))}
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="social_instagram" className="text-foreground/80 text-sm font-medium">Instagram</Label>
                <Input
                  id="social_instagram"
                  value={formData.social_instagram}
                  onChange={(e) => setFormData((prev) => ({ ...prev, social_instagram: e.target.value }))}
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="social_website" className="text-foreground/80 text-sm font-medium">Website</Label>
                <Input
                  id="social_website"
                  value={formData.social_website}
                  onChange={(e) => setFormData((prev) => ({ ...prev, social_website: e.target.value }))}
                  className="mt-1"
                />
              </div>
            </>
          ) : (
            <>
              <div>
                <h3 className="font-display text-lg text-foreground mb-2">Headline</h3>
                <p className="text-foreground/80 text-sm">{user?.stylistProfile?.headline || 'Not provided'}</p>
              </div>
              
              <div>
                <h3 className="font-display text-lg text-foreground mb-2">Contact</h3>
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <Phone className="h-4 w-4 text-foreground/80" />
                    <span className="text-foreground/80 text-sm">{user?.phone_number || 'Not provided'}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Mail className="h-4 w-4 text-foreground/80" />
                    <span className="text-foreground/80 text-sm">{user?.email || 'Not provided'}</span>
                  </div>
                  <div className="flex gap-2 mt-2">
                    {user?.stylistProfile?.social_website && (
                      <a href={user.stylistProfile.social_website} target="_blank" rel="noopener noreferrer" className="w-8 h-8 bg-[#6B3F1D] rounded-full flex items-center justify-center">
                        <Briefcase className="h-4 w-4 text-white" />
                      </a>
                    )}
                    {user?.stylistProfile?.social_instagram && (
                      <a href={`https://instagram.com/${user.stylistProfile.social_instagram}`} target="_blank" rel="noopener noreferrer" className="w-8 h-8 bg-[#6B3F1D] rounded-full flex items-center justify-center">
                        <Instagram className="h-4 w-4 text-white" />
                      </a>
                    )}
                  </div>
                </div>
              </div>
              
              <div>
                <h3 className="font-display text-lg text-foreground mb-2">Stylist</h3>
                <div className="flex items-center gap-3">
                  <Avatar className="w-12 h-12">
                    <AvatarImage src={avatarUrl} alt={user?.firstName} />
                    <AvatarFallback className="text-sm">{user?.firstName?.charAt(0)}</AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="text-foreground text-sm font-medium">{user?.firstName} {user?.lastName}</p>
                    <p className="text-foreground/80 text-xs">{user?.stylistProfile?.years_experience || 0}+ years experience</p>
                  </div>
                </div>
              </div>
              
              {user?.stylistProfile?.specialities && user.stylistProfile.specialities.length > 0 && (
                <div>
                  <h3 className="font-display text-lg text-foreground mb-2">Specialities</h3>
                  <div className="flex flex-wrap gap-2">
                    {user.stylistProfile.specialities.map((specialty: string, index: number) => (
                      <Badge key={index} variant="secondary" className="bg-[#6B3F1D]/10 text-[#6B3F1D]">
                        {specialty}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
              
              {user?.stylistProfile?.bio && (
                <div>
                  <h3 className="font-display text-lg text-foreground mb-2">Bio</h3>
                  <p className="text-foreground/80 text-sm">{user.stylistProfile.bio}</p>
                </div>
              )}
            </>
          )}
      </div>
    </div>
  </Card>
);
};

interface TabPanelProps {
  stylistId: string;
}

const ServicesTab = ({ stylistId }: TabPanelProps) => {
  const [services, setServices] = useState<SimpleService[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isAddingService, setIsAddingService] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [editingService, setEditingService] = useState<any | null>(null);
  const [newService, setNewService] = useState({
    name: '',
    description: '',
    price: 0,
    duration: 0,
    category: '',
    is_active: true
  });

  const fetchServices = async () => {
    if (!stylistId) return;
    try {
      setIsLoading(true);
      const fetchedServices = await simpleDirectusApi.getServices(stylistId);
      setServices(fetchedServices);
    } catch (error) {
      console.error('Failed to fetch services:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchServices();
  }, [stylistId]);

  const handleAddService = async () => {
    try {
      setIsSaving(true);
      await simpleDirectusApi.createService({ ...newService, stylist_id: stylistId });
      setNewService({
        name: '',
        description: '',
        price: 0,
        duration: 0,
        category: '',
        is_active: true
      });
      setIsAddingService(false);
      fetchServices(); // Refetch services
    } catch (error) {
      console.error('Failed to add service:', error);
    } finally {
      setIsSaving(false);
    }
  };

  const handleUpdateService = async () => {
    if (!editingService) return;
    try {
      setIsSaving(true);
      await simpleDirectusApi.updateService(editingService.id, editingService);
      setEditingService(null);
      fetchServices(); // Refetch services
    } catch (error) {
      console.error('Failed to update service:', error);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteService = async (serviceId: string) => {
    try {
      await simpleDirectusApi.deleteService(serviceId);
      fetchServices(); // Refetch services
    } catch (error) {
      console.error('Failed to delete service:', error);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse">
          <div className="h-8 bg-foreground/20 rounded mb-4"></div>
          <div className="h-24 bg-foreground/20 rounded"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h3 className="font-display text-2xl text-foreground">Services</h3>
        <Button 
          variant="outline" 
          className="bg-[#6B3F1D] text-white border-[#6B3F1D] hover:bg-[#6B3F1D]/90"
          onClick={() => setIsAddingService(true)}
        >
          <PlusCircle className="mr-2 h-4 w-4" />
          Add another service
        </Button>
      </div>
      
      {/* Add/Edit Service Forms Here */}

      <div>
        <h4 className="font-display text-lg text-foreground mb-4">Your Services</h4>
        <div className="space-y-4">
          {services && services.length > 0 ? (
            services.map((service) => (
              <Card key={service.id} className="bg-white/60 rounded-2xl p-4">
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <h5 className="font-display text-lg text-foreground">{service.name}</h5>
                    <p className="text-sm text-foreground/80">{service.description}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-medium text-foreground">€{service.price}</p>
                    <p className="text-xs text-foreground/60">{service.duration} hrs</p>
                  </div>
                </div>
              </Card>
            ))
          ) : (
            <Card className="bg-white/60 rounded-2xl p-6 text-center py-8">
              <Briefcase className="h-12 w-12 text-foreground/40 mx-auto mb-4" />
              <p className="text-foreground/60">No services added yet</p>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
};
const BusinessHoursTab = ({ stylistId }: TabPanelProps) => {
  const { user } = useUnifiedAuth(); // user might not be needed here if stylistId is sufficient
  const [businessHours, setBusinessHours] = useState<any>({});
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const fetchBusinessHours = async () => {
    if (!stylistId) return;
    try {
      setIsLoading(true);
      // This assumes getStylistById returns the availability
      const stylist = await simpleDirectusApi.getStylistById(stylistId);
      if (stylist && stylist.stylist.availability) {
        setBusinessHours(stylist.stylist.availability);
      }
    } catch (error) {
      console.error('Failed to fetch business hours:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchBusinessHours();
  }, [stylistId]);

  const handleBusinessHoursChange = (day: string, field: string, value: any) => {
    setBusinessHours((prev: any) => ({
      ...prev,
      [day]: {
        ...prev[day],
        [field]: value
      }
    }));
  };

  const handleSaveBusinessHours = async () => {
    if (!stylistId) return;
    try {
      setIsSaving(true);
      await simpleDirectusApi.updateBusinessHours(stylistId, businessHours);
    } catch (error) {
      console.error('Failed to save business hours:', error);
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return <div>Loading...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h3 className="font-display text-2xl text-foreground">Business Hours</h3>
        <Button onClick={handleSaveBusinessHours} disabled={isSaving}>
          {isSaving ? 'Saving...' : 'Save'}
        </Button>
      </div>
      <Card className="bg-white/60 rounded-2xl p-6">
        <div className="space-y-4">
          {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map((day) => (
            <div key={day} className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Switch 
                  checked={businessHours[day]?.enabled || false} 
                  onCheckedChange={(checked) => handleBusinessHoursChange(day, 'enabled', checked)}
                  className="data-[state=checked]:bg-[#6B3F1D]" 
                />
                <span className="text-sm text-foreground">{day}</span>
              </div>
              {businessHours[day]?.enabled ? (
                <div className="flex items-center gap-2">
                  <span className="text-sm text-foreground/80">From</span>
                  <Input 
                    value={businessHours[day]?.start || ''} 
                    onChange={(e) => handleBusinessHoursChange(day, 'start', e.target.value)}
                    className="w-24 h-8 text-xs" 
                  />
                  <span className="text-sm text-foreground/80">To</span>
                  <Input 
                    value={businessHours[day]?.end || ''} 
                    onChange={(e) => handleBusinessHoursChange(day, 'end', e.target.value)}
                    className="w-24 h-8 text-xs" 
                  />
                </div>
              ) : (
                <span className="text-sm text-foreground/60">Closed</span>
              )}
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
};

const PortfolioImage = ({ src, onRemove }: { src: string, onRemove: () => void }) => (
    <div className="relative group aspect-square">
        <img src={src} alt="portfolio image" className="w-full h-full rounded-lg object-cover" />
        <div className="absolute top-2 right-2">
            <Button size="icon" variant="destructive" className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity" onClick={onRemove}>
                <Trash2 className="h-4 w-4" />
            </Button>
        </div>
    </div>
);

const PortfolioTab = ({ stylistId }: TabPanelProps) => {
  const [portfolioImages, setPortfolioImages] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchPortfolioImages = async () => {
    if (!stylistId) return;
    try {
      setIsLoading(true);
      const images = await simpleDirectusApi.getPortfolioImages(stylistId);
      setPortfolioImages(images);
    } catch (error) {
      console.error('Failed to fetch portfolio images:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchPortfolioImages();
  }, [stylistId]);

  const handlePortfolioImageUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    if (!stylistId || !event.target.files) return;
    const file = event.target.files[0];
    try {
      await simpleDirectusApi.uploadPortfolioImage(stylistId, file);
      fetchPortfolioImages();
    } catch (error) {
      console.error('Failed to upload image:', error);
    }
  };

  const handlePortfolioImageRemove = async (portfolioImageId: number) => {
    if (!stylistId) return;
    try {
      await simpleDirectusApi.unlinkPortfolioImage(stylistId, portfolioImageId);
      fetchPortfolioImages();
    } catch (error) {
      console.error('Failed to delete image:', error);
    }
  };

  const handleUploadButtonClick = () => {
    fileInputRef.current?.click();
  };

  if (isLoading) {
    return <div>Loading...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h3 className="font-display text-2xl text-foreground">Portfolio</h3>
        <Button variant="outline" className="bg-[#6B3F1D]/10 text-[#6B3F1D] border-[#6B3F1D]/30 hover:bg-[#6B3F1D]/20" onClick={handleUploadButtonClick}>
          <Upload className="mr-2 h-4 w-4" />
          Upload a photo
        </Button>
        <input type="file" ref={fileInputRef} onChange={handlePortfolioImageUpload} className="hidden" accept="image/*" />
      </div>
    
      <Card className="bg-white/60 rounded-2xl shadow-soft">
        <CardContent className="p-6">
          <h4 className="font-display text-lg text-foreground mb-4">Your Portfolio</h4>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {portfolioImages.length > 0 ? (
              portfolioImages.map((image) => (
                <PortfolioImage key={image.id} src={image.url} onRemove={() => handlePortfolioImageRemove(image.id)} />
              ))
            ) : (
              <div className="col-span-2 md:col-span-3 text-center py-12">
                <Upload className="h-12 w-12 text-foreground/40 mx-auto mb-4" />
                <p className="text-foreground/60">No images uploaded yet</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default function EditStylistProfile() {
  const { user, isLoading } = useUnifiedAuth();

  if (isLoading || !user?.stylistProfile) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p>Loading Profile...</p>
      </div>
    );
  }

  const stylistId = user.stylistProfile.id;

  return (
    <div className="bg-[#e7cfb1] min-h-screen text-[#1a0f0a] font-body">
      <UserTypeBanner userType="stylist" />
      <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Link to="/">
          <Button variant="ghost" className="mb-4 text-sm hover:bg-black/5">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back
          </Button>
        </Link>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
          <aside className="lg:col-span-1">
            <StylistSidebar />
          </aside>

          <main className="lg:col-span-2">
            <Tabs defaultValue="services" className="w-full">
              <TabsList className="bg-transparent p-0 h-auto border-b border-[#6B3F1D]/20 mb-6 w-full justify-start">
                <TabsTrigger value="services" className="text-lg font-display pb-2 rounded-none data-[state=active]:shadow-none data-[state=active]:bg-transparent data-[state=active]:border-b-2 data-[state=active]:border-foreground mr-6">Services</TabsTrigger>
                <TabsTrigger value="hours" className="text-lg font-display pb-2 rounded-none data-[state=active]:shadow-none data-[state=active]:bg-transparent data-[state=active]:border-b-2 data-[state=active]:border-foreground mr-6">Business Hours</TabsTrigger>
                <TabsTrigger value="portfolio" className="text-lg font-display pb-2 rounded-none data-[state=active]:shadow-none data-[state=active]:bg-transparent data-[state=active]:border-b-2 data-[state=active]:border-foreground">Portfolio</TabsTrigger>
              </TabsList>

              <TabsContent value="services">
                <ServicesTab stylistId={stylistId} />
              </TabsContent>
              <TabsContent value="hours">
                <BusinessHoursTab stylistId={stylistId} />
              </TabsContent>
              <TabsContent value="portfolio">
                <PortfolioTab stylistId={stylistId} />
              </TabsContent>
            </Tabs>
          </main>
        </div>
      </main>
    </div>
  );
}