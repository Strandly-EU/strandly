import { useState, useEffect, useCallback } from 'react';
import { useUser } from '@clerk/clerk-react';
import { simpleDirectusApi } from '@/lib/simple-directus-api';
import { useToastSimple } from '@/hooks/use-toast-simple';

export interface FavoriteStylist {
  id: string;
  first_name?: string;
  last_name?: string;
  business_name?: string;
  headline?: string;
  ratings?: number;
  total_reviews?: number;
  cover_image?: string;
  specialities?: string[];
  is_online?: boolean;
  is_verified?: boolean;
  bio?: string;
  years_experience?: number;
  total_bookings?: number;
  date_added?: string;
}

export function useFavorites() {
  const { user } = useUser();
  const { showSuccess, showError } = useToastSimple();
  const [favorites, setFavorites] = useState<FavoriteStylist[]>([]);
  const [loading, setLoading] = useState(true);
  const [isToggling, setIsToggling] = useState<string | null>(null);
  const [hasError, setHasError] = useState(false);

  // Fetch user's favorite stylists from user_profiles table
  const fetchFavorites = useCallback(async () => {
    if (!user?.id) {
      setFavorites([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setHasError(false);
      
      // Get user profile with favorite_stylists
      const profiles = await simpleDirectusApi.readItems('user_profiles', {
        filter: { id: { _eq: user.id } },
        fields: ['favorite_stylists']
      });

      if (profiles && profiles.length > 0) {
        const favoriteStylistIds = profiles[0].favorite_stylists || [];
        
        if (favoriteStylistIds.length > 0) {
          // Fetch full stylist data for each favorite
          const stylistPromises = favoriteStylistIds.map(async (stylistId: string) => {
            try {
              const stylists = await simpleDirectusApi.readItems('stylist_profiles', {
                filter: { id: { _eq: stylistId } },
                fields: ['id', 'first_name', 'last_name', 'business_name', 'headline', 'ratings', 'total_reviews', 'cover_image', 'specialities', 'is_online', 'is_verified', 'bio', 'years_experience', 'total_bookings']
              });
              return stylists && stylists.length > 0 ? stylists[0] : null;
            } catch (error) {
              console.warn(`Failed to fetch stylist ${stylistId}:`, error);
              return null;
            }
          });

          const stylists = await Promise.all(stylistPromises);
          const validStylists = stylists.filter(stylist => stylist !== null);
          setFavorites(validStylists);
        } else {
          setFavorites([]);
        }
      } else {
        setFavorites([]);
      }
    } catch (error) {
      console.error('Error fetching favorites:', error);
      setFavorites([]);
      setHasError(true);
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  // Add stylist to favorites
  const addToFavorites = async (stylistId: string) => {
    if (!user?.id) {
      showError('Please log in to add favorites');
      return false;
    }

    setIsToggling(stylistId);
    try {
      // Get current user profile
      const profiles = await simpleDirectusApi.readItems('user_profiles', {
        filter: { id: { _eq: user.id } },
        fields: ['favorite_stylists']
      });

      if (profiles && profiles.length > 0) {
        const currentFavorites = profiles[0].favorite_stylists || [];
        
        // Check if already favorited
        if (currentFavorites.includes(stylistId)) {
          showError('Stylist is already in your favorites');
          return false;
        }

        // Add to favorites array
        const updatedFavorites = [...currentFavorites, stylistId];
        
        // Update user profile
        await simpleDirectusApi.updateItem('user_profiles', user.id, {
          favorite_stylists: updatedFavorites
        });

        await fetchFavorites();
        showSuccess('Added to favorites!');
        return true;
      } else {
        throw new Error('User profile not found');
      }
    } catch (error) {
      console.error('Error adding to favorites:', error);
      showError('Failed to add to favorites. Please try again.');
      return false;
    } finally {
      setIsToggling(null);
    }
  };

  // Remove stylist from favorites
  const removeFromFavorites = async (stylistId: string) => {
    if (!user?.id) {
      showError('Please log in to manage favorites');
      return false;
    }

    setIsToggling(stylistId);
    try {
      // Get current user profile
      const profiles = await simpleDirectusApi.readItems('user_profiles', {
        filter: { id: { _eq: user.id } },
        fields: ['favorite_stylists']
      });

      if (profiles && profiles.length > 0) {
        const currentFavorites = profiles[0].favorite_stylists || [];
        
        // Check if favorited
        if (!currentFavorites.includes(stylistId)) {
          showError('Stylist is not in your favorites');
          return false;
        }

        // Remove from favorites array
        const updatedFavorites = currentFavorites.filter(id => id !== stylistId);
        
        // Update user profile
        await simpleDirectusApi.updateItem('user_profiles', user.id, {
          favorite_stylists: updatedFavorites
        });

        await fetchFavorites();
        showSuccess('Removed from favorites');
        return true;
      } else {
        throw new Error('User profile not found');
      }
    } catch (error) {
      console.error('Error removing from favorites:', error);
      showError('Failed to remove from favorites. Please try again.');
      return false;
    } finally {
      setIsToggling(null);
    }
  };

  // Toggle favorite status
  const toggleFavorite = async (stylistId: string) => {
    const isFavorited = favorites.some(fav => fav.id === stylistId);
    
    if (isFavorited) {
      return await removeFromFavorites(stylistId);
    } else {
      return await addToFavorites(stylistId);
    }
  };

  // Check if stylist is favorited
  const isFavorited = (stylistId: string) => {
    return favorites.some(fav => fav.id === stylistId);
  };

  // Load favorites on mount
  useEffect(() => {
    fetchFavorites();
  }, [fetchFavorites]);

  return {
    favorites,
    loading,
    isToggling,
    hasError,
    addToFavorites,
    removeFromFavorites,
    toggleFavorite,
    isFavorited,
    refetch: fetchFavorites,
  };
}
