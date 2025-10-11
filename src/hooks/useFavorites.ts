import { useState, useEffect } from 'react';
import { useUser } from '@clerk/clerk-react';
// import { simpleDirectusApi } from '@/lib/simple-directus-api'; // Not used in this hook
import { useToastSimple } from '@/hooks/use-toast-simple';

export interface FavoriteStylist {
  id: string;
  stylist_id: string;
  client_id: string;
  date_created: string;
  stylist?: {
    id: string;
    first_name?: string;
    last_name?: string;
    business_name?: string;
    headline?: string;
    ratings: number;
    total_reviews: number;
    cover_image?: string;
    specialities?: string[];
    is_online?: boolean;
    is_verified?: boolean;
    bio?: string;
    years_experience?: number;
    total_bookings?: number;
  };
}

export function useFavorites() {
  const { user } = useUser();
  const { showSuccess, showError } = useToastSimple();
  const [favorites, setFavorites] = useState<FavoriteStylist[]>([]);
  const [loading, setLoading] = useState(true);
  const [isToggling, setIsToggling] = useState<string | null>(null);

  // Fetch user's favorite stylists
  const fetchFavorites = async () => {
    if (!user?.id) {
      setFavorites([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      
      // Add timeout to prevent infinite loading
      const timeoutId = setTimeout(() => {
        console.error('❌ Favorites fetch timeout');
        setFavorites([]);
        setLoading(false);
      }, 10000); // 10 second timeout
      
      const response = await fetch(
        `${import.meta.env.VITE_DIRECTUS_URL || '/api'}/items/client_favorites?filter[client_id][_eq]=${user.id}&fields=*,stylist_id.*`,
        {
          headers: {
            'Authorization': `Bearer ${import.meta.env.VITE_DIRECTUS_TOKEN}`,
            'Content-Type': 'application/json',
          },
        }
      );

      clearTimeout(timeoutId); // Clear timeout on success

      if (response.ok) {
        const data = await response.json();
        setFavorites(data.data || []);
      } else if (response.status === 500) {
        // Collection might not exist yet, silently handle this
        console.log('Favorites collection not available yet, using empty array');
        setFavorites([]);
      } else {
        console.error('Failed to fetch favorites:', response.status, response.statusText);
        // Don't show error toast for favorites as it's not critical
        setFavorites([]);
      }
    } catch (error) {
      console.error('Error fetching favorites:', error);
      // Don't show error toast for favorites as it's not critical
      setFavorites([]);
    } finally {
      setLoading(false);
    }
  };

  // Add stylist to favorites
  const addToFavorites = async (stylistId: string) => {
    if (!user?.id) {
      showError('Please log in to add favorites');
      return false;
    }

    setIsToggling(stylistId);
    try {
      const response = await fetch(`${import.meta.env.VITE_DIRECTUS_URL || '/api'}/items/client_favorites`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${import.meta.env.VITE_DIRECTUS_TOKEN}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          client_id: user.id,
          stylist_id: stylistId,
        }),
      });

      if (response.ok) {
        await fetchFavorites();
        showSuccess('Added to favorites!');
        return true;
      } else {
        const errorData = await response.json();
        throw new Error(errorData.errors?.[0]?.message || 'Failed to add to favorites');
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
      // Find the favorite record
      const favorite = favorites.find(fav => fav.stylist_id === stylistId);
      if (!favorite) {
        throw new Error('Favorite not found');
      }

      const response = await fetch(
        `${import.meta.env.VITE_DIRECTUS_URL || '/api'}/items/client_favorites/${favorite.id}`,
        {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${import.meta.env.VITE_DIRECTUS_TOKEN}`,
          },
        }
      );

      if (response.ok) {
        await fetchFavorites();
        showSuccess('Removed from favorites');
        return true;
      } else {
        throw new Error('Failed to remove from favorites');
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
    const isFavorited = favorites.some(fav => fav.stylist_id === stylistId);
    
    if (isFavorited) {
      return await removeFromFavorites(stylistId);
    } else {
      return await addToFavorites(stylistId);
    }
  };

  // Check if stylist is favorited
  const isFavorited = (stylistId: string) => {
    return favorites.some(fav => fav.stylist_id === stylistId);
  };

  // Load favorites on mount
  useEffect(() => {
    fetchFavorites();
  }, [user?.id]);

  return {
    favorites,
    loading,
    isToggling,
    addToFavorites,
    removeFromFavorites,
    toggleFavorite,
    isFavorited,
    refetch: fetchFavorites,
  };
}
