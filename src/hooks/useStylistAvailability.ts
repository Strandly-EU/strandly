import { useState, useEffect, useCallback } from 'react';
import { useUser } from '@clerk/clerk-react';

export interface AvailabilitySlot {
  id: string;
  stylist_id: number;
  date: string;
  start_time: string;
  end_time: string;
  type: 'available' | 'unavailable' | 'break';
  title?: string;
  notes?: string;
  is_recurring: boolean;
  recurring_pattern?: 'daily' | 'weekly' | 'monthly';
  recurring_end_date?: string;
  created_at: string;
  updated_at: string;
}

export interface CreateAvailabilityData {
  stylistId: number;
  date: string;
  startTime: string;
  endTime: string;
  type: 'available' | 'unavailable' | 'break';
  title?: string;
  notes?: string;
  isRecurring?: boolean;
  recurringPattern?: 'daily' | 'weekly' | 'monthly';
  recurringEndDate?: string;
}

export interface UpdateAvailabilityData {
  date?: string;
  startTime?: string;
  endTime?: string;
  type?: 'available' | 'unavailable' | 'break';
  title?: string;
  notes?: string;
  isRecurring?: boolean;
  recurringPattern?: 'daily' | 'weekly' | 'monthly';
  recurringEndDate?: string;
}

