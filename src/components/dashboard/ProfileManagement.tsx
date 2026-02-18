import { logger } from '@/utils/logger';

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { 
  Edit3, 
  Save, 
  X, 
  Upload, 
  MapPin, 
  Instagram, 
  Facebook, 
  Globe,
  Camera,
  Image as ImageIcon
} from 'lucide-react';
import { StylistWithProfileData } from '@/lib/simple-directus-api';
import { useToastSimple } from '@/hooks/use-toast-simple';
import { LocationPicker } from '@/components/dashboard/LocationPicker';

interface ProfileManagementProps {
  stylistData: StylistWithProfileData;
  onUpdate: (data: StylistWithProfileData) => void;
}

export const ProfileManagement: React.FC<ProfileManagementProps> = ({ stylistData, onUpdate }) => {
  const { showSuccess, showError } = useToastSimple();
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    business_name: stylistData.stylist.business_name || '',
    stylist_name: stylistData.stylist.stylist_name || '',
    bio: stylistData.stylist.bio || '',
    business_address: stylistData.stylist.business_address || '',
    business_phone: stylistData.stylist.business_phone || '',
    business_email: stylistData.stylist.business_email || '',
    social_instagram: stylistData.stylist.social_instagram || '',
    social_facebook: stylistData.stylist.social_facebook || '',
    social_website: stylistData.stylist.social_website || '',
    headline: stylistData.stylist.headline || '',
  });

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSave = async () => {
    try {
      setLoading(true);
      
      // Update stylist profile
      const response = await fetch(`${import.meta.env.VITE_DIRECTUS_URL}/items/stylist_profiles/${stylistData.stylist.id}`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${import.meta.env.VITE_DIRECTUS_TOKEN}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      if (response.ok) {
        const updatedData = await response.json();
        onUpdate({
          ...stylistData,
          stylist: { ...stylistData.stylist, ...updatedData.data }
        });
        
        showSuccess("Profile Updated", "Your profile has been updated successfully");
        setIsEditing(false);
      } else {
        const errorData = await response.json().catch(() => ({}));
        const errorMessage = errorData.error || errorData.message || 'Failed to update profile';
        throw new Error(errorMessage);
      }
    } catch (error) {
      logger.error('Error updating profile:', error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
      showError("Update Failed", `Failed to update profile: ${errorMessage}`);
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    setFormData({
      business_name: stylistData.stylist.business_name || '',
      stylist_name: stylistData.stylist.stylist_name || '',
      bio: stylistData.stylist.bio || '',
      business_address: stylistData.stylist.business_address || '',
      business_phone: stylistData.stylist.business_phone || '',
      business_email: stylistData.stylist.business_email || '',
      social_instagram: stylistData.stylist.social_instagram || '',
      social_facebook: stylistData.stylist.social_facebook || '',
      social_website: stylistData.stylist.social_website || '',
      headline: stylistData.stylist.headline || '',
    });
    setIsEditing(false);
  };

  return (
    <div className="space-y-6">
      {/* Profile Overview */}
      <Card className="bg-background border-strandly-brown/30 shadow-warm">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
          <CardTitle className="text-2xl font-display font-bold text-foreground">
            Profile Management
          </CardTitle>
          <div className="flex items-center space-x-2">
            {!isEditing ? (
              <Button
                onClick={() => setIsEditing(true)}
                variant="hero-outline"
                size="sm"
                className="flex items-center space-x-2"
              >
                <Edit3 className="w-4 h-4" />
                <span className="hidden sm:inline">Edit Profile</span>
              </Button>
            ) : (
              <div className="flex items-center space-x-2">
                <Button
                  onClick={handleSave}
                  variant="hero"
                  size="sm"
                  disabled={loading}
                  className="flex items-center space-x-2"
                >
                  <Save className="w-4 h-4" />
                  <span className="hidden sm:inline">Save</span>
                </Button>
                <Button
                  onClick={handleCancel}
                  variant="outline"
                  size="sm"
                  className="flex items-center space-x-2"
                >
                  <X className="w-4 h-4" />
                  <span className="hidden sm:inline">Cancel</span>
                </Button>
              </div>
            )}
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Profile Image Section */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center space-y-4 sm:space-y-0 sm:space-x-6">
            <div className="relative">
              <div className="w-24 h-24 rounded-full bg-muted flex items-center justify-center overflow-hidden">
                {stylistData.stylist.stylist_profile_picture_url ? (
                  <img
                    src={stylistData.stylist.stylist_profile_picture_url}
                    alt="Profile"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <Camera className="w-8 h-8 text-muted-foreground" />
                )}
              </div>
              {isEditing && (
                <Button
                  variant="outline"
                  size="sm"
                  className="absolute -bottom-2 -right-2 w-8 h-8 rounded-full p-0"
                >
                  <Upload className="w-4 h-4" />
                </Button>
              )}
            </div>
            <div className="flex-1">
              <h3 className="text-xl font-display font-semibold text-foreground">
                {stylistData.stylist.business_name || stylistData.profile.first_name}
              </h3>
              <p className="text-muted-foreground">
                {stylistData.stylist.headline || 'Professional Hair Stylist'}
              </p>
              <div className="flex items-center space-x-2 mt-2">
                <Badge variant="secondary" className="text-xs">
                  {stylistData.stylist.years_experience || 0} years experience
                </Badge>
                <Badge variant="secondary" className="text-xs">
                  ⭐ {stylistData.stylist.ratings ? stylistData.stylist.ratings.toFixed(1) : 'N/A'}
                </Badge>
              </div>
            </div>
          </div>

          {/* Basic Information */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
            <div className="space-y-2">
              <Label htmlFor="business_name" className="text-sm font-medium text-foreground">
                Business Name
              </Label>
              {isEditing ? (
                <Input
                  id="business_name"
                  value={formData.business_name}
                  onChange={(e) => handleInputChange('business_name', e.target.value)}
                  placeholder="Enter business name"
                  className="bg-warm-beige border-strandly-brown/30 focus:border-strandly-brown focus:ring-strandly-brown"
                />
              ) : (
                <p className="text-muted-foreground p-2 bg-warm-beige rounded-md">
                  {stylistData.stylist.business_name || 'Not set'}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="stylist_name" className="text-sm font-medium text-foreground">
                Stylist Name
              </Label>
              {isEditing ? (
                <Input
                  id="stylist_name"
                  value={formData.stylist_name}
                  onChange={(e) => handleInputChange('stylist_name', e.target.value)}
                  placeholder="Enter stylist name"
                  className="bg-warm-beige border-strandly-brown/30 focus:border-strandly-brown focus:ring-strandly-brown"
                />
              ) : (
                <p className="text-muted-foreground p-2 bg-warm-beige rounded-md">
                  {stylistData.stylist.stylist_name || 'Not set'}
                </p>
              )}
            </div>
          </div>

          {/* Bio */}
          <div className="space-y-2">
            <Label htmlFor="bio" className="text-sm font-medium text-foreground">
              Bio
            </Label>
            {isEditing ? (
              <Textarea
                id="bio"
                value={formData.bio}
                onChange={(e) => handleInputChange('bio', e.target.value)}
                placeholder="Tell clients about yourself and your expertise..."
                rows={4}
                className="bg-warm-beige border-strandly-brown/30 focus:border-strandly-brown focus:ring-strandly-brown"
              />
            ) : (
              <p className="text-muted-foreground p-3 bg-warm-beige rounded-md min-h-[100px]">
                {stylistData.stylist.bio || 'No bio added yet'}
              </p>
            )}
          </div>

          {/* Contact Information */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
            {isEditing ? (
              <LocationPicker
                value={formData.business_address}
                onChange={(value) => handleInputChange('business_address', value)}
                placeholder="Enter your business location"
                required
                onLocationSelect={(location) => {
                  logger.debug('Location selected:', location);
                  // You can store additional location data here if needed
                }}
              />
            ) : (
              <div className="space-y-2">
                <Label className="text-sm font-medium text-foreground flex items-center space-x-2">
                  <MapPin className="w-4 h-4" />
                  <span>Business Address</span>
                </Label>
                <p className="text-muted-foreground p-2 bg-warm-beige rounded-md">
                  {stylistData.stylist.business_address || 'Not set'}
                </p>
              </div>
            )}

          </div>

          {/* Social Media Links */}
          <div className="space-y-4">
            <h4 className="text-lg font-display font-semibold text-foreground">Social Media Links</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="social_instagram" className="text-sm font-medium text-foreground flex items-center space-x-2">
                  <Instagram className="w-4 h-4" />
                  <span>Instagram</span>
                </Label>
                {isEditing ? (
                  <Input
                    id="social_instagram"
                    value={formData.social_instagram}
                    onChange={(e) => handleInputChange('social_instagram', e.target.value)}
                    placeholder="@username"
                    className="bg-warm-beige border-strandly-brown/30 focus:border-strandly-brown focus:ring-strandly-brown"
                  />
                ) : (
                  <p className="text-muted-foreground p-2 bg-warm-beige rounded-md">
                    {stylistData.stylist.social_instagram || 'Not set'}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="social_facebook" className="text-sm font-medium text-foreground flex items-center space-x-2">
                  <Facebook className="w-4 h-4" />
                  <span>Facebook</span>
                </Label>
                {isEditing ? (
                  <Input
                    id="social_facebook"
                    value={formData.social_facebook}
                    onChange={(e) => handleInputChange('social_facebook', e.target.value)}
                    placeholder="Facebook page URL"
                    className="bg-warm-beige border-strandly-brown/30 focus:border-strandly-brown focus:ring-strandly-brown"
                  />
                ) : (
                  <p className="text-muted-foreground p-2 bg-warm-beige rounded-md">
                    {stylistData.stylist.social_facebook || 'Not set'}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="social_website" className="text-sm font-medium text-foreground flex items-center space-x-2">
                  <Globe className="w-4 h-4" />
                  <span>Website</span>
                </Label>
                {isEditing ? (
                  <Input
                    id="social_website"
                    value={formData.social_website}
                    onChange={(e) => handleInputChange('social_website', e.target.value)}
                    placeholder="Website URL"
                    className="bg-warm-beige border-strandly-brown/30 focus:border-strandly-brown focus:ring-strandly-brown"
                  />
                ) : (
                  <p className="text-muted-foreground p-2 bg-warm-beige rounded-md">
                    {stylistData.stylist.social_website || 'Not set'}
                  </p>
                )}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Portfolio Management */}
      <Card className="bg-background border-strandly-brown/30 shadow-warm">
        <CardHeader>
          <CardTitle className="text-xl font-display font-semibold text-foreground flex items-center space-x-2">
            <ImageIcon className="w-5 h-5" />
            <span>Portfolio Images</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {stylistData.stylist.portfolio && stylistData.stylist.portfolio.length > 0 && (
                stylistData.stylist.portfolio.map((image: any, index: number) => (
                  <div key={index} className="relative group">
                    <div className="aspect-square rounded-lg overflow-hidden bg-muted border border-strandly-brown/10">
                      <img
                        src={image.url || `${import.meta.env.VITE_DIRECTUS_URL}/assets/${image.directus_files_id}`}
                        alt={`Portfolio ${index + 1}`}
                        className="w-full h-full object-cover transition-transform group-hover:scale-105"
                      />
                    </div>
                    <Button
                      variant="destructive"
                      size="icon"
                      className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity w-8 h-8 p-0"
                      onClick={() => logger.debug('Delete not implemented in this component view')}
                    >
                      <X className="w-4 h-4" />
                    </Button>
                  </div>
                ))
              )}

              {/* Add More Button (Persistent) */}
              {stylistData.stylist.portfolio && stylistData.stylist.portfolio.length > 0 && (
                <button
                  type="button"
                  onClick={() => logger.debug('Upload triggered')}
                  className="aspect-square rounded-lg border-2 border-dashed border-strandly-brown/40 hover:border-strandly-brown/60 hover:bg-strandly-brown/5 transition-all flex flex-col items-center justify-center p-4 group"
                >
                  <div className="w-10 h-10 rounded-full bg-strandly-brown/10 flex items-center justify-center mb-2 group-hover:bg-strandly-brown/20 transition-colors">
                    <Upload className="w-5 h-5 text-strandly-brown/60 group-hover:text-strandly-brown/80" />
                  </div>
                  <span className="text-xs font-medium text-strandly-brown/60 group-hover:text-strandly-brown/80 text-center">
                    Add Photos
                  </span>
                </button>
              )}
            </div>

            {/* Empty State */}
            {(!stylistData.stylist.portfolio || stylistData.stylist.portfolio.length === 0) && (
              <div className="text-center py-12 bg-strandly-brown/5 rounded-xl border-2 border-dashed border-strandly-brown/20">
                <ImageIcon className="w-16 h-16 text-strandly-brown/20 mx-auto mb-4" />
                <h3 className="text-lg font-display text-strandly-brown/60">No portfolio images yet</h3>
                <p className="text-sm text-muted-foreground mb-6">Showcase your work to help clients book with confidence.</p>
                <Button variant="hero" size="default" className="shadow-md">
                  <Upload className="w-4 h-4 mr-2" />
                  Upload Your First Images
                </Button>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
