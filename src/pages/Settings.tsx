import { logger } from '@/utils/logger';

import { useState, useEffect } from "react";
import { useUser } from "@clerk/clerk-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { 
  User, 
  Bell, 
  Shield, 
  Save,
  Upload,
  Trash2
} from "lucide-react";

export default function Settings() {
  const { user } = useUser();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState("profile");
  const [isLoading, _setIsLoading] = useState(false);

  // Fetch user profile data from Directus
  const { data: profileData, isLoading: profileLoading } = useQuery({
    queryKey: ['user-profile', user?.id],
    queryFn: async () => {
      if (!user?.id) return null;
      
      // For now, return null since we need to implement proper user ID mapping
      return null;
    },
    enabled: !!user?.id
  });

  // Form states
  const [formData, setFormData] = useState({
    firstName: user?.firstName || "",
    lastName: user?.lastName || "",
    email: user?.primaryEmailAddress?.emailAddress || "",
    phone: "",
    bio: "",
    location: "",
    website: "",
    instagram: "",
    twitter: ""
  });

  // Update form data when profile data loads
  useEffect(() => {
    if (profileData && typeof profileData === 'object') {
      setFormData({
        firstName: (profileData as any).first_name || user?.firstName || "",
        lastName: (profileData as any).last_name || user?.lastName || "",
        email: (profileData as any).email || user?.primaryEmailAddress?.emailAddress || "",
        phone: (profileData as any).phone || "",
        bio: (profileData as any).bio || "",
        location: (profileData as any).location || "",
        website: (profileData as any).website || "",
        instagram: (profileData as any).instagram || "",
        twitter: (profileData as any).twitter || ""
      });
    }
  }, [profileData, user]);

  const [notificationSettings, setNotificationSettings] = useState({
    emailNotifications: true,
    smsNotifications: false,
    bookingReminders: true,
    marketingEmails: false,
    newBookings: true,
    cancellations: true,
    reviews: true
  });

  const [privacySettings, setPrivacySettings] = useState({
    profileVisibility: "public",
    showEmail: false,
    showPhone: false,
    showLocation: true,
    allowDirectMessages: true,
    dataSharing: false
  });

  // Mutation for updating profile
  const updateProfileMutation = useMutation({
    mutationFn: async (data: any) => {
      if (!user?.id) {
        throw new Error('User not found');
      }
      
      // For now, just show success since we need to implement proper profile update
      logger.debug('Profile update data:', data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user-profile', user?.id] });
      toast.success('Profile updated successfully');
    },
    onError: (error: any) => {
      toast.error(`Failed to update profile: ${error.message}`);
    },
  });

  const handleSave = (section: string) => {
    logger.debug(`Saving ${section}...`);
    if (section === 'profile') {
      updateProfileMutation.mutate({
        first_name: formData.firstName,
        last_name: formData.lastName,
        email: formData.email,
        phone: formData.phone,
        bio: formData.bio,
        location: formData.location,
        website: formData.website,
        instagram: formData.instagram,
        twitter: formData.twitter,
      });
    }
  };

  const getInitials = (firstName: string, lastName: string) => {
    return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 sm:px-6 md:px-8 lg:px-12 xl:px-16 py-8 sm:py-12 md:py-16 lg:py-20">
        {/* Header */}
        <div className="mb-8 sm:mb-12">
          <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-display font-bold text-foreground mb-4">
            Settings
          </h1>
          <p className="text-base md:text-lg lg:text-xl font-body text-foreground/80">
            Manage your account settings and preferences
          </p>
        </div>

        {/* Loading State */}
        {profileLoading && (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-strandly-brown"></div>
            <span className="ml-3 text-foreground font-body">Loading profile...</span>
          </div>
        )}

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-1 sm:grid-cols-3 mb-8">
            <TabsTrigger value="profile" className="font-body">
              <User className="h-4 w-4 mr-2" />
              Profile
            </TabsTrigger>
            <TabsTrigger value="notifications" className="font-body">
              <Bell className="h-4 w-4 mr-2" />
              Notifications
            </TabsTrigger>
            <TabsTrigger value="privacy" className="font-body">
              <Shield className="h-4 w-4 mr-2" />
              Privacy
            </TabsTrigger>
          </TabsList>

          {/* Profile Settings */}
          <TabsContent value="profile" className="space-y-6">
            <Card className="border-strandly-brown/30 shadow-soft">
              <CardHeader>
                <CardTitle className="text-xl font-display font-semibold text-foreground">
                  Profile Information
                </CardTitle>
                <CardDescription className="font-body text-foreground/70">
                  Update your personal information and profile details
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Google Calendar Integration */}
                <div className="space-y-4">
                  <h3 className="text-lg font-display font-semibold text-foreground">Calendar Integration</h3>
                  <p className="text-sm text-foreground/70 font-body mb-2">Sync your bookings automatically to Google Calendar.</p>
                  <Button
                    variant="secondary"
                    onClick={async () => {
                      try {
                        const res = await fetch(`/api/google/oauth/url?profileId=${user?.id}&returnTo=/settings`);
                        const { url } = await res.json();
                        window.open(url, '_blank', 'width=500,height=700');
                      } catch (err) {
                        toast.error('Failed to start Google OAuth');
                      }
                    }}
                    className="font-body"
                  >
                    Connect Google Calendar
                  </Button>
                </div>

                {/* Profile Picture */}
                <div className="flex items-center gap-6">
                  <Avatar className="h-20 w-20 ring-2 ring-[#6B3F1D]/20">
                    <AvatarImage src={user?.imageUrl} alt={`${user?.firstName} ${user?.lastName}`} />
                    <AvatarFallback className="text-lg font-semibold bg-strandly-brown text-white">
                      {getInitials(user?.firstName || "", user?.lastName || "")}
                    </AvatarFallback>
                  </Avatar>
                  <div className="space-y-2">
                    <Button variant="outline" size="sm" className="font-body">
                      <Upload className="h-4 w-4 mr-2" />
                      Upload Photo
                    </Button>
                    <Button variant="ghost" size="sm" className="font-body text-red-600 hover:text-red-700">
                      <Trash2 className="h-4 w-4 mr-2" />
                      Remove Photo
                    </Button>
                  </div>
                </div>

                {/* Basic Information */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
                  <div className="space-y-2">
                    <Label htmlFor="firstName" className="text-sm font-medium text-foreground font-body">
                      First Name
                    </Label>
                    <Input
                      id="firstName"
                      value={formData.firstName}
                      onChange={(e) => setFormData({...formData, firstName: e.target.value})}
                      className="bg-warm-beige border-strandly-brown/30 focus:border-strandly-brown focus:ring-strandly-brown"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="lastName" className="text-sm font-medium text-foreground font-body">
                      Last Name
                    </Label>
                    <Input
                      id="lastName"
                      value={formData.lastName}
                      onChange={(e) => setFormData({...formData, lastName: e.target.value})}
                      className="bg-warm-beige border-strandly-brown/30 focus:border-strandly-brown focus:ring-strandly-brown"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="email" className="text-sm font-medium text-foreground font-body">
                    Email Address
                  </Label>
                  <Input
                    id="email"
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({...formData, email: e.target.value})}
                    className="bg-warm-beige border-strandly-brown/30 focus:border-strandly-brown focus:ring-strandly-brown"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="phone" className="text-sm font-medium text-foreground font-body">
                    Phone Number
                  </Label>
                  <Input
                    id="phone"
                    type="tel"
                    value={formData.phone}
                    onChange={(e) => setFormData({...formData, phone: e.target.value})}
                    className="bg-warm-beige border-strandly-brown/30 focus:border-strandly-brown focus:ring-strandly-brown"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="bio" className="text-sm font-medium text-foreground font-body">
                    Bio
                  </Label>
                  <textarea
                    id="bio"
                    value={formData.bio}
                    onChange={(e) => setFormData({...formData, bio: e.target.value})}
                    rows={4}
                    className="w-full px-3 py-2 border border-strandly-brown/30 rounded-lg bg-warm-beige text-foreground placeholder-foreground/60 focus:border-strandly-brown focus:ring-strandly-brown focus:ring-2 focus:ring-opacity-20 transition-all duration-200 font-body"
                    placeholder="Tell us about yourself..."
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="location" className="text-sm font-medium text-foreground font-body">
                    Location
                  </Label>
                  <Input
                    id="location"
                    value={formData.location}
                    onChange={(e) => setFormData({...formData, location: e.target.value})}
                    className="bg-warm-beige border-strandly-brown/30 focus:border-strandly-brown focus:ring-strandly-brown"
                  />
                </div>

                {/* Social Links */}
                <div className="space-y-4">
                  <h3 className="text-lg font-display font-semibold text-foreground">Social Links</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
                    <div className="space-y-2">
                      <Label htmlFor="website" className="text-sm font-medium text-foreground font-body">
                        Website
                      </Label>
                      <Input
                        id="website"
                        type="url"
                        value={formData.website}
                        onChange={(e) => setFormData({...formData, website: e.target.value})}
                        className="bg-warm-beige border-strandly-brown/30 focus:border-strandly-brown focus:ring-strandly-brown"
                        placeholder="https://yourwebsite.com"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="instagram" className="text-sm font-medium text-foreground font-body">
                        Instagram
                      </Label>
                      <Input
                        id="instagram"
                        value={formData.instagram}
                        onChange={(e) => setFormData({...formData, instagram: e.target.value})}
                        className="bg-warm-beige border-strandly-brown/30 focus:border-strandly-brown focus:ring-strandly-brown"
                        placeholder="@yourusername"
                      />
                    </div>
                  </div>
                </div>

                <div className="flex justify-end">
                  <Button 
                    onClick={() => handleSave('profile')} 
                    disabled={isLoading}
                    className="font-body"
                  >
                    <Save className="h-4 w-4 mr-2" />
                    {isLoading ? "Saving..." : "Save Changes"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Notification Settings */}
          <TabsContent value="notifications" className="space-y-6">
            <Card className="border-strandly-brown/30 shadow-soft">
              <CardHeader>
                <CardTitle className="text-xl font-display font-semibold text-foreground">
                  Notification Preferences
                </CardTitle>
                <CardDescription className="font-body text-foreground/70">
                  Choose how you want to be notified about updates and activities
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="space-y-1">
                      <Label className="text-sm font-medium text-foreground font-body">
                        Email Notifications
                      </Label>
                      <p className="text-xs text-foreground/60 font-body">
                        Receive notifications via email
                      </p>
                    </div>
                    <Switch
                      checked={notificationSettings.emailNotifications}
                      onCheckedChange={(checked) => 
                        setNotificationSettings({...notificationSettings, emailNotifications: checked})
                      }
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="space-y-1">
                      <Label className="text-sm font-medium text-foreground font-body">
                        SMS Notifications
                      </Label>
                      <p className="text-xs text-foreground/60 font-body">
                        Receive notifications via SMS
                      </p>
                    </div>
                    <Switch
                      checked={notificationSettings.smsNotifications}
                      onCheckedChange={(checked) => 
                        setNotificationSettings({...notificationSettings, smsNotifications: checked})
                      }
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="space-y-1">
                      <Label className="text-sm font-medium text-foreground font-body">
                        Booking Reminders
                      </Label>
                      <p className="text-xs text-foreground/60 font-body">
                        Get reminded about upcoming appointments
                      </p>
                    </div>
                    <Switch
                      checked={notificationSettings.bookingReminders}
                      onCheckedChange={(checked) => 
                        setNotificationSettings({...notificationSettings, bookingReminders: checked})
                      }
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="space-y-1">
                      <Label className="text-sm font-medium text-foreground font-body">
                        New Bookings
                      </Label>
                      <p className="text-xs text-foreground/60 font-body">
                        Get notified when you receive new bookings
                      </p>
                    </div>
                    <Switch
                      checked={notificationSettings.newBookings}
                      onCheckedChange={(checked) => 
                        setNotificationSettings({...notificationSettings, newBookings: checked})
                      }
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="space-y-1">
                      <Label className="text-sm font-medium text-foreground font-body">
                        Cancellations
                      </Label>
                      <p className="text-xs text-foreground/60 font-body">
                        Get notified about booking cancellations
                      </p>
                    </div>
                    <Switch
                      checked={notificationSettings.cancellations}
                      onCheckedChange={(checked) => 
                        setNotificationSettings({...notificationSettings, cancellations: checked})
                      }
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="space-y-1">
                      <Label className="text-sm font-medium text-foreground font-body">
                        Reviews
                      </Label>
                      <p className="text-xs text-foreground/60 font-body">
                        Get notified when you receive new reviews
                      </p>
                    </div>
                    <Switch
                      checked={notificationSettings.reviews}
                      onCheckedChange={(checked) => 
                        setNotificationSettings({...notificationSettings, reviews: checked})
                      }
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="space-y-1">
                      <Label className="text-sm font-medium text-foreground font-body">
                        Marketing Emails
                      </Label>
                      <p className="text-xs text-foreground/60 font-body">
                        Receive promotional content and updates
                      </p>
                    </div>
                    <Switch
                      checked={notificationSettings.marketingEmails}
                      onCheckedChange={(checked) => 
                        setNotificationSettings({...notificationSettings, marketingEmails: checked})
                      }
                    />
                  </div>
                </div>

                <div className="flex justify-end">
                  <Button 
                    onClick={() => handleSave('notifications')} 
                    disabled={isLoading}
                    className="font-body"
                  >
                    <Save className="h-4 w-4 mr-2" />
                    {isLoading ? "Saving..." : "Save Changes"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Privacy Settings */}
          <TabsContent value="privacy" className="space-y-6">
            <Card className="border-strandly-brown/30 shadow-soft">
              <CardHeader>
                <CardTitle className="text-xl font-display font-semibold text-foreground">
                  Privacy & Security
                </CardTitle>
                <CardDescription className="font-body text-foreground/70">
                  Control your privacy settings and data sharing preferences
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label className="text-sm font-medium text-foreground font-body">
                      Profile Visibility
                    </Label>
                    <select
                      value={privacySettings.profileVisibility}
                      onChange={(e) => setPrivacySettings({...privacySettings, profileVisibility: e.target.value})}
                      className="w-full px-3 py-2 border border-strandly-brown/30 rounded-lg bg-warm-beige text-foreground focus:border-strandly-brown focus:ring-strandly-brown focus:ring-2 focus:ring-opacity-20 transition-all duration-200 font-body"
                    >
                      <option value="public">Public</option>
                      <option value="stylists">Stylists Only</option>
                      <option value="private">Private</option>
                    </select>
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="space-y-1">
                      <Label className="text-sm font-medium text-foreground font-body">
                        Show Email Address
                      </Label>
                      <p className="text-xs text-foreground/60 font-body">
                        Allow others to see your email address
                      </p>
                    </div>
                    <Switch
                      checked={privacySettings.showEmail}
                      onCheckedChange={(checked) => 
                        setPrivacySettings({...privacySettings, showEmail: checked})
                      }
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="space-y-1">
                      <Label className="text-sm font-medium text-foreground font-body">
                        Show Phone Number
                      </Label>
                      <p className="text-xs text-foreground/60 font-body">
                        Allow others to see your phone number
                      </p>
                    </div>
                    <Switch
                      checked={privacySettings.showPhone}
                      onCheckedChange={(checked) => 
                        setPrivacySettings({...privacySettings, showPhone: checked})
                      }
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="space-y-1">
                      <Label className="text-sm font-medium text-foreground font-body">
                        Show Location
                      </Label>
                      <p className="text-xs text-foreground/60 font-body">
                        Allow others to see your location
                      </p>
                    </div>
                    <Switch
                      checked={privacySettings.showLocation}
                      onCheckedChange={(checked) => 
                        setPrivacySettings({...privacySettings, showLocation: checked})
                      }
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="space-y-1">
                      <Label className="text-sm font-medium text-foreground font-body">
                        Allow Direct Messages
                      </Label>
                      <p className="text-xs text-foreground/60 font-body">
                        Allow other users to send you direct messages
                      </p>
                    </div>
                    <Switch
                      checked={privacySettings.allowDirectMessages}
                      onCheckedChange={(checked) => 
                        setPrivacySettings({...privacySettings, allowDirectMessages: checked})
                      }
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="space-y-1">
                      <Label className="text-sm font-medium text-foreground font-body">
                        Data Sharing
                      </Label>
                      <p className="text-xs text-foreground/60 font-body">
                        Allow anonymized data to be used for platform improvements
                      </p>
                    </div>
                    <Switch
                      checked={privacySettings.dataSharing}
                      onCheckedChange={(checked) => 
                        setPrivacySettings({...privacySettings, dataSharing: checked})
                      }
                    />
                  </div>
                </div>

                <div className="flex justify-end">
                  <Button 
                    onClick={() => handleSave('privacy')} 
                    disabled={isLoading}
                    className="font-body"
                  >
                    <Save className="h-4 w-4 mr-2" />
                    {isLoading ? "Saving..." : "Save Changes"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}