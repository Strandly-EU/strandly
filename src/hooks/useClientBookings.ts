import { useState, useEffect, useCallback } from 'react';
import { useUser } from '@clerk/clerk-react';
import { createDirectus, rest, staticToken, readItems } from '@directus/sdk';
import { logger } from '@/utils/logger';

const DIRECTUS_URL = import.meta.env.VITE_DIRECTUS_URL || 'https://api.strandlyeu.com';
const DIRECTUS_TOKEN = import.meta.env.VITE_DIRECTUS_STATIC_TOKEN || import.meta.env.VITE_DIRECTUS_TOKEN || 'daUsD1PA_800uk6XBwzM5xBLBgRrGXmW';

const directus = createDirectus(DIRECTUS_URL)
    .with(rest())
    .with(staticToken(DIRECTUS_TOKEN));

export interface ClientBooking {
    id: number;
    stylist_id: number;
    stylist_name?: string;
    appointment_date: string;
    appointment_time: string;
    end_time?: string;
    services: any[];
    total_amount: number;
    status: 'pending' | 'confirmed' | 'cancelled' | 'completed' | 'pending_payment';
    notes?: string;
    created_at: string;
}

export function useClientBookings() {
    const { user, isLoaded } = useUser();
    const [bookings, setBookings] = useState<ClientBooking[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const fetchBookings = useCallback(async () => {
        if (!user || !isLoaded) return;

        setLoading(true);
        setError(null);

        try {
            // Fetch bookings for the current user
            const result = await directus.request(
                readItems('bookings', {
                    filter: {
                        user_id: { _eq: user.id },
                        status: { _neq: 'pending_payment' } // Optionally hide pending payment bookings
                    },
                    sort: ['-appointment_date', '-appointment_time'],
                    fields: ['*', 'stylist_id'] // We'll need to fetch stylist details separately or use relational fields if configured
                })
            );

            // Enhance bookings with stylist details
            // Note: In a real app with relational fields properly set up in Directus, we could just request stylist.*
            // For now, we'll do a separate lookup or assume the stylist name is available if we join

            // Let's try to fetch stylist profiles for these bookings
            const enhancedBookings = await Promise.all(result.map(async (booking: any) => {
                try {
                    const stylist = await directus.request(
                        readItems('stylist_profiles', {
                            filter: { id: { _eq: booking.stylist_id } },
                            fields: ['stylist_name', 'business_name'],
                            limit: 1
                        })
                    );

                    const stylistName = stylist[0]?.business_name || stylist[0]?.stylist_name || 'Unknown Stylist';

                    // Parse services if string
                    let services = booking.services;
                    if (typeof services === 'string') {
                        try {
                            services = JSON.parse(services);
                        } catch (e) {
                            services = [];
                        }
                    }

                    return {
                        ...booking,
                        stylist_name: stylistName,
                        services: Array.isArray(services) ? services : []
                    };
                } catch (err) {
                    return booking;
                }
            }));

            setBookings(enhancedBookings as ClientBooking[]);
        } catch (err) {
            const errorMessage = err instanceof Error ? err.message : 'Failed to fetch bookings';
            setError(errorMessage);
            logger.error('Error fetching client bookings:', err);
        } finally {
            setLoading(false);
        }
    }, [user, isLoaded]);

    useEffect(() => {
        fetchBookings();
    }, [fetchBookings]);

    return {
        bookings,
        loading,
        error,
        refreshBookings: fetchBookings
    };
}
