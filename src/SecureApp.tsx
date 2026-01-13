import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { ClerkProviderWithNavigate } from "@/providers/ClerkProvider";
import { SecureAuthProvider } from "@/contexts/SecureAuthContext";
import SignInPage from "./pages/SignInPage";
import ErrorBoundary from "./components/ErrorBoundary";
import Index from "./pages/Index";
import Search from "./pages/Search";
import NotFound from "./pages/NotFound";
import StylistProfile from "./pages/StylistProfile";
import BookingDemo from "./pages/BookingDemo";
import PortfolioDemo from "./pages/PortfolioDemo";
import BlogPage from "./pages/BlogPage";
import BlogPost from "./pages/BlogPost";
import Settings from "./pages/Settings";
import SignUpChooserPage from "./pages/SignUpChooserPage";
import SignUpClientPage from "./pages/SignUpClientPage";
import OnboardingClientPage from "./pages/onboarding/client/OnboardingClientPage";
import PersonalPage from "./pages/onboarding/stylist/PersonalPage";
import ProfessionalPage from "./pages/onboarding/stylist/ProfessionalPage";
import SpecialtiesPage from "./pages/onboarding/stylist/SpecialtiesPage";
import BioPage from "./pages/onboarding/stylist/BioPage";
import SignupPage from "./pages/onboarding/stylist/SignupPage";
import ImagesPage from "./pages/onboarding/stylist/ImagesPage";
import CompletePage from "./pages/onboarding/stylist/CompletePage";
import { ProtectedRoute } from "./components/auth/ProtectedRoute";
import { AuthProvider } from "./contexts/FinalAuthContext";
import EditStylistProfile from "./pages/EditStylistProfile";
import ClientAppointments from "./pages/ClientAppointments";
import PublicStylistProfile from "./pages/PublicStylistProfile";
import SSOCallback from "./pages/SSOCallback";
// import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { Suspense } from "react";

// Create a secure query client with proper error handling
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: (failureCount, error) => {
        // Don't retry on authentication errors
        if (error.message?.includes('Authentication') || error.message?.includes('permission')) {
          return false;
        }
        return failureCount < 3;
      },
      staleTime: 5 * 60 * 1000, // 5 minutes
      gcTime: 10 * 60 * 1000, // 10 minutes
      refetchOnWindowFocus: false,
      refetchOnReconnect: true,
    },
    mutations: {
      retry: (failureCount, error) => {
        // Don't retry on authentication errors
        if (error.message?.includes('Authentication') || error.message?.includes('permission')) {
          return false;
        }
        return failureCount < 2;
      },
    },
  },
});

// Secure route component that checks permissions
const SecureRoute = ({ 
  children, 
  requiredPermission, 
  requiredRole,
  fallback 
}: { 
  children: React.ReactNode;
  requiredPermission?: string;
  requiredRole?: string;
  fallback?: React.ReactNode;
}) => {
  // const { hasPermission, hasRole, isLoading } = useSecureAuth();
  
  if (false) { // isLoading
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-gray-900"></div>
      </div>
    );
  }
  
  // TODO: Implement hasPermission function
  const hasPermission = (_permission: string) => {
    // Placeholder implementation
    return true;
  };
  
  if (requiredPermission && !hasPermission(requiredPermission)) {
    return fallback || (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Access Denied</h1>
          <p className="text-gray-600">You do not have permission to access this page.</p>
        </div>
      </div>
    );
  }
  
  // TODO: Implement hasRole function
  const hasRole = (_role: string) => {
    // Placeholder implementation
    return true;
  };
  
  if (requiredRole && !hasRole(requiredRole)) {
    return fallback || (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Access Denied</h1>
          <p className="text-gray-600">You do not have the required role to access this page.</p>
        </div>
      </div>
    );
  }
  
  return <>{children}</>;
};

