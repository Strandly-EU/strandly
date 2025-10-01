import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";

import SignInPage from "./pages/SignInPage";
import ErrorBoundary from "@/components/ErrorBoundary";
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
import SignUpPage from "./pages/SignUpPage";

const queryClient = new QueryClient();

import { ClerkProviderWithNavigate } from "@/providers/ClerkProvider";
import { Suspense } from "react";

const App = () => (
  <BrowserRouter
    future={{
      v7_startTransition: true,
      v7_relativeSplatPath: true,
    }}
  >
    <ClerkProviderWithNavigate>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <ErrorBoundary>
            <Suspense fallback={<div>Loading...</div>}>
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
                  path="/sign-in/*"
                  element={<SignInPage />}
                />
                <Route
                  path="/sign-up/*"
                  element={<SignUpPage />}
                />
                
                {/* User Profile Routes */}
                <Route 
                  path="/stylist/profile" 
                  element={<UserProfile />}
                />
                <Route 
                  path="/client/profile" 
                  element={<UserProfile />}
                />
                
                {/* Protected User Routes */}
                <Route 
                  path="/bookings" 
                  element={<Bookings />}
                />
                <Route 
                  path="/settings" 
                  element={<Settings />}
                />
                <Route 
                  path="/profile" 
                  element={<UserProfile />}
                />
                
                {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
                <Route path="*" element={<NotFound />} />
              </Routes>
            </Suspense>
          </ErrorBoundary>
        </TooltipProvider>
      </QueryClientProvider>
    </ClerkProviderWithNavigate>
  </BrowserRouter>
);
export default App;
