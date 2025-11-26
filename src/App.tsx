import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { ClerkProviderWithNavigate } from "@/providers/ClerkProvider";
import ErrorBoundary from "./components/ErrorBoundary";
import Search from "./pages/Search";
import NotFound from "./pages/NotFound";
import StylistProfile from "./pages/StylistProfile";
import BookingDemo from "./pages/BookingDemo";
import PortfolioDemo from "./pages/PortfolioDemo";
import BlogPage from "./pages/BlogPage";
import BlogPost from "./pages/BlogPost";
import FavoritesPage from "./components/favorites/FavoritesPage";
import EditClientProfile from "./pages/EditClientProfile";
import Impressum from "./pages/Impressum";
import Datenschutz from "./pages/Datenschutz";
import Terms from "./pages/Terms";
import Cookies from "./pages/Cookies";
import Contact from "./pages/Contact";
import AboutUs from "./pages/AboutUs";
import { BookingCheckout } from "./pages/BookingCheckout";
import { PaymentSuccess } from "./pages/PaymentSuccess";
import { PaymentCancelled } from "./pages/PaymentCancelled";
import { StripeProvider } from "./providers/StripeProvider";

// New simplified auth pages
import CombinedSignIn from "./pages/auth/CombinedSignIn";
import AuthLanding from "./pages/auth/AuthLanding";
import ClientDiscovery from "./pages/ClientDiscovery";
import ClientDashboard from "./pages/client/ClientDashboard";
import StylistDashboard from "./pages/dashboard/StylistDashboard";
import ConnectOnboarding from "./pages/dashboard/ConnectOnboarding";
import PayoutHistory from "./pages/dashboard/PayoutHistory";
import { OnboardingRedirect } from "./components/auth/OnboardingRedirect";

// Signup pages
import SignUpChooserPage from "./pages/SignUpChooserPage";
import SignUpClientPage from "./pages/SignUpClientPage";
import SignupPage from "./pages/onboarding/stylist/SignupPage";

// Stylist onboarding pages
import PersonalPage from "./pages/onboarding/stylist/PersonalPage";
import ServicesPage from "./pages/onboarding/stylist/ServicesPage";
import AvailabilityPage from "./pages/onboarding/stylist/AvailabilityPage";
import SpecialtiesPage from "./pages/onboarding/stylist/SpecialtiesPage";
import BioPage from "./pages/onboarding/stylist/BioPage";
import ImagesPage from "./pages/onboarding/stylist/ImagesPage";
import OnboardingClientPage from "./pages/onboarding/client/OnboardingClientPage";

// New simplified auth contexts and routes
import { ClientAuthProvider } from "./contexts/ClientAuthContext";
import { StylistAuthProvider } from "./contexts/StylistAuthContext";
import { ClientRoute } from "./components/auth/ClientRoute";
import { StylistRoute } from "./components/auth/StylistRoute";
import { FloatingFeedbackButton } from "./components/feedback/FloatingFeedbackButton";
import BookingsPage from "./pages/Bookings";
import BookingDetailPage from "./pages/client/BookingDetailPage";

const queryClient = new QueryClient();

