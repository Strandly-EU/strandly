import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { simpleDirectusApi } from '@/lib/simple-directus-api';
import { useToastSimple } from '@/hooks/use-toast-simple';

export function useReviews(stylistId: number) {
  const queryClient = useQueryClient();
  const { showSuccess, showError } = useToastSimple();

  // Query for fetching reviews
  const {
    data: reviews = [],
    isLoading: loading,
    error,
    refetch
  } = useQuery<any[], Error>({
    queryKey: ['stylistReviews', stylistId],
    queryFn: async () => {
      console.log('🔍 Fetching reviews for stylist:', stylistId);
      const reviewsData = await simpleDirectusApi.getStylistReviews(stylistId);
      console.log('📦 Reviews data received:', reviewsData);
      return reviewsData;
    },
    enabled: !!stylistId,
    staleTime: 5 * 60 * 1000, // 5 minutes
    cacheTime: 10 * 60 * 1000, // 10 minutes
    retry: 3,
    retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
  });

  // Mutation for adding review response
  const addResponseMutation = useMutation<any, Error, { reviewId: string; response: string }>({
    mutationFn: async ({ reviewId, response }) => {
      console.log('💬 Adding review response:', reviewId);
      const updatedReview = await simpleDirectusApi.addReviewResponse(reviewId, response);
      console.log('✅ Review response added:', updatedReview);
      return updatedReview;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['stylistReviews', stylistId] });
      showSuccess('Reply posted successfully!');
    },
    onError: (error) => {
      console.error('Failed to add review response:', error);
      showError('Failed to post reply');
    },
  });

  // Mutation for flagging review
  const flagReviewMutation = useMutation<any, Error, string>({
    mutationFn: async (reviewId) => {
      console.log('🚩 Flagging review:', reviewId);
      const flaggedReview = await simpleDirectusApi.flagReview(reviewId);
      console.log('✅ Review flagged:', flaggedReview);
      return flaggedReview;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['stylistReviews', stylistId] });
      showSuccess('Review flagged for review');
    },
    onError: (error) => {
      console.error('Failed to flag review:', error);
      showError('Failed to flag review');
    },
  });

  // Helper functions
  const addReviewResponse = async (reviewId: string, response: string) => {
    return addResponseMutation.mutateAsync({ reviewId, response });
  };

  const flagReview = async (reviewId: string) => {
    return flagReviewMutation.mutateAsync(reviewId);
  };

  // Calculate stats
  const averageRating = reviews.length > 0 
    ? (reviews.reduce((sum, review) => sum + (review.rating || 0), 0) / reviews.length).toFixed(1)
    : '0.0';

  const stats = {
    total: reviews.length,
    averageRating: parseFloat(averageRating),
    pending: reviews.filter(r => r.status === 'pending').length,
    published: reviews.filter(r => r.status === 'published').length,
    flagged: reviews.filter(r => r.status === 'flagged').length,
    replied: reviews.filter(r => r.stylist_response).length,
  };

  // Rating distribution
  const ratingDistribution = Array.from({ length: 5 }, (_, i) => {
    const count = reviews.filter(r => r.rating === 5 - i).length;
    const percentage = reviews.length > 0 ? (count / reviews.length) * 100 : 0;
    return { rating: 5 - i, count, percentage };
  });

  return {
    reviews,
    loading,
    error,
    addReviewResponse,
    flagReview,
    refetch,
    stats,
    ratingDistribution,
    isAddingResponse: addResponseMutation.isPending,
    isFlagging: flagReviewMutation.isPending,
  };
}
