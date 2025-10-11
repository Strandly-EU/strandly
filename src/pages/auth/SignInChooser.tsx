import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Users, Briefcase, Scissors, Calendar, Star, ArrowRight } from 'lucide-react';
import SignInErrorBoundary from '@/components/auth/SignInErrorBoundary';
import AccessibilityTest from '@/components/auth/AccessibilityTest';

const SignInChooser: React.FC = () => {
  const navigate = useNavigate();

  const handleRoleSelection = (role: 'client' | 'stylist') => {
    navigate(`/${role}/sign-in`);
  };

  return (
    <SignInErrorBoundary>
      <AccessibilityTest>
        <div className="min-h-screen bg-background relative overflow-hidden">
        {/* Background Pattern */}
        <div className="absolute inset-0 bg-gradient-to-br from-warm-beige via-background to-soft-caramel/20"></div>
        <div className="absolute inset-0 opacity-40" style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23D4C4B0' fill-opacity='0.1'%3E%3Ccircle cx='30' cy='30' r='2'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`
        }}></div>
        
        <div className="relative z-10 min-h-screen flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
          <div className="max-w-4xl w-full space-y-12 animate-fade-in">
            {/* Header Section */}
            <div className="text-center space-y-6">
              <div className="flex justify-center">
                <div className="relative">
                  <div className="w-24 h-24 bg-gradient-warm rounded-full flex items-center justify-center shadow-elegant">
                    <Scissors className="h-12 w-12 text-primary-foreground" />
                  </div>
                  <div className="absolute -top-2 -right-2 w-8 h-8 bg-primary rounded-full flex items-center justify-center">
                    <Star className="h-4 w-4 text-primary-foreground fill-current" />
                  </div>
                </div>
              </div>
              
              <div className="space-y-4">
                <h1 className="text-5xl sm:text-6xl lg:text-7xl font-display text-foreground">
                  Welcome to Strandly
                </h1>
                <p className="text-xl sm:text-2xl text-muted-foreground max-w-2xl mx-auto leading-relaxed">
                  The premium platform connecting Afro hair stylists with clients across Europe
                </p>
              </div>
            </div>

            {/* Role Selection Cards */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 max-w-4xl mx-auto">
              {/* Client Card */}
              <div 
                onClick={() => handleRoleSelection('client')}
                className="group cursor-pointer bg-card/50 backdrop-blur-sm border border-border/30 rounded-2xl p-8 shadow-elegant hover:shadow-warm transition-all duration-300 hover:scale-[1.02] hover:border-primary/30"
              >
                <div className="text-center space-y-6">
                  <div className="flex justify-center">
                    <div className="w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center group-hover:bg-primary/20 transition-colors duration-300">
                      <Users className="h-10 w-10 text-primary group-hover:scale-110 transition-transform duration-300" />
                    </div>
                  </div>
                  
                  <div className="space-y-3">
                    <h2 className="text-3xl sm:text-4xl font-display text-foreground">
                      I'm a Client
                    </h2>
                    <p className="text-lg text-muted-foreground leading-relaxed">
                      Find and book appointments with professional Afro hair stylists
                    </p>
                  </div>

                  {/* Features */}
                  <div className="grid grid-cols-3 gap-4 py-4">
                    <div className="text-center space-y-2">
                      <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center mx-auto group-hover:bg-primary/20 transition-colors duration-300">
                        <Scissors className="h-5 w-5 text-primary" />
                      </div>
                      <p className="text-xs text-muted-foreground font-medium">Find Stylists</p>
                    </div>
                    <div className="text-center space-y-2">
                      <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center mx-auto group-hover:bg-primary/20 transition-colors duration-300">
                        <Calendar className="h-5 w-5 text-primary" />
                      </div>
                      <p className="text-xs text-muted-foreground font-medium">Book Appointments</p>
                    </div>
                    <div className="text-center space-y-2">
                      <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center mx-auto group-hover:bg-primary/20 transition-colors duration-300">
                        <Star className="h-5 w-5 text-primary" />
                      </div>
                      <p className="text-xs text-muted-foreground font-medium">Rate & Review</p>
                    </div>
                  </div>

                  <div className="flex items-center justify-center space-x-2 text-primary group-hover:text-primary/80 transition-colors duration-300">
                    <span className="font-medium">Sign in as Client</span>
                    <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform duration-300" />
                  </div>
                </div>
              </div>

              {/* Stylist Card */}
              <div 
                onClick={() => handleRoleSelection('stylist')}
                className="group cursor-pointer bg-card/50 backdrop-blur-sm border border-border/30 rounded-2xl p-8 shadow-elegant hover:shadow-warm transition-all duration-300 hover:scale-[1.02] hover:border-primary/30"
              >
                <div className="text-center space-y-6">
                  <div className="flex justify-center">
                    <div className="w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center group-hover:bg-primary/20 transition-colors duration-300">
                      <Briefcase className="h-10 w-10 text-primary group-hover:scale-110 transition-transform duration-300" />
                    </div>
                  </div>
                  
                  <div className="space-y-3">
                    <h2 className="text-3xl sm:text-4xl font-display text-foreground">
                      I'm a Stylist
                    </h2>
                    <p className="text-lg text-muted-foreground leading-relaxed">
                      Manage your business and connect with clients across Europe
                    </p>
                  </div>

                  {/* Features */}
                  <div className="grid grid-cols-2 gap-4 py-4">
                    <div className="text-center space-y-2">
                      <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center mx-auto group-hover:bg-primary/20 transition-colors duration-300">
                        <Calendar className="h-5 w-5 text-primary" />
                      </div>
                      <p className="text-xs text-muted-foreground font-medium">Manage Bookings</p>
                    </div>
                    <div className="text-center space-y-2">
                      <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center mx-auto group-hover:bg-primary/20 transition-colors duration-300">
                        <Users className="h-5 w-5 text-primary" />
                      </div>
                      <p className="text-xs text-muted-foreground font-medium">Connect with Clients</p>
                    </div>
                    <div className="text-center space-y-2">
                      <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center mx-auto group-hover:bg-primary/20 transition-colors duration-300">
                        <Star className="h-5 w-5 text-primary" />
                      </div>
                      <p className="text-xs text-muted-foreground font-medium">Build Portfolio</p>
                    </div>
                    <div className="text-center space-y-2">
                      <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center mx-auto group-hover:bg-primary/20 transition-colors duration-300">
                        <Scissors className="h-5 w-5 text-primary" />
                      </div>
                      <p className="text-xs text-muted-foreground font-medium">Showcase Work</p>
                    </div>
                  </div>

                  <div className="flex items-center justify-center space-x-2 text-primary group-hover:text-primary/80 transition-colors duration-300">
                    <span className="font-medium">Sign in as Stylist</span>
                    <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform duration-300" />
                  </div>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="text-center space-y-4">
              <p className="text-muted-foreground">
                New to Strandly?{' '}
                <button
                  onClick={() => navigate('/signup')}
                  className="font-medium text-primary hover:text-primary/80 transition-colors duration-200 underline decoration-2 underline-offset-2"
                >
                  Create an account
                </button>
              </p>
              
              <div className="flex justify-center space-x-6 text-sm text-muted-foreground">
                <button className="hover:text-foreground transition-colors duration-200">Privacy Policy</button>
                <button className="hover:text-foreground transition-colors duration-200">Terms of Service</button>
                <button className="hover:text-foreground transition-colors duration-200">Help Center</button>
              </div>
            </div>
          </div>
        </div>
      </div>
      </AccessibilityTest>
    </SignInErrorBoundary>
  );
};

export default SignInChooser;
