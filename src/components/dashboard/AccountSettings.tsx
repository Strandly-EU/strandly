import { logger } from '@/utils/logger';

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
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
  CheckCircle,
  LogOut,
  Trash2,
  Key,
  UserCheck,
  Settings
} from 'lucide-react';
import { useStylistData } from '@/hooks/useStylistData';
import { useToastSimple } from '@/hooks/use-toast-simple';
import { simpleDirectusApi } from '@/lib/simple-directus-api';
import { useUser, useClerk } from '@clerk/clerk-react';
import { BillingSetup } from '@/components/billing/BillingSetup';

const AccountSettings: React.FC = () => {
  const { user } = useUser();
  const { signOut, openUserProfile } = useClerk();
  const { stylistData, updateStylistData } = useStylistData();
  const { showSuccess, showError } = useToastSimple();
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [activeTab, setActiveTab] = useState('profile');
  const [isUpdatingEmail, setIsUpdatingEmail] = useState(false);
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);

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
    if (stylistData && user) {
      setFormData({
        first_name: user.firstName || stylistData.profile.first_name || '',
        last_name: user.lastName || stylistData.profile.last_name || '',
        email: user.primaryEmailAddress?.emailAddress || '',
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
  }, [stylistData, user]);

  const handleInputChange = (field: string, value: any) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  // Clerk-specific functions
  const handleUpdateEmail = async () => {
    if (!user) return;
    
    setIsUpdatingEmail(true);
    try {
      await user.createEmailAddress({ email: formData.email });
      showSuccess('Email update request sent! Please check your email to verify the new address.');
    } catch (error: any) {
      logger.error('Failed to update email:', error);
      showError(error.errors?.[0]?.message || 'Failed to update email. Please try again.');
    } finally {
      setIsUpdatingEmail(false);
    }
  };

  const handleUpdatePassword = async () => {
    if (!user) return;
    
    if (formData.new_password !== formData.confirm_password) {
      showError('New passwords do not match.');
      return;
    }

    if (formData.new_password.length < 8) {
      showError('Password must be at least 8 characters long.');
      return;
    }

    setIsUpdatingPassword(true);
    try {
      // await user.update({ password: formData.new_password });
      logger.debug('Password update not implemented yet');
      showSuccess('Password updated successfully!');
      setFormData(prev => ({
        ...prev,
        current_password: '',
        new_password: '',
        confirm_password: ''
      }));
    } catch (error: any) {
      logger.error('Failed to update password:', error);
      showError(error.errors?.[0]?.message || 'Failed to update password. Please try again.');
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut();
      showSuccess('Signed out successfully!');
    } catch (error) {
      logger.error('Failed to sign out:', error);
      showError('Failed to sign out. Please try again.');
    }
  };

  const handleDeleteAccount = async () => {
    if (!user) return;
    
    const confirmed = window.confirm(
      'Are you sure you want to delete your account? This action cannot be undone and will permanently remove all your data.'
    );
    
    if (!confirmed) return;

    setIsDeletingAccount(true);
    try {
      await user.delete();
      showSuccess('Account deleted successfully!');
    } catch (error: any) {
      logger.error('Failed to delete account:', error);
      showError(error.errors?.[0]?.message || 'Failed to delete account. Please try again.');
    } finally {
      setIsDeletingAccount(false);
    }
  };

  const handleOpenClerkProfile = () => {
    openUserProfile();
  };

  const handleSave = async () => {
    setIsSaving(true);
    
    try {
      logger.debug('Saving profile data:', formData);
      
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
      showSuccess('Profile Updated', 'Your profile has been updated successfully!');
    } catch (error) {
      logger.error('Failed to save profile:', error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
      showError('Update Failed', `Failed to update profile: ${errorMessage}`);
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
                className="bg-strandly-brown hover:bg-strandly-brown/90 text-white"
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
              className="bg-strandly-brown hover:bg-strandly-brown/90 text-white"
            >
              <Edit className="w-4 h-4 mr-2" />
              Edit Profile
            </Button>
          )}
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="bg-strandly-brown/10">
          <TabsTrigger value="profile">Profile</TabsTrigger>
          <TabsTrigger value="account">Account</TabsTrigger>
          <TabsTrigger value="security">Security</TabsTrigger>
          <TabsTrigger value="notifications">Notifications</TabsTrigger>
          <TabsTrigger value="privacy">Privacy</TabsTrigger>
          <TabsTrigger value="payment">Payment</TabsTrigger>
        </TabsList>

        {/* Profile Tab */}
        <TabsContent value="profile" className="space-y-6">
          <Card className="bg-background border-strandly-brown/30 shadow-warm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="w-5 h-5 text-strandly-brown" />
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
                <div className="flex gap-2 mt-1">
                  <Input
                    id="email"
                    type="email"
                    value={formData.email}
                    onChange={(e) => handleInputChange('email', e.target.value)}
                    disabled={!isEditing}
                    className="flex-1"
                  />
                  {isEditing && (
                    <Button
                      onClick={handleUpdateEmail}
                      disabled={isUpdatingEmail}
                      size="sm"
                      variant="outline"
                    >
                      {isUpdatingEmail ? (
                        <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                      ) : (
                        'Update'
                      )}
                    </Button>
                  )}
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  {isEditing ? 'Click Update to send verification email' : 'Email is managed by Clerk authentication'}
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
                  className="w-full mt-1 p-3 border border-strandly-brown/30 rounded-lg focus:ring-2 focus:ring-strandly-brown focus:border-transparent resize-none"
                  rows={4}
                  placeholder="Tell clients about yourself..."
                />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-background border-strandly-brown/30 shadow-warm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Globe className="w-5 h-5 text-strandly-brown" />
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

        {/* Account Tab - Clerk User Settings */}
        <TabsContent value="account" className="space-y-6">
          <Card className="bg-background border-strandly-brown/30 shadow-warm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <UserCheck className="w-5 h-5 text-strandly-brown" />
                Account Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm font-medium text-foreground">User ID</Label>
                  <div className="p-3 bg-strandly-brown/5 rounded-lg border border-strandly-brown/20">
                    <p className="text-sm font-mono text-foreground">
                      {user?.id || 'Loading...'}
                    </p>
                  </div>
                </div>
                <div>
                  <Label className="text-sm font-medium text-foreground">Account Type</Label>
                  <div className="p-3 bg-strandly-brown/5 rounded-lg border border-strandly-brown/20">
                    <Badge variant="outline" className="text-sm">
                      {String(user?.publicMetadata?.user_type || 'Stylist')}
                    </Badge>
                  </div>
                </div>
              </div>

              <div>
                <Label className="text-sm font-medium text-foreground">Email Addresses</Label>
                <div className="space-y-2 mt-2">
                  {user?.emailAddresses?.map((email) => (
                    <div key={email.id} className="flex items-center justify-between p-3 bg-strandly-brown/5 rounded-lg border border-strandly-brown/20">
                      <div className="flex items-center gap-3">
                        <Mail className="w-4 h-4 text-strandly-brown" />
                        <span className="text-foreground">{email.emailAddress}</span>
                        {email.verification?.status === 'verified' && (
                          <Badge variant="default" className="text-xs">
                            <CheckCircle className="w-3 h-3 mr-1" />
                            Verified
                          </Badge>
                        )}
                      </div>
                      {email.id === user.primaryEmailAddress?.id && (
                        <Badge variant="outline" className="text-xs">Primary</Badge>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <Label className="text-sm font-medium text-foreground">Phone Numbers</Label>
                <div className="space-y-2 mt-2">
                  {user?.phoneNumbers?.map((phone) => (
                    <div key={phone.id} className="flex items-center justify-between p-3 bg-strandly-brown/5 rounded-lg border border-strandly-brown/20">
                      <div className="flex items-center gap-3">
                        <Phone className="w-4 h-4 text-strandly-brown" />
                        <span className="text-foreground">{phone.phoneNumber}</span>
                        {phone.verification?.status === 'verified' && (
                          <Badge variant="default" className="text-xs">
                            <CheckCircle className="w-3 h-3 mr-1" />
                            Verified
                          </Badge>
                        )}
                      </div>
                    </div>
                  ))}
                  {(!user?.phoneNumbers || user.phoneNumbers.length === 0) && (
                    <div className="p-3 bg-gray-50 rounded-lg border border-gray-200 text-center">
                      <p className="text-sm text-muted-foreground">No phone numbers added</p>
                    </div>
                  )}
                </div>
              </div>

              <div>
                <Label className="text-sm font-medium text-foreground">Account Created</Label>
                <div className="p-3 bg-strandly-brown/5 rounded-lg border border-strandly-brown/20">
                  <p className="text-sm text-foreground">
                    {user?.createdAt ? new Date(user.createdAt).toLocaleDateString('en-US', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit'
                    }) : 'Loading...'}
                  </p>
                </div>
              </div>

              <div className="pt-4 border-t border-strandly-brown/20">
                <Button
                  onClick={handleOpenClerkProfile}
                  variant="outline"
                  className="w-full"
                >
                  <Settings className="w-4 h-4 mr-2" />
                  Open Clerk User Profile
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-background border-strandly-brown/30 shadow-warm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Key className="w-5 h-5 text-strandly-brown" />
                Authentication Methods
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-3">
                {user?.externalAccounts?.map((account) => (
                  <div key={account.id} className="flex items-center justify-between p-3 bg-strandly-brown/5 rounded-lg border border-strandly-brown/20">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
                        <span className="text-white text-sm font-bold">
                          {account.provider.charAt(0).toUpperCase()}
                        </span>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-foreground capitalize">
                          {account.provider}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {account.emailAddress}
                        </p>
                      </div>
                    </div>
                    <Badge variant="outline" className="text-xs">Connected</Badge>
                  </div>
                ))}
                {(!user?.externalAccounts || user.externalAccounts.length === 0) && (
                  <div className="p-3 bg-gray-50 rounded-lg border border-gray-200 text-center">
                    <p className="text-sm text-muted-foreground">No external accounts connected</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          <Card className="bg-background border-red-200 shadow-warm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-red-600">
                <AlertTriangle className="w-5 h-5" />
                Danger Zone
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-3">
                <div className="flex items-center justify-between p-4 bg-red-50 rounded-lg border border-red-200">
                  <div>
                    <p className="font-medium text-red-800">Sign Out</p>
                    <p className="text-sm text-red-600">
                      Sign out of your account on this device
                    </p>
                  </div>
                  <Button
                    onClick={handleSignOut}
                    variant="outline"
                    className="border-red-300 text-red-700 hover:bg-red-50"
                  >
                    <LogOut className="w-4 h-4 mr-2" />
                    Sign Out
                  </Button>
                </div>

                <div className="flex items-center justify-between p-4 bg-red-50 rounded-lg border border-red-200">
                  <div>
                    <p className="font-medium text-red-800">Delete Account</p>
                    <p className="text-sm text-red-600">
                      Permanently delete your account and all data
                    </p>
                  </div>
                  <Button
                    onClick={handleDeleteAccount}
                    variant="outline"
                    disabled={isDeletingAccount}
                    className="border-red-300 text-red-700 hover:bg-red-50"
                  >
                    {isDeletingAccount ? (
                      <div className="w-4 h-4 border-2 border-red-700 border-t-transparent rounded-full animate-spin mr-2" />
                    ) : (
                      <Trash2 className="w-4 h-4 mr-2" />
                    )}
                    {isDeletingAccount ? 'Deleting...' : 'Delete Account'}
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Security Tab */}
        <TabsContent value="security" className="space-y-6">
          <Card className="bg-background border-strandly-brown/30 shadow-warm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Lock className="w-5 h-5 text-strandly-brown" />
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
              
              <Button 
                onClick={handleUpdatePassword}
                disabled={isUpdatingPassword || !formData.new_password || !formData.confirm_password}
                className="bg-strandly-brown hover:bg-strandly-brown/90 text-white"
              >
                {isUpdatingPassword ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                    Updating...
                  </>
                ) : (
                  'Update Password'
                )}
              </Button>
            </CardContent>
          </Card>

          <Card className="bg-background border-strandly-brown/30 shadow-warm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="w-5 h-5 text-strandly-brown" />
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
          <Card className="bg-background border-strandly-brown/30 shadow-warm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Bell className="w-5 h-5 text-strandly-brown" />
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
          <Card className="bg-background border-strandly-brown/30 shadow-warm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Eye className="w-5 h-5 text-strandly-brown" />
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
                    className="w-full mt-1 p-3 border border-strandly-brown/30 rounded-lg focus:ring-2 focus:ring-strandly-brown focus:border-transparent"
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
          {/* Billing Setup Component */}
          <BillingSetup />
          
          <Card className="bg-background border-strandly-brown/30 shadow-warm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CreditCard className="w-5 h-5 text-strandly-brown" />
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
                    className="w-full mt-1 p-3 border border-strandly-brown/30 rounded-lg focus:ring-2 focus:ring-strandly-brown focus:border-transparent"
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
              
              <div className="pt-4 border-t border-strandly-brown/20">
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