import React from 'react';
import { useNavigate } from 'react-router-dom';
import { User, Scissors, ArrowRight, Users, Star, Calendar, MapPin, Heart } from 'lucide-react';

const ClientDiscovery: React.FC = () => {
  const navigate = useNavigate();

  const handleUserTypeSelection = (userType: 'client' | 'stylist') => {
    // Store the selected user type in localStorage for the auth flow
    localStorage.setItem('selectedUserType', userType);
    
    if (userType === 'client') {
      navigate('/sign-in?type=client');
    } else {
      navigate('/sign-in?type=stylist');
    }
  };

  return (
    <div className="min-h-screen bg-background relative overflow-hidden">
      {/* Background Pattern */}
      <div className="absolute inset-0 bg-gradient-to-br from-warm-beige via-background to-soft-caramel/20"></div>
      <div
        className="absolute inset-0 opacity-40"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23D4C4B0' fill-opacity='0.1'%3E%3Ccircle cx='30' cy='30' r='2'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`
        }}
      ></div>

      <div className="relative z-10 min-h-screen flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-6xl w-full space-y-16 animate-fade-in">
          {/* Header Section */}
          <div className="text-center space-y-8">
            <div className="space-y-6">
              <h1 className="text-5xl sm:text-6xl lg:text-8xl font-display text-foreground">
                Welcome to Strandly
              </h1>
              <p className="text-xl sm:text-2xl lg:text-3xl text-muted-foreground max-w-4xl mx-auto leading-relaxed">
                The premier platform connecting clients with professional Afro hair stylists across Europe
              </p>
              <p className="text-lg sm:text-xl text-muted-foreground/80 max-w-2xl mx-auto">
                Choose how you'd like to experience Strandly
              </p>
            </div>
          </div>

          {/* User Type Selection Cards */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12">
            {/* Client Card */}
            <div 
              onClick={() => handleUserTypeSelection('client')}
              className="group cursor-pointer bg-background/80 backdrop-blur-sm rounded-2xl border-2 border-strandly-brown/20 hover:border-strandly-brown/40 transition-all duration-500 hover:shadow-2xl hover:-translate-y-2 p-8 lg:p-12 space-y-8"
            >
              <div className="text-center space-y-6">
                <div className="w-24 h-24 mx-auto bg-gradient-to-br from-strandly-brown/20 to-strandly-brown/10 rounded-full flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                  <User className="w-12 h-12 text-strandly-brown" />
                </div>
                <h2 className="text-3xl sm:text-4xl lg:text-5xl font-display text-foreground">
                  I'm a Client
                </h2>
                <p className="text-lg sm:text-xl text-muted-foreground leading-relaxed">
                  Looking for the perfect stylist to care for my Afro hair
                </p>
              </div>

              {/* Client Features */}
              <div className="space-y-4">
                <h3 className="text-xl font-semibold text-foreground mb-4">What you can do:</h3>
                <div className="space-y-3">
                  <div className="flex items-center gap-3 text-muted-foreground">
                    <MapPin className="w-5 h-5 text-strandly-brown flex-shrink-0" />
                    <span>Find stylists near you</span>
                  </div>
                  <div className="flex items-center gap-3 text-muted-foreground">
                    <Calendar className="w-5 h-5 text-strandly-brown flex-shrink-0" />
                    <span>Book appointments easily</span>
                  </div>
                  <div className="flex items-center gap-3 text-muted-foreground">
                    <Star className="w-5 h-5 text-strandly-brown flex-shrink-0" />
                    <span>Read reviews and ratings</span>
                  </div>
                  <div className="flex items-center gap-3 text-muted-foreground">
                    <Heart className="w-5 h-5 text-strandly-brown flex-shrink-0" />
                    <span>Save your favorite stylists</span>
                  </div>
                </div>
              </div>

              <div className="pt-4">
                <div className="group/btn w-full bg-strandly-brown text-white rounded-xl hover:bg-strandly-brown/90 transition-all duration-300 shadow-lg hover:shadow-xl flex items-center justify-center gap-3 text-lg sm:text-xl font-semibold py-4">
                  Start as Client
                  <ArrowRight className="w-5 h-5 group-hover/btn:translate-x-1 transition-transform duration-300" />
                </div>
              </div>
            </div>

            {/* Stylist Card */}
            <div 
              onClick={() => handleUserTypeSelection('stylist')}
              className="group cursor-pointer bg-background/80 backdrop-blur-sm rounded-2xl border-2 border-strandly-brown/20 hover:border-strandly-brown/40 transition-all duration-500 hover:shadow-2xl hover:-translate-y-2 p-8 lg:p-12 space-y-8"
            >
              <div className="text-center space-y-6">
                <div className="w-24 h-24 mx-auto bg-gradient-to-br from-strandly-brown/20 to-strandly-brown/10 rounded-full flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                  <Scissors className="w-12 h-12 text-strandly-brown" />
                </div>
                <h2 className="text-3xl sm:text-4xl lg:text-5xl font-display text-foreground">
                  I'm a Stylist
                </h2>
                <p className="text-lg sm:text-xl text-muted-foreground leading-relaxed">
                  Ready to showcase my skills and grow my business
                </p>
              </div>

              {/* Stylist Features */}
              <div className="space-y-4">
                <h3 className="text-xl font-semibold text-foreground mb-4">What you can do:</h3>
                <div className="space-y-3">
                  <div className="flex items-center gap-3 text-muted-foreground">
                    <Users className="w-5 h-5 text-strandly-brown flex-shrink-0" />
                    <span>Connect with new clients</span>
                  </div>
                  <div className="flex items-center gap-3 text-muted-foreground">
                    <Calendar className="w-5 h-5 text-strandly-brown flex-shrink-0" />
                    <span>Manage your schedule</span>
                  </div>
                  <div className="flex items-center gap-3 text-muted-foreground">
                    <Star className="w-5 h-5 text-strandly-brown flex-shrink-0" />
                    <span>Build your reputation</span>
                  </div>
                  <div className="flex items-center gap-3 text-muted-foreground">
                    <Heart className="w-5 h-5 text-strandly-brown flex-shrink-0" />
                    <span>Showcase your portfolio</span>
                  </div>
                </div>
              </div>

              <div className="pt-4">
                <div className="group/btn w-full bg-strandly-brown text-white rounded-xl hover:bg-strandly-brown/90 transition-all duration-300 shadow-lg hover:shadow-xl flex items-center justify-center gap-3 text-lg sm:text-xl font-semibold py-4">
                  Start as Stylist
                  <ArrowRight className="w-5 h-5 group-hover/btn:translate-x-1 transition-transform duration-300" />
                </div>
              </div>
            </div>
          </div>

          {/* Additional Info */}
          <div className="text-center space-y-6">
            <div className="space-y-4">
              <p className="text-lg text-muted-foreground">
                Already have an account?{' '}
                <button
                  onClick={() => navigate('/sign-in')}
                  className="font-semibold text-strandly-brown hover:text-strandly-brown/80 transition-colors duration-200 underline decoration-2 underline-offset-4"
                >
                  Sign in here
                </button>
              </p>
              <p className="text-lg text-muted-foreground">
                New to Strandly?{' '}
                <button
                  onClick={() => navigate('/signup')}
                  className="font-semibold text-strandly-brown hover:text-strandly-brown/80 transition-colors duration-200 underline decoration-2 underline-offset-4"
                >
                  Create an account
                </button>
              </p>
            </div>
            
            {/* Trust Indicators */}
            <div className="flex flex-wrap justify-center items-center gap-8 pt-8 border-t border-strandly-brown/20">
              <div className="text-center">
                <div className="text-2xl font-bold text-strandly-brown">500+</div>
                <div className="text-sm text-muted-foreground">Stylists</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-strandly-brown">10K+</div>
                <div className="text-sm text-muted-foreground">Happy Clients</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-strandly-brown">15+</div>
                <div className="text-sm text-muted-foreground">Cities</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-strandly-brown">4.9★</div>
                <div className="text-sm text-muted-foreground">Average Rating</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ClientDiscovery;