export const useStylistAvailability = (stylistId: number) => {
  const { user } = useUser();
  const [availability, setAvailability] = useState<AvailabilitySlot[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Load availability slots
  const loadAvailability = useCallback(async (startDate?: string, endDate?: string) => {
    if (!stylistId) return;

    setLoading(true);
    setError(null);

    try {
      const params = new URLSearchParams();
      if (startDate) params.append('startDate', startDate);
      if (endDate) params.append('endDate', endDate);

      const response = await fetch(
        `${import.meta.env.VITE_DIRECTUS_URL}/items/stylist_availability?filter[stylist_id][_eq]=${stylistId}${params.toString() ? '&' + params.toString() : ''}`,
        {
          headers: {
            'Authorization': `Bearer ${import.meta.env.VITE_DIRECTUS_TOKEN}`,
            'Content-Type': 'application/json',
          },
        }
      );

      if (!response.ok) {
        throw new Error(`Failed to load availability: ${response.statusText}`);
      }

      const data = await response.json();
      setAvailability(data.data || []);
    } catch (err) {
      console.error('Error loading availability:', err);
      setError(err instanceof Error ? err.message : 'Failed to load availability');
    } finally {
      setLoading(false);
    }
  }, [stylistId]);

  // Create availability slot
  const createAvailability = useCallback(async (data: CreateAvailabilityData) => {
    if (!user) {
      throw new Error('User not authenticated');
    }

    setLoading(true);
    setError(null);

    try {
      const response = await fetch(
        `${import.meta.env.VITE_DIRECTUS_URL}/items/stylist_availability`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${import.meta.env.VITE_DIRECTUS_TOKEN}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            stylist_id: data.stylistId,
            date: data.date,
            start_time: data.startTime,
            end_time: data.endTime,
            type: data.type,
            title: data.title || null,
            notes: data.notes || null,
            is_recurring: data.isRecurring || false,
            recurring_pattern: data.recurringPattern || null,
            recurring_end_date: data.recurringEndDate || null
          }),
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || `Failed to create availability: ${response.statusText}`);
      }

      const result = await response.json();
      const newSlot = result.data;

      // Update local state
      setAvailability(prev => [...prev, newSlot].sort((a, b) => 
        a.date.localeCompare(b.date) || a.start_time.localeCompare(b.start_time)
      ));

      return newSlot;
    } catch (err) {
      console.error('Error creating availability:', err);
      setError(err instanceof Error ? err.message : 'Failed to create availability');
      throw err;
    } finally {
      setLoading(false);
    }
  }, [user]);

  // Update availability slot
  const updateAvailability = useCallback(async (slotId: string, data: UpdateAvailabilityData) => {
    if (!user) {
      throw new Error('User not authenticated');
    }

    setLoading(true);
    setError(null);

    try {
      const updateData: any = {};
      if (data.date !== undefined) updateData.date = data.date;
      if (data.startTime !== undefined) updateData.start_time = data.startTime;
      if (data.endTime !== undefined) updateData.end_time = data.endTime;
      if (data.type !== undefined) updateData.type = data.type;
      if (data.title !== undefined) updateData.title = data.title;
      if (data.notes !== undefined) updateData.notes = data.notes;
      if (data.isRecurring !== undefined) updateData.is_recurring = data.isRecurring;
      if (data.recurringPattern !== undefined) updateData.recurring_pattern = data.recurringPattern;
      if (data.recurringEndDate !== undefined) updateData.recurring_end_date = data.recurringEndDate;

      const response = await fetch(
        `${import.meta.env.VITE_DIRECTUS_URL}/items/stylist_availability/${slotId}`,
        {
          method: 'PATCH',
          headers: {
            'Authorization': `Bearer ${import.meta.env.VITE_DIRECTUS_TOKEN}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(updateData),
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || `Failed to update availability: ${response.statusText}`);
      }

      const result = await response.json();
      const updatedSlot = result.data;

      // Update local state
      setAvailability(prev => 
        prev.map(slot => slot.id === slotId ? updatedSlot : slot)
      );

      return updatedSlot;
    } catch (err) {
      console.error('Error updating availability:', err);
      setError(err instanceof Error ? err.message : 'Failed to update availability');
      throw err;
    } finally {
      setLoading(false);
    }
  }, [user]);

  // Delete availability slot
  const deleteAvailability = useCallback(async (slotId: string) => {
    if (!user) {
      throw new Error('User not authenticated');
    }

    setLoading(true);
    setError(null);

    try {
      const response = await fetch(
        `${import.meta.env.VITE_DIRECTUS_URL}/items/stylist_availability/${slotId}`,
        {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${import.meta.env.VITE_DIRECTUS_TOKEN}`,
            'Content-Type': 'application/json',
          },
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || `Failed to delete availability: ${response.statusText}`);
      }

      // Update local state
      setAvailability(prev => prev.filter(slot => slot.id !== slotId));

      return true;
    } catch (err) {
      console.error('Error deleting availability:', err);
      setError(err instanceof Error ? err.message : 'Failed to delete availability');
      throw err;
    } finally {
      setLoading(false);
    }
  }, [user]);

  // Get availability for a specific date
  const getAvailabilityForDate = useCallback((date: string) => {
    return availability.filter(slot => slot.date === date);
  }, [availability]);

  // Get available slots for booking (excludes unavailable and break slots)
  const getAvailableSlots = useCallback((date?: string) => {
    let slots = availability.filter(slot => slot.type === 'available');
    
    if (date) {
      slots = slots.filter(slot => slot.date === date);
    }
    
    return slots.sort((a, b) => a.start_time.localeCompare(b.start_time));
  }, [availability]);

  // Check if a time slot is available
  const isTimeSlotAvailable = useCallback((date: string, startTime: string, endTime: string) => {
    const availableSlots = getAvailableSlots(date);
    
    return availableSlots.some(slot => {
      const slotStart = slot.start_time;
      const slotEnd = slot.end_time;
      
      // Check if the requested time falls within an available slot
      return (
        startTime >= slotStart && 
        endTime <= slotEnd
      );
    });
  }, [getAvailableSlots]);

  // Get conflicting slots
  const getConflictingSlots = useCallback((date: string, startTime: string, endTime: string) => {
    return availability.filter(slot => {
      if (slot.date !== date) return false;
      
      const slotStart = slot.start_time;
      const slotEnd = slot.end_time;
      
      // Check for overlap
      return (
        (startTime >= slotStart && startTime < slotEnd) ||
        (endTime > slotStart && endTime <= slotEnd) ||
        (startTime <= slotStart && endTime >= slotEnd)
      );
    });
  }, [availability]);

  // Load availability on mount and when stylistId changes
  useEffect(() => {
    if (stylistId) {
      loadAvailability();
    }
  }, [stylistId, loadAvailability]);

  return {
    availability,
    loading,
    error,
    loadAvailability,
    createAvailability,
    updateAvailability,
    deleteAvailability,
    getAvailabilityForDate,
    getAvailableSlots,
    isTimeSlotAvailable,
    getConflictingSlots
  };
};

