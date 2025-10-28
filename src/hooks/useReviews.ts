import { logger } from '@/utils/logger';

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
      logger.debug('🔍 Fetching reviews for stylist:', stylistId);
      const reviewsData = await simpleDirectusApi.getStylistReviews(stylistId);
      logger.debug('📦 Reviews data received:', reviewsData);
      return reviewsData;
    },
    enabled: !!stylistId,
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes
    retry: 3,
    retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
  });

  // Mutation for adding review response
  const addResponseMutation = useMutation<any, Error, { reviewId: string; response: string }>({
    mutationFn: async ({ reviewId, response }) => {
      logger.debug('💬 Adding review response:', reviewId);
      const updatedReview = await simpleDirectusApi.addReviewResponse(reviewId, response);
      logger.debug('✅ Review response added:', updatedReview);
      return updatedReview;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['stylistReviews', stylistId] });
      showSuccess('Reply posted successfully!');
    },
    onError: (error) => {
      logger.error('Failed to add review response:', error);
      showError('Failed to post reply');
    },
  });

  // Mutation for flagging review
  const flagReviewMutation = useMutation<any, Error, string>({
    mutationFn: async (reviewId) => {
      logger.debug('🚩 Flagging review:', reviewId);
      const flaggedReview = await simpleDirectusApi.flagReview(reviewId);
      logger.debug('✅ Review flagged:', flaggedReview);
      return flaggedReview;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['stylistReviews', stylistId] });
      showSuccess('Review flagged for review');
    },
    onError: (error) => {
      logger.error('Failed to flag review:', error);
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
  const averageRating = Array.isArray(reviews) && reviews.length > 0
    ? (reviews.reduce((sum: number, review: any) => sum + (review.rating || 0), 0) / reviews.length).toFixed(1)
    : '0.0';

  const stats = {
    total: Array.isArray(reviews) ? reviews.length : 0,
    averageRating: parseFloat(averageRating),
    pending: Array.isArray(reviews) ? reviews.filter((r: any) => r.status === 'pending').length : 0,
    published: Array.isArray(reviews) ? reviews.filter((r: any) => r.status === 'published').length : 0,
    flagged: Array.isArray(reviews) ? reviews.filter((r: any) => r.status === 'flagged').length : 0,
    replied: Array.isArray(reviews) ? reviews.filter((r: any) => r.stylist_response).length : 0,
  };

  // Rating distribution
  const ratingDistribution = Array.from({ length: 5 }, (_, i) => {
    const count = Array.isArray(reviews) ? reviews.filter((r: any) => r.rating === 5 - i).length : 0;
    const percentage = Array.isArray(reviews) && reviews.length > 0 ? (count / reviews.length) * 100 : 0;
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
