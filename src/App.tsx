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
import { UnifiedAuthProvider } from "./contexts/UnifiedAuthContext";
import EditStylistProfile from "./pages/EditStylistProfile";
import EditClientProfile from "./pages/EditClientProfile";
import { ClerkUserMetadataUpdater } from "./components/auth/ClerkUserMetadataUpdater";
import { StylistDataVerification } from "./components/admin/StylistDataVerification";
import { ForceUserTypeSetter } from "./components/debug/ForceUserTypeSetter";
import { UserCreationDebugger } from "./components/debug/UserCreationDebugger";
import { DynamicProfileRoute } from "./components/DynamicProfileRoute";
import SSOCallback from "./pages/SSOCallback";
import AuthErrorBoundary from "./components/auth/AuthErrorBoundary";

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
          <UnifiedAuthProvider>
            <ClerkUserMetadataUpdater>
              <TooltipProvider>
              <div className="prevent-flicker">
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
                  element={
                    <AuthErrorBoundary>
                      <SignInPage />
                    </AuthErrorBoundary>
                  }
                />
                <Route 
                  path="/login/sso-callback"
                  element={
                    <AuthErrorBoundary>
                      <SSOCallback />
                    </AuthErrorBoundary>
                  }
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
                  element={<ImagesPage />}
                />
                <Route 
                  path="/onboarding/stylist/complete" 
                  element={<ProtectedRoute><CompletePage /></ProtectedRoute>}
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
                {/* Dynamic profile route based on user type */}
                <Route 
                  path="/profile" 
                  element={<ProtectedRoute><DynamicProfileRoute /></ProtectedRoute>}
                />
                
                {/* Debug Routes */}
                <Route 
                  path="/debug/force-user-type" 
                  element={<ProtectedRoute><ForceUserTypeSetter /></ProtectedRoute>}
                />
                <Route 
                  path="/debug/user-creation" 
                  element={<ProtectedRoute><UserCreationDebugger /></ProtectedRoute>}
                />
                
                {/* Admin/Verification Routes */}
                <Route 
                  path="/admin/verify-stylist-data" 
                  element={<ProtectedRoute><StylistDataVerification /></ProtectedRoute>}
                />

                {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
                <Route path="*" element={<NotFound />} />
                </Routes>
              </div>
            </TooltipProvider>
            </ClerkUserMetadataUpdater>
          </UnifiedAuthProvider>
        </ClerkProviderWithNavigate>
      </BrowserRouter>
    </QueryClientProvider>
  </ErrorBoundary>
);

export default App;