function App() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <BrowserRouter>
            <ClerkProviderWithNavigate>
              <StripeProvider>
                <Routes>
                  {/* Public Routes */}
                  <Route path="/" element={<ClientDiscovery />} />
                  <Route path="/welcome" element={<AuthLanding />} />
                  <Route path="/search" element={<Search />} />
                  <Route path="/stylists/:id" element={<StylistProfile />} />
                  <Route path="/booking-demo" element={<BookingDemo />} />
                  <Route path="/portfolio-demo" element={<PortfolioDemo />} />
                  <Route path="/blog" element={<BlogPage />} />
                  <Route path="/blog/:slug" element={<BlogPost />} />
                  <Route path="services" element={<ServicesPage />} />
                  <Route path="availability" element={<AvailabilityPage />} />
                  <Route path="specialties" element={<SpecialtiesPage />} />

                  {/* Booking & Payment Routes */}
                  <Route path="/booking/checkout" element={<BookingCheckout />} />
                  <Route path="/booking/success" element={<PaymentSuccess />} />
                  <Route path="/booking/cancel" element={<PaymentCancelled />} />

                  {/* Client Routes */}
                  <Route
                    path="/client/dashboard"
                    element={
                      <ClientAuthProvider>
                        <ClientRoute>
                          <OnboardingRedirect userType="client">
                            <ClientDashboard />
                          </OnboardingRedirect>
                        </ClientRoute>
                      </ClientAuthProvider>
                    }
                  />

                  {/* Add these new booking routes */}
                  <Route
                    path="/bookings"
                    element={
                      <ClientAuthProvider>
                        <ClientRoute>
                          <OnboardingRedirect userType="client" allowIncompleteOnboarding>
                            <BookingsPage />
                          </OnboardingRedirect>
                        </ClientRoute>
                      </ClientAuthProvider>
                    }
                  />
                  <Route
                    path="/bookings/:id"
                    element={
                      <ClientAuthProvider>
                        <ClientRoute>
                          <OnboardingRedirect userType="client" allowIncompleteOnboarding>
                            <BookingDetailPage />
                          </OnboardingRedirect>
                        </ClientRoute>
                      </ClientAuthProvider>
                    }
                  />
                  {/* Legal Pages */}
                  <Route path="/impressum" element={<Impressum />} />
                  <Route path="/datenschutz" element={<Datenschutz />} />
                  <Route path="/terms" element={<Terms />} />
                  <Route path="/cookies" element={<Cookies />} />
                  <Route path="/contact" element={<Contact />} />
                  <Route path="/about-us" element={<AboutUs />} />

                  {/* Debug Routes */}
                  {/* Debug routes removed for production */}

                  {/* Authentication Routes */}
                  <Route path="/sign-in" element={<CombinedSignIn />} />
                  <Route path="/login" element={<Navigate to="/sign-in" replace />} />

                  {/* Signup Routes */}
                  <Route path="/signup" element={<SignUpChooserPage />} />
                  <Route path="/signup/client" element={<SignUpClientPage />} />
                  <Route path="/signup/stylist" element={<PersonalPage />} />
                  <Route path="/discovery" element={<Search />} />
                  <Route
                    path="/client/dashboard"
                    element={
                      <ClientAuthProvider>
                        <ClientRoute>
                          <OnboardingRedirect userType="client">
                            <ClientDashboard />
                          </OnboardingRedirect>
                        </ClientRoute>
                      </ClientAuthProvider>
                    }
                  />
                  <Route
                    path="/favorites"
                    element={
                      <ClientAuthProvider>
                        <ClientRoute>
                          <FavoritesPage />
                        </ClientRoute>
                      </ClientAuthProvider>
                    }
                  />
                  <Route
                    path="/client/edit-profile"
                    element={
                      <ClientAuthProvider>
                        <ClientRoute>
                          <EditClientProfile />
                        </ClientRoute>
                      </ClientAuthProvider>
                    }
                  />

                  {/* Stylist Routes */}
                  <Route
                    path="/stylist/dashboard"
                    element={
                      <StylistAuthProvider>
                        <StylistRoute>
                          <OnboardingRedirect
                            userType="stylist"
                            allowIncompleteOnboarding={true}
                          >
                            <StylistDashboard />
                          </OnboardingRedirect>
                        </StylistRoute>
                      </StylistAuthProvider>
                    }
                  />
                  <Route
                    path="/dashboard/connect-onboarding"
                    element={
                      <StylistAuthProvider>
                        <StylistRoute>
                          <ConnectOnboarding />
                        </StylistRoute>
                      </StylistAuthProvider>
                    }
                  />
                  <Route
                    path="/dashboard/payout-history"
                    element={
                      <StylistAuthProvider>
                        <StylistRoute>
                          <PayoutHistory />
                        </StylistRoute>
                      </StylistAuthProvider>
                    }
                  />

                  {/* Stylist Onboarding Routes */}
                  <Route
                    path="/onboarding/stylist/personal"
                    element={<PersonalPage />}
                  />
                  <Route path="/onboarding/stylist/bio" element={<BioPage />} />
                  <Route
                    path="/onboarding/stylist/images"
                    element={<ImagesPage />}
                  />
                  <Route
                    path="/onboarding/stylist/signup"
                    element={<SignupPage />}
                  />
                  <Route
                    path="/onboarding/client"
                    element={<OnboardingClientPage />}
                  />

                  {/* Redirects for old routes */}
                  <Route
                    path="/dashboard"
                    element={<Navigate to="/client/dashboard" replace />}
                  />
                  <Route
                    path="/dashboard/stylist"
                    element={<Navigate to="/stylist/dashboard" replace />}
                  />
                  <Route
                    path="/profile/edit"
                    element={<Navigate to="/client/edit-profile" replace />}
                  />
                  <Route
                    path="/appointments"
                    element={<Navigate to="/stylist/dashboard" replace />}
                  />

                  {/* 404 */}
                  <Route path="*" element={<NotFound />} />
                </Routes>
              </StripeProvider>
              <Toaster />
              <Sonner />
              <FloatingFeedbackButton />
            </ClerkProviderWithNavigate>
          </BrowserRouter>
        </TooltipProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}

export default App;
