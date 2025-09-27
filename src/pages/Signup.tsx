import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Scissors, User, ArrowLeft, CheckCircle } from "lucide-react";
import { useAuth } from "@/contexts/FinalAuthContext";
import { useToastSimple } from "@/hooks/use-toast-simple";
import GoogleSignInButton from "@/components/auth/GoogleSignInButton";

const Signup = () => {
  const [userType, setUserType] = useState<"stylist" | "client" | null>(null);

  const handleUserTypeSelect = (type: "stylist" | "client") => {
    setUserType(type);
  };

  const handleBack = () => {
    setUserType(null);
  };

  if (userType === "stylist") {
    return <StylistSignup onBack={handleBack} />;
  }

  if (userType === "client") {
    return <ClientSignup onBack={handleBack} />;
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4 py-8">
      <div className="w-full max-w-4xl">
        <div className="text-center mb-8">
          <Link to="/" className="inline-flex items-center text-cocoa-brown hover:text-cocoa-brown/80 transition-colors mb-6">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Home
          </Link>
          <h1 className="font-display text-4xl sm:text-5xl md:text-6xl text-foreground mb-4">
            Join Strandly
          </h1>
          <p className="font-body text-lg text-muted-foreground max-w-2xl mx-auto">
            Connect with Europe's best Afro hair stylists or showcase your skills to clients
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Stylist Card */}
          <Card 
            className="cursor-pointer hover:shadow-lg transition-all duration-300 border-2 hover:border-cocoa-brown/30 group"
            onClick={() => handleUserTypeSelect("stylist")}
          >
            <CardHeader className="text-center pb-4">
              <div className="mx-auto w-16 h-16 bg-cocoa-brown/10 rounded-full flex items-center justify-center mb-4 group-hover:bg-cocoa-brown/20 transition-colors">
                <Scissors className="h-8 w-8 text-cocoa-brown" />
              </div>
              <CardTitle className="font-display text-2xl text-foreground">I'm a Stylist</CardTitle>
              <CardDescription className="font-body text-muted-foreground">
                Showcase your skills and connect with clients
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <CheckCircle className="h-5 w-5 text-green-600 flex-shrink-0" />
                  <span className="font-body text-sm text-foreground">Create your professional profile</span>
                </div>
                <div className="flex items-center gap-3">
                  <CheckCircle className="h-5 w-5 text-green-600 flex-shrink-0" />
                  <span className="font-body text-sm text-foreground">Showcase your portfolio</span>
                </div>
                <div className="flex items-center gap-3">
                  <CheckCircle className="h-5 w-5 text-green-600 flex-shrink-0" />
                  <span className="font-body text-sm text-foreground">Manage bookings & availability</span>
                </div>
                <div className="flex items-center gap-3">
                  <CheckCircle className="h-5 w-5 text-green-600 flex-shrink-0" />
                  <span className="font-body text-sm text-foreground">Get discovered by clients</span>
                </div>
              </div>
              
              <div className="pt-4">
                <Badge variant="outline" className="font-body text-xs text-cocoa-brown border-cocoa-brown/30">
                  Professional Account
                </Badge>
              </div>
            </CardContent>
          </Card>

          {/* Client Card */}
          <Card 
            className="cursor-pointer hover:shadow-lg transition-all duration-300 border-2 hover:border-cocoa-brown/30 group"
            onClick={() => handleUserTypeSelect("client")}
          >
            <CardHeader className="text-center pb-4">
              <div className="mx-auto w-16 h-16 bg-cocoa-brown/10 rounded-full flex items-center justify-center mb-4 group-hover:bg-cocoa-brown/20 transition-colors">
                <User className="h-8 w-8 text-cocoa-brown" />
              </div>
              <CardTitle className="font-display text-2xl text-foreground">I'm a Client</CardTitle>
              <CardDescription className="font-body text-muted-foreground">
                Find and book the perfect stylist for you
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <CheckCircle className="h-5 w-5 text-green-600 flex-shrink-0" />
                  <span className="font-body text-sm text-foreground">Browse top-rated stylists</span>
                </div>
                <div className="flex items-center gap-3">
                  <CheckCircle className="h-5 w-5 text-green-600 flex-shrink-0" />
                  <span className="font-body text-sm text-foreground">Book appointments easily</span>
                </div>
                <div className="flex items-center gap-3">
                  <CheckCircle className="h-5 w-5 text-green-600 flex-shrink-0" />
                  <span className="font-body text-sm text-foreground">Read reviews & ratings</span>
                </div>
                <div className="flex items-center gap-3">
                  <CheckCircle className="h-5 w-5 text-green-600 flex-shrink-0" />
                  <span className="font-body text-sm text-foreground">Manage your bookings</span>
                </div>
              </div>
              
              <div className="pt-4">
                <Badge variant="outline" className="font-body text-xs text-cocoa-brown border-cocoa-brown/30">
                  Client Account
                </Badge>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="text-center mt-8">
          <p className="font-body text-muted-foreground">
            Already have an account?{" "}
            <Link to="/login" className="text-cocoa-brown hover:text-cocoa-brown/80 font-medium transition-colors">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

// Stylist Signup Component
const StylistSignup = ({ onBack }: { onBack: () => void }) => {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    password: "",
    confirmPassword: "",
    phone: "",
    location: "",
    specialties: [] as string[],
    experience: "",
    bio: "",
  });

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSpecialtyToggle = (specialty: string) => {
    setFormData(prev => ({
      ...prev,
      specialties: prev.specialties.includes(specialty)
        ? prev.specialties.filter(s => s !== specialty)
        : [...prev.specialties, specialty]
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError("");

    // Validate passwords match
    if (formData.password !== formData.confirmPassword) {
      setError("Passwords do not match");
      setIsLoading(false);
      return;
    }

    try {
      await register({
        firstName: formData.firstName,
        lastName: formData.lastName,
        email: formData.email,
        password: formData.password,
        userType: "stylist",
        phone: formData.phone,
        location: formData.location,
        specialties: formData.specialties,
        experience: formData.experience,
        bio: formData.bio,
      });
      
      // Redirect to login after successful signup
      navigate("/login");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Registration failed");
    } finally {
      setIsLoading(false);
    }
  };

  const specialties = [
    "Natural Hair Care", "Braiding", "Weaving", "Locs", "Twists", 
    "Bantu Knots", "Wash & Go", "Protective Styles", "Hair Coloring", 
    "Hair Cutting", "Hair Styling", "Hair Treatments"
  ];

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4 py-8">
      <div className="w-full max-w-2xl">
        <div className="text-center mb-8">
          <button 
            onClick={onBack}
            className="inline-flex items-center text-cocoa-brown hover:text-cocoa-brown/80 transition-colors mb-6"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Account Type
          </button>
          <h1 className="font-display text-4xl sm:text-5xl text-foreground mb-4">
            Create Stylist Account
          </h1>
          <p className="font-body text-lg text-muted-foreground">
            Join our community of professional Afro hair stylists
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="font-display text-2xl text-foreground">Stylist Registration</CardTitle>
            <CardDescription className="font-body text-muted-foreground">
              Tell us about yourself and your expertise
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              {error && (
                <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
                  <p className="font-body text-sm text-red-600">{error}</p>
                </div>
              )}

              {/* Personal Information */}
              <div className="space-y-4">
                <h3 className="font-display text-lg text-foreground">Personal Information</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="firstName" className="block text-sm font-medium text-foreground mb-2">
                      First Name *
                    </label>
                    <input
                      type="text"
                      id="firstName"
                      name="firstName"
                      value={formData.firstName}
                      onChange={handleInputChange}
                      required
                      className="w-full px-3 py-2 border border-border/30 rounded-lg bg-background text-foreground focus:border-cocoa-brown focus:ring-1 focus:ring-cocoa-brown font-body"
                    />
                  </div>
                  <div>
                    <label htmlFor="lastName" className="block text-sm font-medium text-foreground mb-2">
                      Last Name *
                    </label>
                    <input
                      type="text"
                      id="lastName"
                      name="lastName"
                      value={formData.lastName}
                      onChange={handleInputChange}
                      required
                      className="w-full px-3 py-2 border border-border/30 rounded-lg bg-background text-foreground focus:border-cocoa-brown focus:ring-1 focus:ring-cocoa-brown font-body"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="email" className="block text-sm font-medium text-foreground mb-2">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    id="email"
                    name="email"
                    value={formData.email}
                    onChange={handleInputChange}
                    required
                    className="w-full px-3 py-2 border border-border/30 rounded-lg bg-background text-foreground focus:border-cocoa-brown focus:ring-1 focus:ring-cocoa-brown font-body"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="password" className="block text-sm font-medium text-foreground mb-2">
                      Password *
                    </label>
                    <input
                      type="password"
                      id="password"
                      name="password"
                      value={formData.password}
                      onChange={handleInputChange}
                      required
                      className="w-full px-3 py-2 border border-border/30 rounded-lg bg-background text-foreground focus:border-cocoa-brown focus:ring-1 focus:ring-cocoa-brown font-body"
                    />
                  </div>
                  <div>
                    <label htmlFor="confirmPassword" className="block text-sm font-medium text-foreground mb-2">
                      Confirm Password *
                    </label>
                    <input
                      type="password"
                      id="confirmPassword"
                      name="confirmPassword"
                      value={formData.confirmPassword}
                      onChange={handleInputChange}
                      required
                      className="w-full px-3 py-2 border border-border/30 rounded-lg bg-background text-foreground focus:border-cocoa-brown focus:ring-1 focus:ring-cocoa-brown font-body"
                    />
                  </div>
                </div>
              </div>

              {/* Professional Information */}
              <div className="space-y-4">
                <h3 className="font-display text-lg text-foreground">Professional Information</h3>
                
                <div>
                  <label htmlFor="phone" className="block text-sm font-medium text-foreground mb-2">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    id="phone"
                    name="phone"
                    value={formData.phone}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 border border-border/30 rounded-lg bg-background text-foreground focus:border-cocoa-brown focus:ring-1 focus:ring-cocoa-brown font-body"
                  />
                </div>

                <div>
                  <label htmlFor="location" className="block text-sm font-medium text-foreground mb-2">
                    Location (City, Country) *
                  </label>
                  <input
                    type="text"
                    id="location"
                    name="location"
                    value={formData.location}
                    onChange={handleInputChange}
                    required
                    placeholder="e.g., London, UK"
                    className="w-full px-3 py-2 border border-border/30 rounded-lg bg-background text-foreground focus:border-cocoa-brown focus:ring-1 focus:ring-cocoa-brown font-body"
                  />
                </div>

                <div>
                  <label htmlFor="experience" className="block text-sm font-medium text-foreground mb-2">
                    Years of Experience *
                  </label>
                  <select
                    id="experience"
                    name="experience"
                    value={formData.experience}
                    onChange={handleInputChange}
                    required
                    className="w-full px-3 py-2 border border-border/30 rounded-lg bg-background text-foreground focus:border-cocoa-brown focus:ring-1 focus:ring-cocoa-brown font-body"
                  >
                    <option value="">Select experience level</option>
                    <option value="0-1">0-1 years</option>
                    <option value="2-3">2-3 years</option>
                    <option value="4-5">4-5 years</option>
                    <option value="6-10">6-10 years</option>
                    <option value="10+">10+ years</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-foreground mb-3">
                    Specialties *
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {specialties.map((specialty) => (
                      <button
                        key={specialty}
                        type="button"
                        onClick={() => handleSpecialtyToggle(specialty)}
                        className={`px-3 py-2 text-sm rounded-lg border transition-colors font-body ${
                          formData.specialties.includes(specialty)
                            ? "bg-cocoa-brown text-white border-cocoa-brown"
                            : "bg-background text-foreground border-border/30 hover:border-cocoa-brown/50"
                        }`}
                      >
                        {specialty}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label htmlFor="bio" className="block text-sm font-medium text-foreground mb-2">
                    Bio *
                  </label>
                  <textarea
                    id="bio"
                    name="bio"
                    value={formData.bio}
                    onChange={handleInputChange}
                    required
                    rows={4}
                    placeholder="Tell us about your experience, style, and what makes you unique..."
                    className="w-full px-3 py-2 border border-border/30 rounded-lg bg-background text-foreground focus:border-cocoa-brown focus:ring-1 focus:ring-cocoa-brown font-body resize-none"
                  />
                </div>
              </div>

              <div className="pt-4">
                <Button 
                  type="submit" 
                  className="w-full" 
                  size="lg"
                  disabled={isLoading}
                >
                  {isLoading ? "Creating Account..." : "Create Stylist Account"}
                </Button>
              </div>
            </form>

            {/* Google Sign-In */}
            <div className="mt-6">
              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <span className="w-full border-t border-border/30" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-background px-2 text-muted-foreground font-body">Or continue with</span>
                </div>
              </div>
              
              <div className="mt-4">
                <GoogleSignInButton 
                  onSuccess={() => navigate('/')}
                  onError={(error) => toastNotifications.showError('Google sign-in failed', error)}
                  className="w-full"
                />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

// Client Signup Component
const ClientSignup = ({ onBack }: { onBack: () => void }) => {
  const { register } = useAuth();
  const navigate = useNavigate();
  const toastNotifications = useToastSimple();
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    password: "",
    confirmPassword: "",
    phone: "",
    location: "",
    hairType: "",
    preferredServices: [] as string[],
  });

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleServiceToggle = (service: string) => {
    setFormData(prev => ({
      ...prev,
      preferredServices: prev.preferredServices.includes(service)
        ? prev.preferredServices.filter(s => s !== service)
        : [...prev.preferredServices, service]
    }));
  };


  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const errors: string[] = [];
    
    if (!formData.firstName.trim()) {
      errors.push("First name is required");
    }
    
    if (!formData.lastName.trim()) {
      errors.push("Last name is required");
    }
    
    if (!formData.email.trim()) {
      errors.push("Email is required");
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      errors.push("Please enter a valid email address");
    }
    
    if (!formData.password) {
      errors.push("Password is required");
    } else if (formData.password.length < 6) {
      errors.push("Password must be at least 6 characters");
    }
    
    if (formData.password !== formData.confirmPassword) {
      errors.push("Passwords do not match");
    }
    
    if (!formData.location.trim()) {
      errors.push("Location is required");
    }
    
    if (errors.length > 0) {
      setError(errors.join(". "));
      return;
    }
    
    setIsLoading(true);
    setError("");

    try {
      await register({
        firstName: formData.firstName,
        lastName: formData.lastName,
        email: formData.email,
        password: formData.password,
        userType: "client",
        phone: formData.phone,
        location: formData.location,
        hairType: formData.hairType,
        preferredServices: formData.preferredServices,
      });
      
      // Redirect to login after successful signup
      navigate("/login");
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Registration failed";
      setError(errorMessage);
      // Toast notification is already handled in AuthContext
    } finally {
      setIsLoading(false);
    }
  };

  const services = [
    "Hair Styling", "Braiding", "Weaving", "Locs", "Twists", 
    "Bantu Knots", "Wash & Go", "Protective Styles", "Hair Coloring", 
    "Hair Cutting", "Hair Treatments", "Consultation"
  ];

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4 py-8">
      <div className="w-full max-w-2xl">
        <div className="text-center mb-8">
          <button 
            onClick={onBack}
            className="inline-flex items-center text-cocoa-brown hover:text-cocoa-brown/80 transition-colors mb-6"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Account Type
          </button>
          <h1 className="font-display text-4xl sm:text-5xl text-foreground mb-4">
            Create Client Account
          </h1>
          <p className="font-body text-lg text-muted-foreground">
            Join our community and find your perfect stylist
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="font-display text-2xl text-foreground">Client Registration</CardTitle>
            <CardDescription className="font-body text-muted-foreground">
              Help us personalize your experience
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              {error && (
                <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
                  <p className="font-body text-sm text-red-600">{error}</p>
                </div>
              )}

              {/* Personal Information */}
              <div className="space-y-4">
                <h3 className="font-display text-lg text-foreground">Personal Information</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="firstName" className="block text-sm font-medium text-foreground mb-2">
                      First Name *
                    </label>
                    <input
                      type="text"
                      id="firstName"
                      name="firstName"
                      value={formData.firstName}
                      onChange={handleInputChange}
                      required
                      className="w-full px-3 py-2 border border-border/30 rounded-lg bg-background text-foreground focus:border-cocoa-brown focus:ring-1 focus:ring-cocoa-brown font-body"
                    />
                  </div>
                  <div>
                    <label htmlFor="lastName" className="block text-sm font-medium text-foreground mb-2">
                      Last Name *
                    </label>
                    <input
                      type="text"
                      id="lastName"
                      name="lastName"
                      value={formData.lastName}
                      onChange={handleInputChange}
                      required
                      className="w-full px-3 py-2 border border-border/30 rounded-lg bg-background text-foreground focus:border-cocoa-brown focus:ring-1 focus:ring-cocoa-brown font-body"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="email" className="block text-sm font-medium text-foreground mb-2">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    id="email"
                    name="email"
                    value={formData.email}
                    onChange={handleInputChange}
                    required
                    className="w-full px-3 py-2 border border-border/30 rounded-lg bg-background text-foreground focus:border-cocoa-brown focus:ring-1 focus:ring-cocoa-brown font-body"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="password" className="block text-sm font-medium text-foreground mb-2">
                      Password *
                    </label>
                    <input
                      type="password"
                      id="password"
                      name="password"
                      value={formData.password}
                      onChange={handleInputChange}
                      required
                      className="w-full px-3 py-2 border border-border/30 rounded-lg bg-background text-foreground focus:border-cocoa-brown focus:ring-1 focus:ring-cocoa-brown font-body"
                    />
                  </div>
                  <div>
                    <label htmlFor="confirmPassword" className="block text-sm font-medium text-foreground mb-2">
                      Confirm Password *
                    </label>
                    <input
                      type="password"
                      id="confirmPassword"
                      name="confirmPassword"
                      value={formData.confirmPassword}
                      onChange={handleInputChange}
                      required
                      className="w-full px-3 py-2 border border-border/30 rounded-lg bg-background text-foreground focus:border-cocoa-brown focus:ring-1 focus:ring-cocoa-brown font-body"
                    />
                  </div>
                </div>
              </div>

              {/* Hair Preferences */}
              <div className="space-y-4">
                <h3 className="font-display text-lg text-foreground">Hair Preferences</h3>
                
                <div>
                  <label htmlFor="phone" className="block text-sm font-medium text-foreground mb-2">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    id="phone"
                    name="phone"
                    value={formData.phone}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 border border-border/30 rounded-lg bg-background text-foreground focus:border-cocoa-brown focus:ring-1 focus:ring-cocoa-brown font-body"
                  />
                </div>

                <div>
                  <label htmlFor="location" className="block text-sm font-medium text-foreground mb-2">
                    Location (City, Country) *
                  </label>
                  <input
                    type="text"
                    id="location"
                    name="location"
                    value={formData.location}
                    onChange={handleInputChange}
                    required
                    placeholder="e.g., London, UK"
                    className="w-full px-3 py-2 border border-border/30 rounded-lg bg-background text-foreground focus:border-cocoa-brown focus:ring-1 focus:ring-cocoa-brown font-body"
                  />
                </div>

                <div>
                  <label htmlFor="hairType" className="block text-sm font-medium text-foreground mb-2">
                    Hair Type
                  </label>
                  <select
                    id="hairType"
                    name="hairType"
                    value={formData.hairType}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 border border-border/30 rounded-lg bg-background text-foreground focus:border-cocoa-brown focus:ring-1 focus:ring-cocoa-brown font-body"
                  >
                    <option value="">Select your hair type</option>
                    <option value="4a">4A - Coily</option>
                    <option value="4b">4B - Coily</option>
                    <option value="4c">4C - Coily</option>
                    <option value="3a">3A - Curly</option>
                    <option value="3b">3B - Curly</option>
                    <option value="3c">3C - Curly</option>
                    <option value="2a">2A - Wavy</option>
                    <option value="2b">2B - Wavy</option>
                    <option value="2c">2C - Wavy</option>
                    <option value="1a">1A - Straight</option>
                    <option value="1b">1B - Straight</option>
                    <option value="1c">1C - Straight</option>
                    <option value="mixed">Mixed Texture</option>
                    <option value="other">Other</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-foreground mb-3">
                    Preferred Services
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {services.map((service) => (
                      <button
                        key={service}
                        type="button"
                        onClick={() => handleServiceToggle(service)}
                        className={`px-3 py-2 text-sm rounded-lg border transition-colors font-body ${
                          formData.preferredServices.includes(service)
                            ? "bg-cocoa-brown text-white border-cocoa-brown"
                            : "bg-background text-foreground border-border/30 hover:border-cocoa-brown/50"
                        }`}
                      >
                        {service}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="pt-4">
                <Button 
                  type="submit" 
                  className="w-full" 
                  size="lg"
                  disabled={isLoading}
                >
                  {isLoading ? "Creating Account..." : "Create Client Account"}
                </Button>
              </div>
            </form>

            {/* Google Sign-In */}
            <div className="mt-6">
              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <span className="w-full border-t border-border/30" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-background px-2 text-muted-foreground font-body">Or continue with</span>
                </div>
              </div>
              
              <div className="mt-4">
                <GoogleSignInButton 
                  onSuccess={() => navigate('/')}
                  onError={(error) => toastNotifications.showError('Google sign-in failed', error)}
                  className="w-full"
                />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Signup;
