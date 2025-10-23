import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { 
  Calendar, 
  Clock, 
  Plus,
  Edit,
  Trash2,
  Save,
  X,
  CheckCircle,
  XCircle,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Coffee,
  Loader2
} from 'lucide-react';
import { useToastSimple } from '@/hooks/use-toast-simple';
import { useStylistAvailability } from '@/hooks/useStylistAvailability';

interface CalendarManagementProps {
  stylistId: number;
  onAvailabilityUpdate?: (availability: any[]) => void;
}

const CalendarManagement: React.FC<CalendarManagementProps> = ({ 
  stylistId, 
  onAvailabilityUpdate 
}) => {
  const { showSuccess, showError } = useToastSimple();
  const { availability, loading, createAvailability, updateAvailability, deleteAvailability } = useStylistAvailability(stylistId);
  
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [isAddingSlot, setIsAddingSlot] = useState(false);
  const [editingSlot, setEditingSlot] = useState<string | null>(null);
  const [slotForm, setSlotForm] = useState({
    date: '',
    startTime: '',
    endTime: '',
    type: 'available' as 'available' | 'unavailable' | 'break',
    title: '',
    notes: ''
  });

  // Calendar navigation
  const navigateMonth = (direction: 'prev' | 'next') => {
    setCurrentDate(prev => {
      const newDate = new Date(prev);
      if (direction === 'prev') {
        newDate.setMonth(newDate.getMonth() - 1);
      } else {
        newDate.setMonth(newDate.getMonth() + 1);
      }
      return newDate;
    });
  };

  // Generate calendar days
  const generateCalendarDays = () => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    
    const firstDay = new Date(year, month, 1);
    const startDate = new Date(firstDay);
    startDate.setDate(startDate.getDate() - firstDay.getDay());
    
    const days = [];
    const current = new Date(startDate);
    
    for (let i = 0; i < 42; i++) {
      days.push(new Date(current));
      current.setDate(current.getDate() + 1);
    }
    
    return days;
  };

  const calendarDays = generateCalendarDays();

  // Check if date is in current month
  const isCurrentMonth = (date: Date) => {
    return date.getMonth() === currentDate.getMonth();
  };

  // Check if date is today
  const isToday = (date: Date) => {
    const today = new Date();
    return date.toDateString() === today.toDateString();
  };

  // Check if date is in the past
  const isPastDate = (date: Date) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return date < today;
  };

  // Get events for a specific date
  const getEventsForDate = (date: Date) => {
    const dateString = date.toISOString().split('T')[0];
    const dayEvents = availability.filter(slot => slot.date === dateString);
    
    return dayEvents.map(slot => ({
      id: slot.id,
      title: slot.title || `${slot.start_time} - ${slot.end_time}`,
      startTime: slot.start_time,
      endTime: slot.end_time,
      type: slot.type as 'available' | 'unavailable' | 'break' | 'booking',
      status: 'confirmed' as 'confirmed' | 'pending' | 'cancelled'
    }));
  };

  // Check if a date has any availability
  const hasAvailability = (date: Date) => {
    const dateString = date.toISOString().split('T')[0];
    return availability.some(slot => 
      slot.date === dateString && slot.type === 'available'
    );
  };

  // Check if a date has partial availability (some available, some unavailable/break)
  const hasPartialAvailability = (date: Date) => {
    const dateString = date.toISOString().split('T')[0];
    const daySlots = availability.filter(slot => slot.date === dateString);
    const availableSlots = daySlots.filter(slot => slot.type === 'available');
    const otherSlots = daySlots.filter(slot => slot.type !== 'available');
    
    return availableSlots.length > 0 && otherSlots.length > 0;
  };

  // Check if a date is completely unavailable
  const isUnavailable = (date: Date) => {
    const dateString = date.toISOString().split('T')[0];
    const daySlots = availability.filter(slot => slot.date === dateString);
    
    if (daySlots.length === 0) return false;
    
    return daySlots.every(slot => 
      slot.type === 'unavailable' || slot.type === 'break'
    );
  };

  // Format date for display
  const formatDate = (date: Date) => {
    return date.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  // Get booking color
  const getBookingColor = (status: string) => {
    switch (status) {
      case 'confirmed': return 'bg-green-500 text-white border-green-300';
      case 'pending': return 'bg-yellow-500 text-white border-yellow-300';
      case 'cancelled': return 'bg-red-500 text-white border-red-300';
      default: return 'bg-gray-400 text-white border-gray-300';
    }
  };

  // Get availability color using Strandly brand colors
  const getAvailabilityColor = (type: string) => {
    switch (type) {
      case 'available': return 'bg-strandly-brown text-white border-strandly-brown';
      case 'unavailable': return 'bg-red-500 text-white border-red-300';
      case 'break': return 'bg-amber-500 text-white border-amber-300';
      default: return 'bg-gray-400 text-white border-gray-300';
    }
  };

  // Get availability icon
  const getAvailabilityIcon = (type: string) => {
    switch (type) {
      case 'available': return <CheckCircle className="w-3 h-3" />;
      case 'unavailable': return <XCircle className="w-3 h-3" />;
      case 'break': return <Coffee className="w-3 h-3" />;
      default: return <AlertCircle className="w-3 h-3" />;
    }
  };

  // Save availability slot
  const saveAvailabilitySlot = async () => {
    if (!slotForm.date || !slotForm.startTime || !slotForm.endTime) {
      showError('Please fill in all required fields');
      return;
    }

    try {
      const slotData = {
        stylistId: stylistId,
        date: slotForm.date,
        startTime: slotForm.startTime,
        endTime: slotForm.endTime,
        type: slotForm.type,
        title: slotForm.title || `${slotForm.startTime} - ${slotForm.endTime}`,
        notes: slotForm.notes
      };

      if (editingSlot) {
        await updateAvailability(editingSlot, slotData);
        showSuccess('Availability updated successfully!');
        setEditingSlot(null);
      } else {
        await createAvailability(slotData);
        showSuccess('Availability added successfully!');
      }

      setSlotForm({
        date: '',
        startTime: '',
        endTime: '',
        type: 'available',
        title: '',
        notes: ''
      });
      setIsAddingSlot(false);
      onAvailabilityUpdate?.(availability);
    } catch (error) {
      console.error('Error saving availability:', error);
      showError('Failed to save availability');
    }
  };

  // Delete availability slot
  const deleteSlot = async (slotId: string) => {
    try {
      await deleteAvailability(slotId);
      showSuccess('Availability deleted successfully!');
      onAvailabilityUpdate?.(availability);
    } catch (error) {
      console.error('Error deleting availability:', error);
      showError('Failed to delete availability');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin text-strandly-brown mx-auto mb-4" />
          <p className="text-muted-foreground">Loading availability...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Calendar Header */}
      <Card className="bg-background border-strandly-brown/30 shadow-warm">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-2xl font-display text-foreground">
              {currentDate.toLocaleDateString('en-US', { 
                month: 'long', 
                year: 'numeric' 
              })}
            </CardTitle>
            <div className="flex items-center gap-2">
              <Button
                onClick={() => navigateMonth('prev')}
                variant="outline"
                size="sm"
                className="border-strandly-brown/30 hover:bg-strandly-brown/10"
              >
                <ChevronLeft className="w-4 h-4" />
              </Button>
              <Button
                onClick={() => setCurrentDate(new Date())}
                variant="outline"
                size="sm"
                className="border-strandly-brown/30 hover:bg-strandly-brown/10"
              >
                Today
              </Button>
              <Button
                onClick={() => navigateMonth('next')}
                variant="outline"
                size="sm"
                className="border-strandly-brown/30 hover:bg-strandly-brown/10"
              >
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {/* Calendar Legend */}
          <div className="mb-4 p-4 bg-gradient-to-r from-strandly-brown/5 to-strandly-brown/10 rounded-xl border border-strandly-brown/20 shadow-sm">
            <div className="flex flex-wrap items-center gap-6 text-sm">
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 bg-strandly-brown rounded-full shadow-sm border-2 border-strandly-brown flex items-center justify-center">
                  <div className="w-2 h-2 bg-strandly-brown rounded-full"></div>
                </div>
                <span className="text-foreground font-medium">Today</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 bg-strandly-brown rounded-full shadow-sm border-2 border-strandly-brown"></div>
                <span className="text-foreground font-medium">Fully Available</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 bg-strandly-brown/60 rounded-full shadow-sm border-2 border-strandly-brown"></div>
                <span className="text-foreground font-medium">Partially Available</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 bg-red-500 rounded-full shadow-sm border-2 border-red-300"></div>
                <span className="text-foreground font-medium">Unavailable</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 bg-gray-400 rounded-full shadow-sm border-2 border-gray-300"></div>
                <span className="text-foreground font-medium">No availability set</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 bg-amber-500 rounded-full shadow-sm border-2 border-amber-300"></div>
                <span className="text-foreground font-medium">Break</span>
              </div>
            </div>
          </div>

          {/* Calendar Grid */}
          <div className="grid grid-cols-7 gap-1">
            {/* Day headers */}
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
              <div key={day} className="p-2 text-center text-sm font-medium text-muted-foreground">
                {day}
              </div>
            ))}
            
            {/* Calendar days */}
            {calendarDays.map((date, index) => {
              const events = getEventsForDate(date);
              const isCurrentMonthDay = isCurrentMonth(date);
              const isTodayDate = isToday(date);
              const hasAvailableSlots = hasAvailability(date);
              const hasPartialSlots = hasPartialAvailability(date);
              const isUnavailableDay = isUnavailable(date);
              const isPastDay = isPastDate(date);
              
              return (
                <div
                  key={index}
                  className={`
                    min-h-[100px] p-2 rounded-lg transition-all duration-200
                    ${isCurrentMonthDay ? 'bg-background' : 'bg-muted/20'}
                    border-2
                    ${isPastDay 
                      ? 'opacity-50 cursor-not-allowed bg-gray-100 border-gray-200' 
                      : isUnavailableDay 
                        ? 'opacity-70 cursor-not-allowed bg-red-50 border-red-300 shadow-sm' 
                        : hasAvailableSlots 
                          ? hasPartialSlots
                            ? 'cursor-pointer bg-strandly-brown/60 border-strandly-brown hover:bg-strandly-brown/70 hover:shadow-md' 
                            : 'cursor-pointer bg-strandly-brown border-strandly-brown hover:bg-strandly-brown/90 hover:shadow-md' 
                          : 'opacity-60 cursor-not-allowed bg-gray-50 border-gray-200'
                    }
                    ${isTodayDate ? 'ring-2 ring-offset-2 ring-strandly-brown' : ''}
                    ${selectedDate?.toDateString() === date.toDateString() ? 'ring-2 ring-offset-2 ring-strandly-brown/80' : ''}
                  `}
                  onClick={() => {
                    if (!isPastDay && !isUnavailableDay) {
                      setSelectedDate(date);
                    }
                  }}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className={`text-sm font-medium ${
                      hasAvailableSlots ? 'text-white' : isCurrentMonthDay ? 'text-foreground' : 'text-muted-foreground'
                    }`}>
                      {date.getDate()}
                    </span>
                    <div className="flex items-center gap-1">
                      {isTodayDate && (
                        <div className="w-3 h-3 bg-strandly-brown rounded-full shadow-sm border-2 border-strandly-brown flex items-center justify-center">
                          <div className="w-1 h-1 bg-strandly-brown rounded-full"></div>
                        </div>
                      )}
                      {isUnavailableDay && (
                        <div className="w-3 h-3 bg-red-500 rounded-full shadow-sm border-2 border-red-300" title="Unavailable"></div>
                      )}
                      {!isPastDay && !isUnavailableDay && !hasAvailableSlots && (
                        <div className="w-3 h-3 bg-gray-400 rounded-full shadow-sm border-2 border-gray-300" title="No availability set"></div>
                      )}
                      {hasAvailableSlots && !isTodayDate && (
                        <div className={`w-3 h-3 rounded-full shadow-sm border-2 ${
                          hasPartialSlots 
                            ? 'bg-strandly-brown/60 border-strandly-brown' 
                            : 'bg-strandly-brown border-strandly-brown'
                        }`} title={hasPartialSlots ? "Partially Available" : "Fully Available"}></div>
                      )}
                    </div>
                  </div>
                  
                  {/* Events */}
                  <div className="space-y-1">
                    {events.slice(0, 3).map((event, eventIndex) => (
                      <div
                        key={eventIndex}
                        className={`
                          text-xs p-1 rounded truncate flex items-center gap-1
                          ${event.type === 'booking' 
                            ? getBookingColor(event.status || 'pending')
                            : getAvailabilityColor(event.type)
                          }
                        `}
                        title={`${event.title} - ${event.startTime}`}
                      >
                        {event.type !== 'booking' && getAvailabilityIcon(event.type)}
                        <span className="truncate">{event.title}</span>
                      </div>
                    ))}
                    {events.length > 3 && (
                      <div className="text-xs text-muted-foreground">
                        +{events.length - 3} more
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Selected Date Details */}
      {selectedDate && (
        <Card className="bg-background border-strandly-brown/30 shadow-warm">
          <CardHeader>
            <CardTitle className="text-lg font-display text-foreground flex items-center gap-2">
              {formatDate(selectedDate)}
              {isUnavailable(selectedDate) && (
                <Badge variant="destructive" className="text-xs">
                  <XCircle className="w-3 h-3 mr-1" />
                  Unavailable
                </Badge>
              )}
              {!isUnavailable(selectedDate) && hasAvailability(selectedDate) && (
                <Badge variant="default" className={`text-xs ${
                  hasPartialAvailability(selectedDate) 
                    ? 'bg-strandly-brown/80 text-white' 
                    : 'bg-strandly-brown text-white'
                }`}>
                  <CheckCircle className="w-3 h-3 mr-1" />
                  {hasPartialAvailability(selectedDate) ? 'Partially Available' : 'Fully Available'}
                </Badge>
              )}
              {!isUnavailable(selectedDate) && !hasAvailability(selectedDate) && (
                <Badge variant="secondary" className="text-xs">
                  <AlertCircle className="w-3 h-3 mr-1" />
                  No availability set
                </Badge>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {getEventsForDate(selectedDate).length === 0 ? (
                <div className="text-center py-8">
                  <Calendar className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                  <p className="text-muted-foreground mb-4">
                    {isUnavailable(selectedDate) 
                      ? 'This date is marked as unavailable'
                      : 'No events scheduled for this date'
                    }
                  </p>
                  {!isUnavailable(selectedDate) && (
                    <Button
                      onClick={() => {
                        setSlotForm(prev => ({ ...prev, date: selectedDate.toISOString().split('T')[0] }));
                        setIsAddingSlot(true);
                      }}
                      variant="outline"
                      size="sm"
                      className="mt-4"
                    >
                      <Plus className="w-4 h-4 mr-2" />
                      Add Availability
                    </Button>
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  {getEventsForDate(selectedDate).map((event, index) => (
                    <div
                      key={index}
                      className={`
                        p-3 rounded-lg border flex items-center justify-between
                        ${event.type === 'booking' 
                          ? getBookingColor(event.status || 'pending')
                          : getAvailabilityColor(event.type)
                        }
                      `}
                    >
                      <div className="flex items-center gap-3">
                        <Clock className="w-4 h-4" />
                        <div>
                          <p className="font-medium">{event.title}</p>
                          <p className="text-sm text-muted-foreground">
                            {event.startTime} - {event.endTime}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {event.type !== 'booking' && (
                          <Button
                            onClick={() => {
                              setEditingSlot(event.id);
                              setSlotForm({
                                date: selectedDate.toISOString().split('T')[0],
                                startTime: event.startTime,
                                endTime: event.endTime,
                                type: event.type as any,
                                title: event.title,
                                notes: ''
                              });
                              setIsAddingSlot(true);
                            }}
                            variant="outline"
                            size="sm"
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                        )}
                        {event.type !== 'booking' && (
                          <Button
                            onClick={() => deleteSlot(event.id)}
                            variant="outline"
                            size="sm"
                            className="text-red-600 hover:text-red-700"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Add/Edit Availability Modal */}
      {isAddingSlot && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <Card className="w-full max-w-md bg-background border-strandly-brown/30 shadow-warm">
            <CardHeader>
              <CardTitle className="text-lg font-display text-foreground">
                {editingSlot ? 'Edit Availability' : 'Add Availability'}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="start-time">Start Time</Label>
                  <Input
                    id="start-time"
                    type="time"
                    value={slotForm.startTime}
                    onChange={(e) => setSlotForm(prev => ({ ...prev, startTime: e.target.value }))}
                    className="bg-warm-beige border-strandly-brown/30 focus:border-strandly-brown focus:ring-strandly-brown"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="end-time">End Time</Label>
                  <Input
                    id="end-time"
                    type="time"
                    value={slotForm.endTime}
                    onChange={(e) => setSlotForm(prev => ({ ...prev, endTime: e.target.value }))}
                    className="bg-warm-beige border-strandly-brown/30 focus:border-strandly-brown focus:ring-strandly-brown"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="type">Type</Label>
                <select
                  id="type"
                  value={slotForm.type}
                  onChange={(e) => setSlotForm(prev => ({ ...prev, type: e.target.value as any }))}
                  className="w-full p-2 border border-strandly-brown/30 rounded bg-warm-beige focus:border-strandly-brown focus:ring-strandly-brown focus:outline-none"
                >
                  <option value="available">Available</option>
                  <option value="unavailable">Unavailable</option>
                  <option value="break">Break</option>
                </select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="title">Title (Optional)</Label>
                <Input
                  id="title"
                  value={slotForm.title}
                  onChange={(e) => setSlotForm(prev => ({ ...prev, title: e.target.value }))}
                  placeholder="e.g., Morning Shift"
                  className="bg-warm-beige border-strandly-brown/30 focus:border-strandly-brown focus:ring-strandly-brown"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="notes">Notes (Optional)</Label>
                <Textarea
                  id="notes"
                  value={slotForm.notes}
                  onChange={(e) => setSlotForm(prev => ({ ...prev, notes: e.target.value }))}
                  placeholder="Additional notes..."
                  className="bg-warm-beige border-strandly-brown/30 focus:border-strandly-brown focus:ring-strandly-brown"
                />
              </div>

              <div className="flex gap-2 pt-4">
                <Button
                  onClick={saveAvailabilitySlot}
                  className="flex-1"
                >
                  <Save className="w-4 h-4 mr-2" />
                  {editingSlot ? 'Update' : 'Add'} Availability
                </Button>
                <Button
                  onClick={() => {
                    setIsAddingSlot(false);
                    setEditingSlot(null);
                    setSlotForm({
                      date: '',
                      startTime: '',
                      endTime: '',
                      type: 'available',
                      title: '',
                      notes: ''
                    });
                  }}
                  variant="outline"
                  className="flex-1"
                >
                  <X className="w-4 h-4 mr-2" />
                  Cancel
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
};

export default CalendarManagement;