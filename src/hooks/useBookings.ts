import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { simpleDirectusApi } from '@/lib/simple-directus-api';
import { useToastSimple } from '@/hooks/use-toast-simple';

export function useBookings(stylistId: number) {
  const queryClient = useQueryClient();
  const { showSuccess, showError } = useToastSimple();

  // Query for fetching bookings
  const {
    data: bookings = [],
    isLoading: loading,
    error,
    refetch
  } = useQuery<any[], Error>({
    queryKey: ['stylistBookings', stylistId],
    queryFn: async () => {
      console.log('🔍 Fetching bookings for stylist:', stylistId);
      const bookingsData = await simpleDirectusApi.getStylistBookings(stylistId);
      console.log('📦 Bookings data received:', bookingsData);
      return bookingsData;
    },
    enabled: !!stylistId,
    staleTime: 2 * 60 * 1000, // 2 minutes
    gcTime: 5 * 60 * 1000, // 5 minutes
    retry: 3,
    retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
  });

  // Mutation for updating booking status
  const updateStatusMutation = useMutation<any, Error, { bookingId: string; status: string }>({
    mutationFn: async ({ bookingId, status }) => {
      console.log('🔄 Updating booking status:', bookingId, status);
      const updatedBooking = await simpleDirectusApi.updateBookingStatus(bookingId, status);
      console.log('✅ Booking status updated:', updatedBooking);
      return updatedBooking;
    },
    onSuccess: (_, { status }) => {
      queryClient.invalidateQueries({ queryKey: ['stylistBookings', stylistId] });
      showSuccess(`Booking ${status} successfully!`);
    },
    onError: (error) => {
      console.error('Failed to update booking status:', error);
      showError('Failed to update booking status');
    },
  });

  // Helper functions
  const updateBookingStatus = async (bookingId: string, status: string) => {
    return updateStatusMutation.mutateAsync({ bookingId, status });
  };

  // Calculate stats
  const stats = {
    total: Array.isArray(bookings) ? bookings.length : 0,
    pending: Array.isArray(bookings) ? bookings.filter((b: any) => b.status === 'pending').length : 0,
    confirmed: Array.isArray(bookings) ? bookings.filter((b: any) => b.status === 'confirmed').length : 0,
    completed: Array.isArray(bookings) ? bookings.filter((b: any) => b.status === 'completed').length : 0,
    cancelled: Array.isArray(bookings) ? bookings.filter((b: any) => b.status === 'cancelled').length : 0,
  };

  return {
    bookings,
    loading,
    error,
    updateBookingStatus,
    refetch,
    stats,
    isUpdating: updateStatusMutation.isPending,
  };
}
