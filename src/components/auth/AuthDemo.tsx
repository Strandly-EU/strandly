import React, { useState } from 'react'
import { useUnifiedAuth } from '@/contexts/UnifiedAuthContext'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { CheckCircle, XCircle, Loader2, User, Shield, Mail, Key } from 'lucide-react'

const AuthDemo: React.FC = () => {
  const {
    user,
    isLoading,
    isAuthenticated,
    provider,
    error,
    signUp,
    signIn,
    signInWithMagicLink,
    signOut,
    resetPassword,
    updateProfile,
    switchProvider,
    clearError
  } = useUnifiedAuth()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [isSignUp, setIsSignUp] = useState(false)
  const [showMagicLink, setShowMagicLink] = useState(false)
  const [showPasswordReset, setShowPasswordReset] = useState(false)
  const [profileUpdates, setProfileUpdates] = useState({
    firstName: '',
    lastName: '',
    avatar: ''
  })

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault()
    clearError()

    if (isSignUp) {
      await signUp(email, password, { firstName, lastName })
    } else {
      await signIn(email, password)
    }
  }

  const handleMagicLink = async () => {
    clearError()
    await signInWithMagicLink(email)
    setShowMagicLink(false)
  }

  const handlePasswordReset = async () => {
    clearError()
    await resetPassword(email)
    setShowPasswordReset(false)
  }

  const handleProfileUpdate = async () => {
    clearError()
    await updateProfile(profileUpdates)
  }

  const handleSignOut = async () => {
    clearError()
    await signOut()
  }

  const handleProviderSwitch = (newProvider: 'supabase' | 'directus') => {
    clearError()
    switchProvider(newProvider)
    setEmail('')
    setPassword('')
    setFirstName('')
    setLastName('')
  }

  if (isAuthenticated && user) {
    return (
      <div className="max-w-2xl mx-auto p-6 space-y-6">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center">
                  <User className="w-6 h-6 text-white" />
                </div>
                <div>
                  <CardTitle className="text-xl">
                    Welcome, {user.firstName} {user.lastName}!
                  </CardTitle>
                  <CardDescription>{user.email}</CardDescription>
                </div>
              </div>
              <Badge variant={provider === 'supabase' ? 'default' : 'secondary'}>
                <Shield className="w-3 h-3 mr-1" />
                {provider?.toUpperCase()}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <Label className="text-muted-foreground">User ID</Label>
                <p className="font-mono text-xs">{user.id}</p>
              </div>
              <div>
                <Label className="text-muted-foreground">Provider</Label>
                <p className="capitalize">{user.provider}</p>
              </div>
              <div>
                <Label className="text-muted-foreground">Role</Label>
                <p className="capitalize">{user.role || 'User'}</p>
              </div>
              <div>
                <Label className="text-muted-foreground">Verified</Label>
                <div className="flex items-center space-x-1">
                  {user.isVerified ? (
                    <CheckCircle className="w-4 h-4 text-green-500" />
                  ) : (
                    <XCircle className="w-4 h-4 text-red-500" />
                  )}
                  <span>{user.isVerified ? 'Yes' : 'No'}</span>
                </div>
              </div>
            </div>

            <Separator />

            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Update Profile</h3>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="profile-first-name">First Name</Label>
                  <Input
                    id="profile-first-name"
                    value={profileUpdates.firstName}
                    onChange={(e) => setProfileUpdates(prev => ({ ...prev, firstName: e.target.value }))}
                    placeholder={user.firstName}
                  />
                </div>
                <div>
                  <Label htmlFor="profile-last-name">Last Name</Label>
                  <Input
                    id="profile-last-name"
                    value={profileUpdates.lastName}
                    onChange={(e) => setProfileUpdates(prev => ({ ...prev, lastName: e.target.value }))}
                    placeholder={user.lastName}
                  />
                </div>
              </div>
              <Button onClick={handleProfileUpdate} disabled={isLoading}>
                {isLoading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
                Update Profile
              </Button>
            </div>

            <Separator />

            <div className="flex space-x-2">
              <Button variant="outline" onClick={() => handleProviderSwitch('supabase')}>
                Switch to Supabase
              </Button>
              <Button variant="outline" onClick={() => handleProviderSwitch('directus')}>
                Switch to Directus
              </Button>
              <Button variant="destructive" onClick={handleSignOut} disabled={isLoading}>
                {isLoading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
                Sign Out
              </Button>
            </div>
          </CardContent>
        </Card>

        {error && (
          <Alert variant="destructive">
            <XCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto p-6 space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl text-center">Authentication Demo</CardTitle>
          <CardDescription className="text-center">
            Test authentication with both Supabase and Directus providers
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="signin" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="signin">Sign In</TabsTrigger>
              <TabsTrigger value="signup">Sign Up</TabsTrigger>
            </TabsList>

            <TabsContent value="signin" className="space-y-4">
              <form onSubmit={handleAuth} className="space-y-4">
                <div className="space-y-2">
                  <Label>Authentication Provider</Label>
                  <div className="flex space-x-2">
                    <Button
                      type="button"
                      variant={provider === 'supabase' ? 'default' : 'outline'}
                      onClick={() => handleProviderSwitch('supabase')}
                      className="flex-1"
                    >
                      <Shield className="w-4 h-4 mr-2" />
                      Supabase
                    </Button>
                    <Button
                      type="button"
                      variant={provider === 'directus' ? 'default' : 'outline'}
                      onClick={() => handleProviderSwitch('directus')}
                      className="flex-1"
                    >
                      <Shield className="w-4 h-4 mr-2" />
                      Directus
                    </Button>
                  </div>
                  {!provider && (
                    <p className="text-sm text-muted-foreground">
                      Please select an authentication provider
                    </p>
                  )}
                </div>

                <div>
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your email"
                    required
                  />
                </div>

                <div>
                  <Label htmlFor="password">Password</Label>
                  <Input
                    id="password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    required
                  />
                </div>

                <div className="flex space-x-2">
                  <Button type="submit" disabled={isLoading || !provider} className="flex-1">
                    {isLoading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
                    <Key className="w-4 h-4 mr-2" />
                    Sign In
                  </Button>
                  {provider === 'supabase' && (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setShowMagicLink(true)}
                      disabled={!email}
                    >
                      <Mail className="w-4 h-4 mr-2" />
                      Magic Link
                    </Button>
                  )}
                </div>

                {provider === 'supabase' && (
                  <Button
                    type="button"
                    variant="link"
                    onClick={() => setShowPasswordReset(true)}
                    className="w-full"
                  >
                    Forgot your password?
                  </Button>
                )}
              </form>
            </TabsContent>

            <TabsContent value="signup" className="space-y-4">
              <form onSubmit={(e) => {
                e.preventDefault()
                setIsSignUp(true)
                handleAuth(e)
              }} className="space-y-4">
                <div className="space-y-2">
                  <Label>Authentication Provider</Label>
                  <div className="flex space-x-2">
                    <Button
                      type="button"
                      variant={provider === 'supabase' ? 'default' : 'outline'}
                      onClick={() => handleProviderSwitch('supabase')}
                      className="flex-1"
                    >
                      <Shield className="w-4 h-4 mr-2" />
                      Supabase
                    </Button>
                    <Button
                      type="button"
                      variant={provider === 'directus' ? 'default' : 'outline'}
                      onClick={() => handleProviderSwitch('directus')}
                      className="flex-1"
                    >
                      <Shield className="w-4 h-4 mr-2" />
                      Directus
                    </Button>
                  </div>
                  {!provider && (
                    <p className="text-sm text-muted-foreground">
                      Please select an authentication provider
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="first-name">First Name</Label>
                    <Input
                      id="first-name"
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      placeholder="Enter your first name"
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="last-name">Last Name</Label>
                    <Input
                      id="last-name"
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      placeholder="Enter your last name"
                      required
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="signup-email">Email</Label>
                  <Input
                    id="signup-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your email"
                    required
                  />
                </div>

                <div>
                  <Label htmlFor="signup-password">Password</Label>
                  <Input
                    id="signup-password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Create a password"
                    required
                  />
                </div>

                <Button type="submit" disabled={isLoading || !provider} className="w-full">
                  {isLoading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
                  <User className="w-4 h-4 mr-2" />
                  Create Account
                </Button>
              </form>
            </TabsContent>
          </Tabs>

          {error && (
            <Alert variant="destructive" className="mt-4">
              <XCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>

      {/* Magic Link Modal */}
      {showMagicLink && (
        <Card>
          <CardHeader>
            <CardTitle>Magic Link Authentication</CardTitle>
            <CardDescription>
              We'll send you a magic link to sign in without a password
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="magic-email">Email</Label>
              <Input
                id="magic-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email"
                required
              />
            </div>
            <div className="flex space-x-2">
              <Button onClick={handleMagicLink} disabled={isLoading || !email} className="flex-1">
                {isLoading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
                <Mail className="w-4 h-4 mr-2" />
                Send Magic Link
              </Button>
              <Button variant="outline" onClick={() => setShowMagicLink(false)}>
                Cancel
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Password Reset Modal */}
      {showPasswordReset && (
        <Card>
          <CardHeader>
            <CardTitle>Reset Password</CardTitle>
            <CardDescription>
              We'll send you a password reset link
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="reset-email">Email</Label>
              <Input
                id="reset-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email"
                required
              />
            </div>
            <div className="flex space-x-2">
              <Button onClick={handlePasswordReset} disabled={isLoading || !email} className="flex-1">
                {isLoading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
                <Key className="w-4 h-4 mr-2" />
                Send Reset Link
              </Button>
              <Button variant="outline" onClick={() => setShowPasswordReset(false)}>
                Cancel
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

export default AuthDemo
