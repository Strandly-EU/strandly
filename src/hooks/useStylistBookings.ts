import { useQuery } from '@tanstack/react-query';
import { createDirectus, rest, readItems, staticToken } from '@directus/sdk';
import { logger } from '@/utils/logger';
import { format, startOfMonth, endOfMonth } from 'date-fns';

const DIRECTUS_URL = import.meta.env.VITE_DIRECTUS_URL || 'https://api.strandlyeu.com';
const DIRECTUS_TOKEN = import.meta.env.VITE_DIRECTUS_STATIC_TOKEN || import.meta.env.VITE_DIRECTUS_TOKEN || 'daUsD1PA_800uk6XBwzM5xBLBgRrGXmW';

const directus = createDirectus(DIRECTUS_URL)
    .with(rest())
    .with(staticToken(DIRECTUS_TOKEN));

export interface StylistBooking {
    id: number;
    appointment_date: string;
    appointment_time: string;
    end_time: string;
    status: string;
    client_name?: string; // If available in the relation
    service_name?: string; // If available
}

export function useStylistBookings(stylistId: number | string | undefined, month: Date) {
    const startDate = format(startOfMonth(month), 'yyyy-MM-dd');
    const endDate = format(endOfMonth(month), 'yyyy-MM-dd');

    return useQuery({
        queryKey: ['stylist-bookings', stylistId, startDate, endDate],
        queryFn: async () => {
            if (!stylistId) return [];

            const id = typeof stylistId === 'string' ? parseInt(stylistId, 10) : stylistId;
            if (isNaN(id)) return [];

            try {
                const bookings = await directus.request(
                    readItems('bookings', {
                        filter: {
                            stylist_id: { _eq: id },
                            appointment_date: { _gte: startDate, _lte: endDate },
                            status: { _nin: ['cancelled', 'completed'] }
                        },
                        fields: ['id', 'appointment_date', 'appointment_time', 'end_time', 'status'],
                        limit: 100
                    })
                );

                return bookings as StylistBooking[];
            } catch (error) {
                logger.error('Error fetching stylist bookings:', error);
                throw error;
            }
        },
        enabled: !!stylistId,
        staleTime: 5 * 60 * 1000, // 5 minutes
    });
}
