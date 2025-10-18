import React from 'react';
import { useNavigate } from 'react-router-dom';
import { User, Scissors, ArrowRight, Users } from 'lucide-react';

const AuthLanding: React.FC = () => {
  const navigate = useNavigate();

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
        <div className="max-w-2xl w-full space-y-12 animate-fade-in">
          {/* Header Section */}
          <div className="text-center space-y-8">
            <div className="space-y-4">
              <h1 className="text-5xl sm:text-6xl lg:text-7xl font-display text-foreground">
                Welcome to Strandly
              </h1>
              <p className="text-xl sm:text-2xl text-muted-foreground max-w-2xl mx-auto leading-relaxed">
                The premier platform connecting clients with professional Afro hair stylists across Europe
              </p>
            </div>
          </div>

          {/* Main Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-4 sm:gap-6 justify-center items-center">
            {/* Signup Button */}
            <button
              onClick={() => navigate('/signup')}
              className="group w-full sm:w-auto px-8 py-4 sm:py-5 bg-strandly-brown text-white rounded-xl hover:bg-strandly-brown/90 transition-all duration-300 shadow-lg hover:shadow-xl hover:-translate-y-0.5 flex items-center justify-center gap-3 text-lg sm:text-xl font-semibold"
            >
              <Users className="w-6 h-6 sm:w-7 sm:h-7" />
              Join Strandly
              <ArrowRight className="w-5 h-5 sm:w-6 sm:h-6 group-hover:translate-x-1 transition-transform duration-300" />
            </button>

            {/* Login Button */}
            <button
              onClick={() => navigate('/sign-in')}
              className="group w-full sm:w-auto px-8 py-4 sm:py-5 bg-background border-2 border-strandly-brown text-strandly-brown rounded-xl hover:bg-strandly-brown/5 transition-all duration-300 shadow-lg hover:shadow-xl hover:-translate-y-0.5 flex items-center justify-center gap-3 text-lg sm:text-xl font-semibold"
            >
              <User className="w-6 h-6 sm:w-7 sm:h-7" />
              Login
              <ArrowRight className="w-5 h-5 sm:w-6 sm:h-6 group-hover:translate-x-1 transition-transform duration-300" />
            </button>
          </div>

          {/* Feature Highlights */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 sm:gap-8 mt-16">
            {/* For Clients */}
            <div className="text-center space-y-4 p-6 bg-background/50 rounded-xl border border-strandly-brown/20 backdrop-blur-sm">
              <div className="w-16 h-16 mx-auto bg-strandly-brown/10 rounded-full flex items-center justify-center">
                <User className="w-8 h-8 text-strandly-brown" />
              </div>
              <h3 className="text-xl sm:text-2xl font-display text-foreground">For Clients</h3>
              <p className="text-muted-foreground leading-relaxed">
                Discover talented stylists, book appointments, and get the perfect Afro hair styling you deserve
              </p>
            </div>

            {/* For Stylists */}
            <div className="text-center space-y-4 p-6 bg-background/50 rounded-xl border border-strandly-brown/20 backdrop-blur-sm">
              <div className="w-16 h-16 mx-auto bg-strandly-brown/10 rounded-full flex items-center justify-center">
                <Scissors className="w-8 h-8 text-strandly-brown" />
              </div>
              <h3 className="text-xl sm:text-2xl font-display text-foreground">For Stylists</h3>
              <p className="text-muted-foreground leading-relaxed">
                Showcase your skills, manage your business, and connect with clients who appreciate your expertise
              </p>
            </div>
          </div>

          {/* Additional Info */}
          <div className="text-center space-y-4">
            <p className="text-sm text-muted-foreground">
              Already have an account?{' '}
              <button
                onClick={() => navigate('/sign-in')}
                className="font-medium text-strandly-brown hover:text-strandly-brown/80 transition-colors duration-200 underline decoration-2 "
              >
                Sign in here
              </button>
            </p>
            <p className="text-sm text-muted-foreground">
              New to Strandly?{' '}
              <button
                onClick={() => navigate('/signup')}
                className="font-medium text-strandly-brown hover:text-strandly-brown/80 transition-colors duration-200 underline decoration-2 "
              >
                Create an account
              </button>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AuthLanding;











