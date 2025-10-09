import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  User, 
  Mail, 
  Phone, 
  Lock, 
  Bell, 
  Shield, 
  CreditCard,
  Globe,
  Eye,
  EyeOff,
  Save,
  Edit,
  X,
  AlertTriangle,
  CheckCircle
} from 'lucide-react';
import { useStylistData } from '@/hooks/useStylistData';
import { useToastSimple } from '@/hooks/use-toast-simple';
import { simpleDirectusApi } from '@/lib/simple-directus-api';

const AccountSettings: React.FC = () => {
  const { stylistData, updateStylistData } = useStylistData();
  const { showSuccess, showError } = useToastSimple();
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [activeTab, setActiveTab] = useState('profile');

  const [formData, setFormData] = useState({
    // Profile Information
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    bio: '',
    
    // Business Information
    business_name: '',
    headline: '',
    website: '',
    
    // Security
    current_password: '',
    new_password: '',
    confirm_password: '',
    
    // Notifications
    email_notifications: true,
    sms_notifications: false,
    marketing_emails: true,
    booking_reminders: true,
    review_notifications: true,
    
    // Privacy
    profile_visibility: 'public',
    show_phone: true,
    show_email: false,
    show_location: true,
    
    // Payment
    payment_method: 'card',
    currency: 'EUR',
    auto_payout: false,
  });

  useEffect(() => {
    if (stylistData) {
      setFormData({
        first_name: stylistData.profile.first_name || '',
        last_name: stylistData.profile.last_name || '',
        email: stylistData.profile.user_id || '', // This would be the email from user data
        phone: stylistData.profile.phone_number || '',
        bio: stylistData.stylist.bio || '',
        business_name: stylistData.stylist.business_name || '',
        headline: stylistData.stylist.headline || '',
        website: stylistData.stylist.social_website || '',
        current_password: '',
        new_password: '',
        confirm_password: '',
        email_notifications: true,
        sms_notifications: false,
        marketing_emails: true,
        booking_reminders: true,
        review_notifications: true,
        profile_visibility: 'public',
        show_phone: true,
        show_email: false,
        show_location: true,
        payment_method: 'card',
        currency: 'EUR',
        auto_payout: false,
      });
    }
  }, [stylistData]);

  const handleInputChange = (field: string, value: any) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleSave = async () => {
    setIsSaving(true);
    
    try {
      console.log('Saving profile data:', formData);
      
      // Update stylist profile
      if (stylistData?.stylist.id) {
        await simpleDirectusApi.updateStylistProfile(stylistData.stylist.id, {
          business_name: formData.business_name,
          headline: formData.headline,
          bio: formData.bio,
          social_website: formData.website,
        });
      }
      
      // Update user profile
      if (stylistData?.profile.id) {
        await simpleDirectusApi.updateUserProfile(stylistData.profile.id, {
          first_name: formData.first_name,
          last_name: formData.last_name,
          phone_number: formData.phone,
          bio: formData.bio,
        });
      }
      
      // Update the local stylist data
      if (updateStylistData) {
        await updateStylistData({
          stylist: {
            business_name: formData.business_name,
            headline: formData.headline,
            bio: formData.bio,
            social_website: formData.website,
          },
          profile: {
            first_name: formData.first_name,
            last_name: formData.last_name,
            phone_number: formData.phone,
            bio: formData.bio,
          }
        });
      }
      
      setIsEditing(false);
      showSuccess('Profile updated successfully!');
    } catch (error) {
      console.error('Failed to save profile:', error);
      showError('Failed to update profile. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancel = () => {
    setIsEditing(false);
    // Reset form data to original values
    if (stylistData) {
      setFormData({
        first_name: stylistData.profile.first_name || '',
        last_name: stylistData.profile.last_name || '',
        email: stylistData.profile.user_id || '',
        phone: stylistData.profile.phone_number || '',
        bio: stylistData.stylist.bio || '',
        business_name: stylistData.stylist.business_name || '',
        headline: stylistData.stylist.headline || '',
        website: stylistData.stylist.social_website || '',
        current_password: '',
        new_password: '',
        confirm_password: '',
        email_notifications: true,
        sms_notifications: false,
        marketing_emails: true,
        booking_reminders: true,
        review_notifications: true,
        profile_visibility: 'public',
        show_phone: true,
        show_email: false,
        show_location: true,
        payment_method: 'card',
        currency: 'EUR',
        auto_payout: false,
      });
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-display font-bold text-foreground">Account Settings</h2>
          <p className="text-muted-foreground">Manage your account preferences and settings</p>
        </div>
        <div className="flex gap-2">
          {isEditing ? (
            <>
              <Button
                onClick={handleCancel}
                variant="outline"
                disabled={isSaving}
              >
                <X className="w-4 h-4 mr-2" />
                Cancel
              </Button>
              <Button
                onClick={handleSave}
                disabled={isSaving}
                className="bg-[#6B3F1D] hover:bg-[#6B3F1D]/90 text-white"
              >
                {isSaving ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                ) : (
                  <Save className="w-4 h-4 mr-2" />
                )}
                {isSaving ? 'Saving...' : 'Save Changes'}
              </Button>
            </>
          ) : (
            <Button
              onClick={() => setIsEditing(true)}
              className="bg-[#6B3F1D] hover:bg-[#6B3F1D]/90 text-white"
            >
              <Edit className="w-4 h-4 mr-2" />
              Edit Profile
            </Button>
          )}
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="bg-[#6B3F1D]/10">
          <TabsTrigger value="profile">Profile</TabsTrigger>
          <TabsTrigger value="security">Security</TabsTrigger>
          <TabsTrigger value="notifications">Notifications</TabsTrigger>
          <TabsTrigger value="privacy">Privacy</TabsTrigger>
          <TabsTrigger value="payment">Payment</TabsTrigger>
        </TabsList>

        {/* Profile Tab */}
        <TabsContent value="profile" className="space-y-6">
          <Card className="bg-background border-[#6B3F1D]/30 shadow-warm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="w-5 h-5 text-[#6B3F1D]" />
                Personal Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="first_name">First Name</Label>
                  <Input
                    id="first_name"
                    value={formData.first_name}
                    onChange={(e) => handleInputChange('first_name', e.target.value)}
                    disabled={!isEditing}
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label htmlFor="last_name">Last Name</Label>
                  <Input
                    id="last_name"
                    value={formData.last_name}
                    onChange={(e) => handleInputChange('last_name', e.target.value)}
                    disabled={!isEditing}
                    className="mt-1"
                  />
                </div>
              </div>
              
              <div>
                <Label htmlFor="email">Email Address</Label>
                <Input
                  id="email"
                  type="email"
                  value={formData.email}
                  disabled
                  className="mt-1 bg-gray-50"
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Email cannot be changed. Contact support if needed.
                </p>
              </div>
              
              <div>
                <Label htmlFor="phone">Phone Number</Label>
                <Input
                  id="phone"
                  value={formData.phone}
                  onChange={(e) => handleInputChange('phone', e.target.value)}
                  disabled={!isEditing}
                  className="mt-1"
                />
              </div>
              
              <div>
                <Label htmlFor="bio">Bio</Label>
                <textarea
                  id="bio"
                  value={formData.bio}
                  onChange={(e) => handleInputChange('bio', e.target.value)}
                  disabled={!isEditing}
                  className="w-full mt-1 p-3 border border-[#6B3F1D]/30 rounded-lg focus:ring-2 focus:ring-[#6B3F1D] focus:border-transparent resize-none"
                  rows={4}
                  placeholder="Tell clients about yourself..."
                />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-background border-[#6B3F1D]/30 shadow-warm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Globe className="w-5 h-5 text-[#6B3F1D]" />
                Business Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="business_name">Business Name</Label>
                <Input
                  id="business_name"
                  value={formData.business_name}
                  onChange={(e) => handleInputChange('business_name', e.target.value)}
                  disabled={!isEditing}
                  className="mt-1"
                />
              </div>
              
              <div>
                <Label htmlFor="headline">Professional Headline</Label>
                <Input
                  id="headline"
                  value={formData.headline}
                  onChange={(e) => handleInputChange('headline', e.target.value)}
                  disabled={!isEditing}
                  className="mt-1"
                  placeholder="e.g., Professional Hair Stylist"
                />
              </div>
              
              <div>
                <Label htmlFor="website">Website</Label>
                <Input
                  id="website"
                  type="url"
                  value={formData.website}
                  onChange={(e) => handleInputChange('website', e.target.value)}
                  disabled={!isEditing}
                  className="mt-1"
                  placeholder="https://yourwebsite.com"
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Security Tab */}
        <TabsContent value="security" className="space-y-6">
          <Card className="bg-background border-[#6B3F1D]/30 shadow-warm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Lock className="w-5 h-5 text-[#6B3F1D]" />
                Change Password
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="current_password">Current Password</Label>
                <div className="relative mt-1">
                  <Input
                    id="current_password"
                    type={showPassword ? 'text' : 'password'}
                    value={formData.current_password}
                    onChange={(e) => handleInputChange('current_password', e.target.value)}
                    className="pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              
              <div>
                <Label htmlFor="new_password">New Password</Label>
                <Input
                  id="new_password"
                  type="password"
                  value={formData.new_password}
                  onChange={(e) => handleInputChange('new_password', e.target.value)}
                  className="mt-1"
                />
              </div>
              
              <div>
                <Label htmlFor="confirm_password">Confirm New Password</Label>
                <Input
                  id="confirm_password"
                  type="password"
                  value={formData.confirm_password}
                  onChange={(e) => handleInputChange('confirm_password', e.target.value)}
                  className="mt-1"
                />
              </div>
              
              <Button className="bg-[#6B3F1D] hover:bg-[#6B3F1D]/90 text-white">
                Update Password
              </Button>
            </CardContent>
          </Card>

          <Card className="bg-background border-[#6B3F1D]/30 shadow-warm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="w-5 h-5 text-[#6B3F1D]" />
                Two-Factor Authentication
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium text-foreground">Enable 2FA</p>
                  <p className="text-sm text-muted-foreground">
                    Add an extra layer of security to your account
                  </p>
                </div>
                <Switch />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Notifications Tab */}
        <TabsContent value="notifications" className="space-y-6">
          <Card className="bg-background border-[#6B3F1D]/30 shadow-warm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Bell className="w-5 h-5 text-[#6B3F1D]" />
                Notification Preferences
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-foreground">Email Notifications</p>
                    <p className="text-sm text-muted-foreground">
                      Receive notifications via email
                    </p>
                  </div>
                  <Switch
                    checked={formData.email_notifications}
                    onCheckedChange={(checked) => handleInputChange('email_notifications', checked)}
                  />
                </div>
                
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-foreground">SMS Notifications</p>
                    <p className="text-sm text-muted-foreground">
                      Receive notifications via SMS
                    </p>
                  </div>
                  <Switch
                    checked={formData.sms_notifications}
                    onCheckedChange={(checked) => handleInputChange('sms_notifications', checked)}
                  />
                </div>
                
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-foreground">Booking Reminders</p>
                    <p className="text-sm text-muted-foreground">
                      Get reminded about upcoming appointments
                    </p>
                  </div>
                  <Switch
                    checked={formData.booking_reminders}
                    onCheckedChange={(checked) => handleInputChange('booking_reminders', checked)}
                  />
                </div>
                
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-foreground">Review Notifications</p>
                    <p className="text-sm text-muted-foreground">
                      Get notified when you receive new reviews
                    </p>
                  </div>
                  <Switch
                    checked={formData.review_notifications}
                    onCheckedChange={(checked) => handleInputChange('review_notifications', checked)}
                  />
                </div>
                
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-foreground">Marketing Emails</p>
                    <p className="text-sm text-muted-foreground">
                      Receive updates about new features and tips
                    </p>
                  </div>
                  <Switch
                    checked={formData.marketing_emails}
                    onCheckedChange={(checked) => handleInputChange('marketing_emails', checked)}
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Privacy Tab */}
        <TabsContent value="privacy" className="space-y-6">
          <Card className="bg-background border-[#6B3F1D]/30 shadow-warm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Eye className="w-5 h-5 text-[#6B3F1D]" />
                Privacy Settings
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <div>
                  <Label htmlFor="profile_visibility">Profile Visibility</Label>
                  <select
                    id="profile_visibility"
                    value={formData.profile_visibility}
                    onChange={(e) => handleInputChange('profile_visibility', e.target.value)}
                    className="w-full mt-1 p-3 border border-[#6B3F1D]/30 rounded-lg focus:ring-2 focus:ring-[#6B3F1D] focus:border-transparent"
                  >
                    <option value="public">Public - Visible to everyone</option>
                    <option value="private">Private - Only visible to clients</option>
                    <option value="hidden">Hidden - Not visible in search</option>
                  </select>
                </div>
                
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium text-foreground">Show Phone Number</p>
                      <p className="text-sm text-muted-foreground">
                        Display your phone number on your profile
                      </p>
                    </div>
                    <Switch
                      checked={formData.show_phone}
                      onCheckedChange={(checked) => handleInputChange('show_phone', checked)}
                    />
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium text-foreground">Show Email Address</p>
                      <p className="text-sm text-muted-foreground">
                        Display your email address on your profile
                      </p>
                    </div>
                    <Switch
                      checked={formData.show_email}
                      onCheckedChange={(checked) => handleInputChange('show_email', checked)}
                    />
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium text-foreground">Show Location</p>
                      <p className="text-sm text-muted-foreground">
                        Display your business location on your profile
                      </p>
                    </div>
                    <Switch
                      checked={formData.show_location}
                      onCheckedChange={(checked) => handleInputChange('show_location', checked)}
                    />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Payment Tab */}
        <TabsContent value="payment" className="space-y-6">
          <Card className="bg-background border-[#6B3F1D]/30 shadow-warm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CreditCard className="w-5 h-5 text-[#6B3F1D]" />
                Payment Settings
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <div>
                  <Label htmlFor="currency">Default Currency</Label>
                  <select
                    id="currency"
                    value={formData.currency}
                    onChange={(e) => handleInputChange('currency', e.target.value)}
                    className="w-full mt-1 p-3 border border-[#6B3F1D]/30 rounded-lg focus:ring-2 focus:ring-[#6B3F1D] focus:border-transparent"
                  >
                    <option value="EUR">EUR (€)</option>
                    <option value="USD">USD ($)</option>
                    <option value="GBP">GBP (£)</option>
                  </select>
                </div>
                
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-foreground">Auto Payout</p>
                    <p className="text-sm text-muted-foreground">
                      Automatically transfer earnings to your bank account
                    </p>
                  </div>
                  <Switch
                    checked={formData.auto_payout}
                    onCheckedChange={(checked) => handleInputChange('auto_payout', checked)}
                  />
                </div>
              </div>
              
              <div className="pt-4 border-t border-[#6B3F1D]/20">
                <Button variant="outline" className="w-full">
                  <CreditCard className="w-4 h-4 mr-2" />
                  Manage Payment Methods
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default AccountSettings;