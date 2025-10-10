import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { ClerkProviderWithNavigate } from "@/providers/ClerkProvider";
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
// import SpecialtiesPage from "./pages/onboarding/stylist/SpecialtiesPage";
import ServicesPage from "./pages/onboarding/stylist/ServicesPage";
import BioPage from "./pages/onboarding/stylist/BioPage";
import SignupPage from "./pages/onboarding/stylist/SignupPage";
import ImagesPage from "./pages/onboarding/stylist/ImagesPage";
import CompletePage from "./pages/onboarding/stylist/CompletePage";
import { StylistRoute } from "./components/auth/StylistRoute";
import { ProtectedRoute } from "./components/auth/ProtectedRoute";
import { UnifiedAuthProvider } from "./contexts/UnifiedAuthContext";
import EditStylistProfile from "./pages/EditStylistProfile";
import EditClientProfile from "./pages/EditClientProfile";
import { ClerkUserMetadataUpdater } from "./components/auth/ClerkUserMetadataUpdater";
import { StylistDataVerification } from "./components/admin/StylistDataVerification";
import { ForceUserTypeSetter } from "./components/debug/ForceUserTypeSetter";
import { UserCreationDebugger } from "./components/debug/UserCreationDebugger";
import SSOCallback from "./pages/SSOCallback";
import AuthErrorBoundary from "./components/auth/AuthErrorBoundary";
import StylistDashboard from "./pages/dashboard/StylistDashboard";
import ClientDashboard from "./pages/dashboard/ClientDashboard";
import { NavigationController } from "./hooks/useUserNavigation";
import { UserTypeDetector } from "./components/auth/UserTypeDetector";
import AuthTest from "./pages/AuthTest";
import FavoritesPage from "./components/favorites/FavoritesPage";

const queryClient = new QueryClient();

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <BrowserRouter>
          <ClerkProviderWithNavigate>
            <UnifiedAuthProvider>
              <ClerkUserMetadataUpdater children={undefined} />
              <UserTypeDetector>
                <NavigationController />
                <AuthErrorBoundary>
                <ErrorBoundary>
                  <Routes>
                    <Route path="/" element={<Index />} />
                    <Route path="/search" element={<Search />} />
                    <Route path="/favorites" element={<FavoritesPage />} />
                    <Route path="/stylists/:id" element={<StylistProfile />} />
                    <Route path="/book/:id" element={<BookingDemo />} />
                    <Route path="/portfolio-demo" element={<PortfolioDemo />} />
                    <Route path="/blog" element={<BlogPage />} />
                    <Route path="/blog/:slug" element={<BlogPost />} />

                    {/* Auth Routes */}
                    <Route path="/sign-in/*" element={<SignInPage />} />
                    <Route path="/sign-up/*" element={<SignUpChooserPage />} />
                    <Route path="/sign-up/client/*" element={<SignUpClientPage />} />
                    <Route path="/sign-up/stylist" element={<Navigate to="/onboarding/stylist/personal" replace />} />
                    <Route path="/sso-callback" element={<SSOCallback />} />

                    {/* Onboarding Routes */}
                    <Route path="/onboarding/client" element={<ProtectedRoute userType="client"><OnboardingClientPage /></ProtectedRoute>} />
                    <Route path="/onboarding/stylist/personal" element={<PersonalPage />} />
                    <Route path="/onboarding/stylist/professional" element={<ProfessionalPage />} />
                    {/* <Route path="/onboarding/stylist/specialties" element={<SpecialtiesPage />} /> */}
                    <Route path="/onboarding/stylist/services" element={<ServicesPage />} />
                    <Route path="/onboarding/stylist/bio" element={<BioPage />} />
                    <Route path="/onboarding/stylist/signup" element={<SignupPage />} />
                    <Route path="/onboarding/stylist/images" element={<ImagesPage />} />
                    <Route path="/onboarding/stylist/complete" element={<CompletePage />} />
                    
                    {/* Authenticated Routes */}
                    <Route path="/settings" element={<ProtectedRoute><Settings /></ProtectedRoute>} />
                    <Route path="/edit-stylist-profile" element={<ProtectedRoute userType="stylist"><EditStylistProfile /></ProtectedRoute>} />
                    <Route path="/edit-client-profile" element={<ProtectedRoute userType="client"><EditClientProfile /></ProtectedRoute>} />
                    
                    {/* Dashboard Routes */}
                    <Route path="/dashboard" element={<Navigate to="/dashboard/stylist" replace />} />
                    <Route path="/dashboard/stylist" element={<StylistRoute><StylistDashboard /></StylistRoute>} />
                    <Route path="/dashboard/client" element={<ProtectedRoute userType="client"><ClientDashboard /></ProtectedRoute>} />

                    {/* Admin Routes */}
                    <Route path="/admin/verify-stylists" element={<ProtectedRoute><StylistDataVerification /></ProtectedRoute>} />

                    {/* Debug Routes */}
                    <Route path="/debug/force-user-type" element={<ForceUserTypeSetter />} />
                    <Route path="/debug/user-creation" element={<UserCreationDebugger />} />
                    <Route path="/auth-test" element={<AuthTest />} />

                    <Route path="*" element={<NotFound />} />
                  </Routes>
                </ErrorBoundary>
                </AuthErrorBoundary>
              </UserTypeDetector>
              <Sonner />
              <Toaster />
            </UnifiedAuthProvider>
          </ClerkProviderWithNavigate>
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
