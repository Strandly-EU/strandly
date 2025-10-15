import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Heart, Search, Users, CheckCircle } from 'lucide-react';
import { useFavorites } from '@/hooks/useFavorites';
import { StylistCard } from '@/components/ui/stylist-card';
import { useNavigate } from 'react-router-dom';

const FavoritesPage: React.FC = () => {
  const { favorites, loading } = useFavorites();
  const navigate = useNavigate();

  if (loading) {
    return (
      <div className="min-h-screen bg-background py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-strandly-brown mx-auto"></div>
            <p className="text-muted-foreground mt-4">Loading your favorites...</p>
          </div>
        </div>
      </div>
    );
  }

  if (favorites.length === 0) {
    return (
      <div className="min-h-screen bg-background py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center py-12">
            <div className="w-24 h-24 bg-strandly-brown/10 rounded-full flex items-center justify-center mx-auto mb-6">
              <Heart className="w-12 h-12 text-strandly-brown" />
            </div>
            <h2 className="text-3xl font-display font-bold text-foreground mb-4">
              No Favorites Yet
            </h2>
            <p className="text-lg text-muted-foreground mb-8 max-w-md mx-auto">
              Start exploring stylists and add them to your favorites to see them here!
            </p>
            <Button
              onClick={() => navigate('/search')}
              variant="hero"
              size="lg"
              className="bg-strandly-brown hover:bg-strandly-brown/90 text-white"
            >
              <Search className="w-5 h-5 mr-2" />
              Explore Stylists
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-4xl font-display font-bold text-foreground mb-2">
                My Favorites
              </h1>
              <p className="text-lg text-muted-foreground">
                {favorites.length} {favorites.length === 1 ? 'stylist' : 'stylists'} saved
              </p>
            </div>
            <Button
              onClick={() => navigate('/search')}
              variant="hero-outline"
              size="lg"
            >
              <Search className="w-5 h-5 mr-2" />
              Find More Stylists
            </Button>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6 mb-8">
          <Card className="bg-background border-strandly-brown/30 shadow-warm">
            <CardContent className="p-4 sm:p-6">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-strandly-brown/10 rounded-lg">
                  <Heart className="w-5 h-5 text-strandly-brown" />
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Total Favorites</p>
                  <p className="text-2xl font-bold text-foreground">{favorites.length}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-background border-strandly-brown/30 shadow-warm">
            <CardContent className="p-4 sm:p-6">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-green-500/10 rounded-lg">
                  <CheckCircle className="w-5 h-5 text-green-500" />
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Verified Stylists</p>
                  <p className="text-2xl font-bold text-foreground">
                    {favorites.filter(fav => fav.is_verified).length}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-background border-strandly-brown/30 shadow-warm">
            <CardContent className="p-4 sm:p-6">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-blue-500/10 rounded-lg">
                  <Users className="w-5 h-5 text-blue-500" />
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Business Accounts</p>
                  <p className="text-2xl font-bold text-foreground">
                    {favorites.filter(fav => fav.business_name).length}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Favorites Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6">
          {favorites.map((favorite) => {

            return (
              <StylistCard
                key={favorite.id}
                stylist={{
                  id: favorite.id,
                  name: favorite.business_name || `${favorite.first_name || ''} ${favorite.last_name || ''}`.trim(),
                  business_name: favorite.business_name,
                  headline: favorite.headline,
                  rating: favorite.ratings,
                  total_reviews: favorite.total_reviews,
                  image: favorite.cover_image ? `${import.meta.env.VITE_DIRECTUS_URL}/assets/${favorite.cover_image}?access_token=${import.meta.env.VITE_DIRECTUS_TOKEN}` : undefined,
                  isBusiness: Boolean(favorite.business_name),
                  isOnline: favorite.is_online,
                  is_verified: favorite.is_verified,
                  specialties: favorite.specialities,
                  bio: favorite.bio,
                  years_experience: favorite.years_experience,
                  total_bookings: favorite.total_bookings,
                }}
                showFavoriteButton={true}
                showTopRatedBadge={true}
              />
            );
          })}
        </div>

        {/* Load More Button (if needed) */}
        {favorites.length > 0 && (
          <div className="text-center mt-8">
            <Button
              onClick={() => navigate('/search')}
              variant="hero-outline"
              size="lg"
            >
              <Search className="w-5 h-5 mr-2" />
              Discover More Stylists
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};

export default FavoritesPage;