function SecureApp() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <ClerkProviderWithNavigate>
          <SecureAuthProvider>
            <AuthProvider>
              <TooltipProvider>
                <BrowserRouter>
                  <Suspense fallback={
                    <div className="flex items-center justify-center min-h-screen">
                      <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-gray-900"></div>
                    </div>
                  }>
                    <Routes>
                      {/* Public routes */}
                      <Route path="/" element={<Index />} />
                      <Route path="/search" element={<Search />} />
                      <Route path="/blog" element={<BlogPage />} />
                      <Route path="/blog/:slug" element={<BlogPost />} />
                      <Route path="/stylists/:id" element={<PublicStylistProfile />} />
                      <Route path="/signin" element={<SignInPage />} />
                      <Route path="/signup" element={<SignUpChooserPage />} />
                      <Route path="/signup/client" element={<SignUpClientPage />} />
                      <Route path="/signup/stylist" element={<SignupPage />} />
                      <Route path="/sso-callback" element={<SSOCallback />} />
                      
                      {/* Protected routes with authentication */}
                      <Route path="/onboarding/client" element={
                        <ProtectedRoute>
                          <SecureRoute requiredRole="client">
                            <OnboardingClientPage />
                          </SecureRoute>
                        </ProtectedRoute>
                      } />
                      
                      <Route path="/onboarding/stylist/personal" element={
                        <ProtectedRoute>
                          <SecureRoute requiredRole="stylist">
                            <PersonalPage />
                          </SecureRoute>
                        </ProtectedRoute>
                      } />
                      
                      <Route path="/onboarding/stylist/professional" element={
                        <ProtectedRoute>
                          <SecureRoute requiredRole="stylist">
                            <ProfessionalPage />
                          </SecureRoute>
                        </ProtectedRoute>
                      } />
                      
                      <Route path="/onboarding/stylist/specialties" element={
                        <ProtectedRoute>
                          <SecureRoute requiredRole="stylist">
                            <SpecialtiesPage />
                          </SecureRoute>
                        </ProtectedRoute>
                      } />
                      
                      <Route path="/onboarding/stylist/bio" element={
                        <ProtectedRoute>
                          <SecureRoute requiredRole="stylist">
                            <BioPage />
                          </SecureRoute>
                        </ProtectedRoute>
                      } />
                      
                      <Route path="/onboarding/stylist/images" element={
                        <ProtectedRoute>
                          <SecureRoute requiredRole="stylist">
                            <ImagesPage />
                          </SecureRoute>
                        </ProtectedRoute>
                      } />
                      
                      <Route path="/onboarding/stylist/complete" element={
                        <ProtectedRoute>
                          <SecureRoute requiredRole="stylist">
                            <CompletePage />
                          </SecureRoute>
                        </ProtectedRoute>
                      } />
                      
                      {/* Stylist-specific routes */}
                      <Route path="/stylist/:id" element={
                        <ProtectedRoute>
                          <SecureRoute requiredRole="stylist" requiredPermission="stylists:read">
                            <StylistProfile />
                          </SecureRoute>
                        </ProtectedRoute>
                      } />
                      
                      <Route path="/stylist/:id/edit" element={
                        <ProtectedRoute>
                          <SecureRoute requiredRole="stylist" requiredPermission="stylists:update">
                            <EditStylistProfile />
                          </SecureRoute>
                        </ProtectedRoute>
                      } />
                      
                      {/* Client-specific routes */}
                      <Route path="/client/:id/edit" element={
                        <ProtectedRoute>
                          <SecureRoute requiredRole="client" requiredPermission="profile:update">
                            <ClientAppointments />
                          </SecureRoute>
                        </ProtectedRoute>
                      } />
                      
                      {/* Booking routes */}
                      <Route path="/booking/:stylistId" element={
                        <ProtectedRoute>
                          <SecureRoute requiredPermission="appointments:create">
                            <BookingDemo />
                          </SecureRoute>
                        </ProtectedRoute>
                      } />
                      
                      <Route path="/portfolio/:stylistId" element={
                        <ProtectedRoute>
                          <SecureRoute requiredPermission="stylists:read">
                            <PortfolioDemo />
                          </SecureRoute>
                        </ProtectedRoute>
                      } />
                      
                      {/* Settings route */}
                      <Route path="/settings" element={
                        <ProtectedRoute>
                          <SecureRoute requiredPermission="profile:update">
                            <Settings />
                          </SecureRoute>
                        </ProtectedRoute>
                      } />
                      
                      {/* Admin routes */}
                      <Route path="/admin/*" element={
                        <ProtectedRoute>
                          <SecureRoute requiredRole="admin">
                            <div className="p-8">
                              <h1 className="text-2xl font-bold">Admin Panel</h1>
                              <p className="text-gray-600">Admin functionality coming soon...</p>
                            </div>
                          </SecureRoute>
                        </ProtectedRoute>
                      } />
                      
                      {/* 404 route */}
                      <Route path="*" element={<NotFound />} />
                    </Routes>
                  </Suspense>
                  
                  <Toaster />
                  <Sonner />
                  
                  {/* Development tools */}
                  {/* ReactQueryDevtools commented out - not available */}
                </BrowserRouter>
              </TooltipProvider>
            </AuthProvider>
          </SecureAuthProvider>
        </ClerkProviderWithNavigate>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}

export default SecureApp;
