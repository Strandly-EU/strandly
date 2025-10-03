import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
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
import Bookings from "./pages/Bookings";
import Settings from "./pages/Settings";
import UserProfile from "./pages/UserProfile";
import SignUpChooserPage from "./pages/SignUpChooserPage";
import SignUpClientPage from "./pages/SignUpClientPage";
import OnboardingClientPage from "./pages/onboarding/client/OnboardingClientPage";
import PersonalPage from "./pages/onboarding/stylist/PersonalPage";
import ProfessionalPage from "./pages/onboarding/stylist/ProfessionalPage";
import SpecialtiesPage from "./pages/onboarding/stylist/SpecialtiesPage";
import BioPage from "./pages/onboarding/stylist/BioPage";
import SignupPage from "./pages/onboarding/stylist/SignupPage";
import ImagesPage from "./pages/onboarding/stylist/ImagesPage";
import { ProtectedRoute } from "./components/auth/ProtectedRoute";
import { AuthProvider } from "./contexts/FinalAuthContext";
import EditStylistProfile from "./pages/EditStylistProfile";
import EditClientProfile from "./pages/EditClientProfile";
import { ClerkUserMetadataUpdater } from "./components/auth/ClerkUserMetadataUpdater";

const queryClient = new QueryClient();

const App = () => (
  <ErrorBoundary>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter
        future={{
          v7_startTransition: true,
          v7_relativeSplatPath: true,
        }}
      >
        <ClerkProviderWithNavigate>
          <AuthProvider>
            <ClerkUserMetadataUpdater>
              <TooltipProvider>
              <Toaster />
              <Sonner />
              <Routes>
                <Route path="/" element={<Index />} />
                <Route path="/search" element={<Search />} />
                <Route path="/stylists/:id" element={<StylistProfile />} />
                <Route path="/booking/:id" element={<BookingDemo />} />
                <Route path="/booking-demo" element={<BookingDemo />} />
                <Route path="/portfolio-demo" element={<PortfolioDemo />} />
                <Route path="/blog" element={<BlogPage />} />
                <Route path="/blog/:slug" element={<BlogPost />} />
                
                {/* Authentication Routes */}
                <Route 
                  path="/login"
                  element={<SignInPage />}
                />
                <Route
                  path="/sign-up"
                  element={<SignUpChooserPage />}
                />
                <Route
                  path="/sign-up/client"
                  element={<SignUpClientPage />}
                />
                <Route
                  path="/sign-up/stylist"
                  element={<PersonalPage />}
                />
                <Route
                  path="/onboarding/stylist/personal"
                  element={<PersonalPage />}
                />
                <Route
                  path="/onboarding/stylist/professional"
                  element={<ProfessionalPage />}
                />
                <Route
                  path="/onboarding/stylist/specialties"
                  element={<SpecialtiesPage />}
                />
                <Route
                  path="/onboarding/stylist/bio"
                  element={<BioPage />}
                />
                <Route
                  path="/onboarding/stylist/signup/*"
                  element={<SignupPage />}
                />
                <Route 
                  path="/onboarding/stylist/images" 
                  element={<ProtectedRoute><ImagesPage /></ProtectedRoute>}
                />
                <Route 
                  path="/onboarding/client" 
                  element={<ProtectedRoute><OnboardingClientPage /></ProtectedRoute>}
                />
                
                <Route 
                  path="/settings" 
                  element={<ProtectedRoute><Settings /></ProtectedRoute>}
                />
                
                <Route 
                  path="/edit-stylist-profile" 
                  element={<ProtectedRoute userType="stylist"><EditStylistProfile /></ProtectedRoute>}
                />
                <Route 
                  path="/edit-client-profile" 
                  element={<ProtectedRoute userType="client"><EditClientProfile /></ProtectedRoute>}
                />

                {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
                <Route path="*" element={<NotFound />} />
              </Routes>
            </TooltipProvider>
            </ClerkUserMetadataUpdater>
          </AuthProvider>
        </ClerkProviderWithNavigate>
      </BrowserRouter>
    </QueryClientProvider>
  </ErrorBoundary>
);

export default App;
