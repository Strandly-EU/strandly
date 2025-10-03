import { useState, useMemo, useEffect } from 'react';
import { useAuth } from '@/contexts/FinalAuthContext';
import { getDirectusAssetUrl } from '@/lib/directus-blog';
import { Loader2, ArrowLeft, Edit, Upload, Trash2, Star, Briefcase, Clock, PlusCircle, MapPin, Phone, Mail, Facebook, Instagram, Award, CheckCircle, Save, X } from "lucide-react";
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
import directus, { readItems } from '@/lib/directus-client';
import { Link } from 'react-router-dom';
import { UserTypeBanner } from '@/components/ui/UserTypeBanner';
import { 
  useStylistProfile, 
  useUpdateStylistProfile, 
  useStylistServices, 
  useCreateService, 
  useUpdateService, 
  useDeleteService,
  useBusinessHours,
  useUpdateBusinessHours,
  usePortfolio,
  useUploadPortfolioImage,
  useDeletePortfolioImage
} from '@/hooks/use-profile';

const StylistSidebar = () => {
  const { user } = useAuth();
  const { data: profile, isLoading } = useStylistProfile();
  const updateProfile = useUpdateStylistProfile();
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    business_name: '',
    business_address: '',
    business_phone: '',
    business_email: '',
    social_instagram: '',
    social_facebook: '',
    years_experience: 0,
    specialties: [] as string[],
    achievements: [] as string[],
    bio: ''
  });

  const handleEdit = () => {
    if (profile) {
      setFormData({
        business_name: profile.business_name || '',
        business_address: profile.business_address || '',
        business_phone: profile.business_phone || '',
        business_email: profile.business_email || '',
        social_instagram: profile.social_instagram || '',
        social_facebook: profile.social_facebook || '',
        years_experience: profile.years_experience || 0,
        specialties: profile.specialties || [],
        achievements: profile.achievements || [],
        bio: profile.bio || ''
      });
    }
    setIsEditing(true);
  };

  const handleSave = () => {
    updateProfile.mutate(formData, {
      onSuccess: () => {
        setIsEditing(false);
      }
    });
  };

  const handleCancel = () => {
    setIsEditing(false);
  };

  if (isLoading) {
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
              disabled={updateProfile.isPending}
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
              src={profile?.profile_picture ? getDirectusAssetUrl(profile.profile_picture) : user?.avatar} 
              alt={profile?.business_name || user?.firstName} 
            />
        <AvatarFallback className="text-4xl bg-[#e7cfb1] text-foreground">
              {(profile?.business_name || user?.firstName)?.charAt(0)}
        </AvatarFallback>
      </Avatar>
          <div className="absolute -bottom-2 -right-2 bg-[#6B3F1D] rounded-full p-1">
            <Edit className="h-3 w-3 text-white" />
          </div>
        </div>
      <h1 className="font-display text-3xl md:text-4xl text-foreground mb-1">
          {profile?.business_name || 'Your Business'}
      </h1>
        <div className="text-left w-full mt-6 space-y-4">
          {isEditing ? (
            <>
              <div>
                <Label htmlFor="business_name" className="text-foreground/80 text-sm font-medium">Business Name</Label>
                <Input
                  id="business_name"
                  value={formData.business_name}
                  onChange={(e) => setFormData(prev => ({ ...prev, business_name: e.target.value }))}
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="business_address" className="text-foreground/80 text-sm font-medium">Address</Label>
                <Input
                  id="business_address"
                  value={formData.business_address}
                  onChange={(e) => setFormData(prev => ({ ...prev, business_address: e.target.value }))}
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="business_phone" className="text-foreground/80 text-sm font-medium">Phone</Label>
                <Input
                  id="business_phone"
                  value={formData.business_phone}
                  onChange={(e) => setFormData(prev => ({ ...prev, business_phone: e.target.value }))}
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="business_email" className="text-foreground/80 text-sm font-medium">Email</Label>
                <Input
                  id="business_email"
                  type="email"
                  value={formData.business_email}
                  onChange={(e) => setFormData(prev => ({ ...prev, business_email: e.target.value }))}
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="bio" className="text-foreground/80 text-sm font-medium">Bio</Label>
                <Textarea
                  id="bio"
                  value={formData.bio}
                  onChange={(e) => setFormData(prev => ({ ...prev, bio: e.target.value }))}
                  className="mt-1"
                  rows={3}
                />
              </div>
            </>
          ) : (
            <>
              <div>
                <h3 className="font-display text-lg text-foreground mb-2">Address</h3>
                <p className="text-foreground/80 text-sm">{profile?.business_address || 'Not provided'}</p>
              </div>
              
              <div>
                <h3 className="font-display text-lg text-foreground mb-2">Contact</h3>
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <Phone className="h-4 w-4 text-foreground/80" />
                    <span className="text-foreground/80 text-sm">{profile?.business_phone || 'Not provided'}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Mail className="h-4 w-4 text-foreground/80" />
                    <span className="text-foreground/80 text-sm">{profile?.business_email || 'Not provided'}</span>
                  </div>
                  <div className="flex gap-2 mt-2">
                    {profile?.social_facebook && (
                      <div className="w-8 h-8 bg-[#6B3F1D] rounded-full flex items-center justify-center">
                        <Facebook className="h-4 w-4 text-white" />
                      </div>
                    )}
                    {profile?.social_instagram && (
                      <div className="w-8 h-8 bg-[#6B3F1D] rounded-full flex items-center justify-center">
                        <Instagram className="h-4 w-4 text-white" />
                      </div>
                    )}
                  </div>
                </div>
              </div>
              
              <div>
                <h3 className="font-display text-lg text-foreground mb-2">Stylist</h3>
                <div className="flex items-center gap-3">
                  <Avatar className="w-12 h-12">
                    <AvatarImage src={user?.avatar} alt={user?.firstName} />
                    <AvatarFallback className="text-sm">{user?.firstName?.charAt(0)}</AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="text-foreground text-sm font-medium">{user?.firstName} {user?.lastName}</p>
                    <p className="text-foreground/80 text-xs">{profile?.years_experience || 0}+ years experience</p>
                  </div>
                </div>
              </div>
              
              {profile?.achievements && profile.achievements.length > 0 && (
                <div>
        <h3 className="font-display text-lg text-foreground mb-2">Achievements</h3>
        <div className="flex flex-wrap gap-2">
                    {profile.achievements.map((achievement, index) => (
                      <Badge key={index} variant="secondary" className="bg-[#6B3F1D]/10 text-[#6B3F1D]">
                        {achievement}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
              
              {profile?.bio && (
                <div>
                  <h3 className="font-display text-lg text-foreground mb-2">Bio</h3>
                  <p className="text-foreground/80 text-sm">{profile.bio}</p>
        </div>
              )}
            </>
          )}
      </div>
    </div>
  </Card>
);
};

const ServicesTab = () => {
  const { data: services, isLoading } = useStylistServices();
  const createService = useCreateService();
  const updateService = useUpdateService();
  const deleteService = useDeleteService();
  const [isAddingService, setIsAddingService] = useState(false);
  const [newService, setNewService] = useState({
    name: '',
    description: '',
    price: 0,
    duration: 0,
    category: '',
    is_active: true
  });

  const handleAddService = () => {
    createService.mutate(newService, {
      onSuccess: () => {
        setNewService({
          name: '',
          description: '',
          price: 0,
          duration: 0,
          category: '',
          is_active: true
        });
        setIsAddingService(false);
      }
    });
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse">
          <div className="h-8 bg-foreground/20 rounded mb-4"></div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div className="h-10 bg-foreground/20 rounded"></div>
              <div className="space-y-2">
                <div className="h-6 bg-foreground/20 rounded"></div>
                <div className="h-6 bg-foreground/20 rounded"></div>
              </div>
            </div>
            <div className="space-y-4">
              <div className="h-6 bg-foreground/20 rounded"></div>
              <div className="h-24 bg-foreground/20 rounded"></div>
            </div>
          </div>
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
      
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="space-y-4">
          {isAddingService && (
            <Card className="bg-white/60 rounded-2xl p-4">
              <h4 className="font-display text-lg text-foreground mb-4">Add New Service</h4>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="service_name" className="text-sm font-medium text-foreground">Service Name</Label>
                  <Input
                    id="service_name"
                    value={newService.name}
                    onChange={(e) => setNewService(prev => ({ ...prev, name: e.target.value }))}
                    placeholder="e.g., Knotless Braids"
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label htmlFor="service_description" className="text-sm font-medium text-foreground">Description</Label>
                  <Textarea
                    id="service_description"
                    value={newService.description}
                    onChange={(e) => setNewService(prev => ({ ...prev, description: e.target.value }))}
                    placeholder="Describe your service..."
                    className="mt-1"
                    rows={3}
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label htmlFor="service_price" className="text-sm font-medium text-foreground">Price (€)</Label>
                    <Input
                      id="service_price"
                      type="number"
                      value={newService.price}
                      onChange={(e) => setNewService(prev => ({ ...prev, price: parseFloat(e.target.value) || 0 }))}
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <Label htmlFor="service_duration" className="text-sm font-medium text-foreground">Duration (hours)</Label>
                    <Input
                      id="service_duration"
                      type="number"
                      value={newService.duration}
                      onChange={(e) => setNewService(prev => ({ ...prev, duration: parseFloat(e.target.value) || 0 }))}
                      className="mt-1"
                    />
                  </div>
                </div>
                <div>
                  <Label htmlFor="service_category" className="text-sm font-medium text-foreground">Category</Label>
                  <Select value={newService.category} onValueChange={(value) => setNewService(prev => ({ ...prev, category: value }))}>
                    <SelectTrigger className="mt-1">
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="braids">Braids & Protective Styles</SelectItem>
                      <SelectItem value="wigs">Wig & Weave Installation</SelectItem>
                      <SelectItem value="natural">Natural Hair Care & Styling</SelectItem>
                      <SelectItem value="locs">Locs</SelectItem>
                      <SelectItem value="coloring">Coloring & Treatments</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex gap-2">
                  <Button 
                    onClick={handleAddService}
                    disabled={createService.isPending}
                    className="bg-[#6B3F1D] text-white hover:bg-[#6B3F1D]/90"
                  >
                    {createService.isPending ? 'Adding...' : 'Add Service'}
                  </Button>
                  <Button 
                    variant="outline" 
                    onClick={() => setIsAddingService(false)}
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            </Card>
          )}
        </div>
        
        <div>
          <h4 className="font-display text-lg text-foreground mb-4">Your Services</h4>
          <div className="space-y-4">
            {services && services.length > 0 ? (
              services.map((service) => (
                <Card key={service.id} className="bg-white/60 rounded-2xl">
                  <CardContent className="p-4">
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <h5 className="font-display text-lg text-foreground">{service.name}</h5>
                        <p className="text-sm text-foreground/80">{service.description}</p>
                        <div className="flex gap-2 mt-2">
                          <Button 
                            variant="outline" 
                            size="sm"
                            onClick={() => {
                              // TODO: Implement edit functionality
                            }}
                          >
                            Edit
                          </Button>
                          <Button 
                            variant="outline" 
                            size="sm" 
                            className="text-red-600"
                            onClick={() => deleteService.mutate(service.id)}
                          >
                            Delete
                          </Button>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-medium text-foreground">€{service.price}</p>
                        <p className="text-xs text-foreground/60">{service.duration} hrs</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            ) : (
              <Card className="bg-white/60 rounded-2xl">
                <CardContent className="p-6">
                  <div className="text-center py-8">
                    <Briefcase className="h-12 w-12 text-foreground/40 mx-auto mb-4" />
                    <p className="text-foreground/60">No services added yet</p>
                    <p className="text-foreground/60 text-sm">Add your first service to get started</p>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
const BusinessHoursTab = () => (
  <div className="space-y-6">
    <h3 className="font-display text-2xl text-foreground">Business Hours</h3>
    
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <Card className="bg-white/60 rounded-2xl">
        <CardContent className="p-6">
          <h4 className="font-display text-lg text-foreground mb-4">Business Hours</h4>
          <div className="space-y-4">
            {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'].map((day) => (
              <div key={day} className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Switch defaultChecked className="data-[state=checked]:bg-[#6B3F1D]" />
                  <span className="text-sm text-foreground">{day}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm text-foreground/80">From</span>
                  <Input value="10:00am" className="w-24 h-8 text-xs" />
                  <span className="text-sm text-foreground/80">To</span>
                  <Input value="7:00pm" className="w-24 h-8 text-xs" />
                </div>
              </div>
            ))}
            {['Saturday', 'Sunday'].map((day) => (
              <div key={day} className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Switch className="data-[state=checked]:bg-[#6B3F1D]" />
                  <span className="text-sm text-foreground">{day}</span>
                </div>
                <span className="text-sm text-foreground/60">Closed</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
      
      <Card className="bg-white/60 rounded-2xl">
        <CardContent className="p-6">
          <h4 className="font-display text-lg text-foreground mb-4">Business Hours</h4>
          <div className="space-y-2 text-sm">
            <p className="text-foreground">Monday: 10:00 AM – 7:00 PM</p>
            <p className="text-foreground">Tuesday: 10:00 AM – 7:00 PM</p>
            <p className="text-foreground">Wednesday: 10:00 AM – 7:00 PM</p>
            <p className="text-foreground">Thursday: 10:00 AM – 7:00 PM</p>
            <p className="text-foreground">Friday: 10:00 AM – 7:00 PM</p>
            <p className="text-foreground/60">Saturday: Closed</p>
            <p className="text-foreground/60">Sunday: Closed</p>
          </div>
        </CardContent>
      </Card>
    </div>
    
    <div className="space-y-4">
      <h4 className="font-display text-lg text-foreground">Outside business hours</h4>
      <p className="text-sm text-foreground/80">
        Set your availability for times outside regular business hours. This lets clients request appointments earlier in the morning, later in the evening, or on special days when you're not usually open.
      </p>
      <Button variant="outline" className="bg-[#6B3F1D]/10 text-[#6B3F1D] border-[#6B3F1D]/30 hover:bg-[#6B3F1D]/20">
        Set Up
      </Button>
    </div>
  </div>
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
  <div className="space-y-6">
    <div className="flex justify-between items-center">
      <h3 className="font-display text-2xl text-foreground">Gallery</h3>
      <Button variant="outline" className="bg-[#6B3F1D]/10 text-[#6B3F1D] border-[#6B3F1D]/30 hover:bg-[#6B3F1D]/20">
                <Upload className="mr-2 h-4 w-4" />
                Upload a photo
            </Button>
        </div>
    
    <Card className="bg-white/60 rounded-2xl shadow-soft">
      <CardContent className="p-6">
        <h4 className="font-display text-lg text-foreground mb-4">Your Gallery</h4>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {galleryImages.length > 0 ? (
            galleryImages.map((image, index) => (
          <GalleryImage key={index} src={image} onRemove={() => console.log('remove image')} />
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
