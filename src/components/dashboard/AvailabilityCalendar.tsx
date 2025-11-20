import React, { useState, useEffect } from "react";
import { DayPicker } from "react-day-picker";
import { format, parseISO } from "date-fns";
import "react-day-picker/dist/style.css";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Calendar as CalendarIcon, Clock, User } from "lucide-react";
import { useBookings } from "@/hooks/useBookings";

interface AvailabilityOverride {
    open: string;
    close: string;
    closed: boolean;
}

interface AvailabilityData {
    [key: string]: any;
    overrides?: {
        [date: string]: AvailabilityOverride;
    };
}

interface AvailabilityCalendarProps {
    availability: AvailabilityData;
    onSave: (newAvailability: AvailabilityData) => Promise<void>;
}

export const AvailabilityCalendar: React.FC<AvailabilityCalendarProps> = ({
    availability,
    onSave,
}) => {
    const [selectedDate, setSelectedDate] = useState<Date | undefined>(undefined);
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [overrideType, setOverrideType] = useState<"default" | "open" | "closed">("default");
    const [openTime, setOpenTime] = useState("09:00");
    const [closeTime, setCloseTime] = useState("17:00");
    const [isSaving, setIsSaving] = useState(false);

    // Fetch bookings (optional - gracefully handle if API endpoint doesn't exist)
    const { bookings = [], fetchBookings } = useBookings();

    useEffect(() => {
        // Safely attempt to fetch bookings, but don't break if it fails
        try {
            if (fetchBookings) {
                fetchBookings().catch(() => {
                    // Silently fail - bookings will just be empty array
                });
            }
        } catch (error) {
            // Ignore errors - calendar will work without bookings display
        }
    }, [fetchBookings]);

    // Helper to get bookings for a specific date
    const getBookingsForDate = (date: Date) => {
        const dateStr = format(date, "yyyy-MM-dd");
        return bookings.filter(booking => booking.appointment_date === dateStr);
    };

    // Helper to get override for a date
    const getOverride = (date: Date) => {
        if (!availability.overrides) return null;
        const dateStr = format(date, "yyyy-MM-dd");
        return availability.overrides[dateStr];
    };

    // Handle date selection
    const handleDayClick = (date: Date) => {
        setSelectedDate(date);
        const override = getOverride(date);

        if (override) {
            if (override.closed) {
                setOverrideType("closed");
            } else {
                setOverrideType("open");
                setOpenTime(override.open);
                setCloseTime(override.close);
            }
        } else {
            setOverrideType("default");
            setOpenTime("09:00");
            setCloseTime("17:00");
        }

        setIsDialogOpen(true);
    };

    // Handle save
    const handleSaveOverride = async () => {
        if (!selectedDate) return;

        setIsSaving(true);
        const dateStr = format(selectedDate, "yyyy-MM-dd");
        const newAvailability = { ...availability };

        if (!newAvailability.overrides) {
            newAvailability.overrides = {};
        }

        if (overrideType === "default") {
            delete newAvailability.overrides[dateStr];
        } else {
            newAvailability.overrides[dateStr] = {
                closed: overrideType === "closed",
                open: openTime,
                close: closeTime,
            };
        }

        try {
            await onSave(newAvailability);
            setIsDialogOpen(false);
        } catch (error) {
            console.error("Failed to save availability override", error);
        } finally {
            setIsSaving(false);
        }
    };

    // Get selected date bookings
    const selectedDateBookings = selectedDate ? getBookingsForDate(selectedDate) : [];

    return (
        <div className="space-y-6">
            <div className="flex flex-col lg:flex-row gap-8">
                {/* Calendar Section */}
                <div className="flex-1 bg-warm-beige rounded-2xl p-6 sm:p-8 shadow-sm border border-[#6B3F1D]/20">
                    <style>{`
                        .custom-daypicker .rdp {
                            --rdp-cell-size: 52px;
                            --rdp-accent-color: #6B3F1D;
                            --rdp-background-color: #F5E6D3;
                            font-family: inherit;
                        }
                        
                        @media (max-width: 640px) {
                            .custom-daypicker .rdp {
                                --rdp-cell-size: 44px;
                            }
                        }
                        
                        .custom-daypicker .rdp-months {
                            justify-content: center;
                        }
                        
                        .custom-daypicker .rdp-month {
                            margin: 0;
                        }
                        
                        .custom-daypicker .rdp-caption {
                            display: flex;
                            justify-content: center;
                            padding: 1rem 0;
                            margin-bottom: 1rem;
                        }
                        
                        .custom-daypicker .rdp-caption_label {
                            font-size: 1.125rem;
                            font-weight: 600;
                            color: #6B3F1D;
                        }
                        
                        .custom-daypicker .rdp-nav {
                            gap: 0.5rem;
                        }
                        
                        .custom-daypicker .rdp-nav_button {
                            width: 32px;
                            height: 32px;
                            border-radius: 6px;
                            transition: all 0.2s;
                            color: #6B3F1D;
                        }
                        
                        .custom-daypicker .rdp-nav_button:hover {
                            background-color: #F5E6D3;
                        }
                        
                        .custom-daypicker .rdp-head_cell {
                            color: #8B6F47;
                            font-weight: 600;
                            font-size: 0.875rem;
                            text-transform: uppercase;
                            padding: 0.75rem 0;
                        }
                        
                        .custom-daypicker .rdp-cell {
                            padding: 4px;
                        }
                        
                        .custom-daypicker .rdp-day {
                            border-radius: 12px;
                            font-size: 0.9375rem;
                            font-weight: 500;
                            transition: all 0.2s;
                            color: #3E2723;
                            border: 2px solid transparent;
                            position: relative;
                        }
                        
                        .custom-daypicker .rdp-day:hover {
                            background-color: #F5E6D3;
                            transform: scale(1.05);
                        }
                        
                        .custom-daypicker .rdp-day_today {
                            font-weight: 700;
                            border-color: #6B3F1D;
                            background-color: #FFF8F0;
                        }
                        
                        .custom-daypicker .rdp-day_selected {
                            background-color: #6B3F1D !important;
                            color: white !important;
                            font-weight: 600;
                        }
                        
                        .custom-daypicker .rdp-day_outside {
                            color: #B8B8B8;
                        }
                        
                        .custom-daypicker .day-closed {
                            background-color: #D32F2F20 !important;
                            color: #C62828 !important;
                            text-decoration: line-through;
                        }
                        
                        .custom-daypicker .day-custom {
                            background-color: #8B6F4720 !important;
                            color: #6B3F1D !important;
                            font-weight: 600;
                        }
                        
                        .custom-daypicker .day-has-bookings::after {
                            content: '';
                            position: absolute;
                            bottom: 4px;
                            left: 50%;
                            transform: translateX(-50%);
                            width: 6px;
                            height: 6px;
                            border-radius: 50%;
                            background-color: #2E7D32;
                        }
                        
                        .custom-daypicker .rdp-day_disabled {
                            opacity: 0.4;
                        }
                    `}</style>

                    <div className="custom-daypicker">
                        <DayPicker
                            mode="single"
                            selected={selectedDate}
                            onDayClick={handleDayClick}
                            modifiers={{
                                closed: (date) => {
                                    const override = getOverride(date);
                                    return !!override?.closed;
                                },
                                custom: (date) => {
                                    const override = getOverride(date);
                                    return !!override && !override.closed;
                                },
                                hasBookings: (date) => {
                                    return getBookingsForDate(date).length > 0;
                                },
                            }}
                            modifiersClassNames={{
                                closed: "day-closed",
                                custom: "day-custom",
                                hasBookings: "day-has-bookings",
                            }}
                            className="mx-auto"
                        />
                    </div>

                    <div className="mt-8 pt-6 border-t border-[#6B3F1D]/20">
                        <div className="flex flex-wrap gap-4 justify-center sm:justify-start">
                            <div className="flex items-center gap-2">
                                <div className="w-4 h-4 rounded border-2 border-[#6B3F1D]" />
                                <span className="text-sm text-gray-700">Today</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <div className="w-4 h-4 rounded bg-[#8B6F4720] border border-[#8B6F47]" />
                                <span className="text-sm text-gray-700">Custom Hours</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <div className="w-4 h-4 rounded bg-[#D32F2F20] border border-[#C62828]" />
                                <span className="text-sm text-gray-700">Closed</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <div className="w-4 h-4 rounded bg-warm-beige border border-[#6B3F1D]/20 relative">
                                    <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full bg-green-700" />
                                </div>
                                <span className="text-sm text-gray-700">Has Bookings</span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Upcoming Overrides Section */}
                <div className="flex-1 lg:max-w-md">
                    <div className="bg-[#F5E6D3]/30 rounded-2xl p-6 sm:p-8 border border-[#6B3F1D]/20 h-full">
                        <div className="flex items-center gap-3 mb-6">
                            <div className="p-2 bg-[#6B3F1D]/10 rounded-lg">
                                <CalendarIcon className="w-5 h-5 text-[#6B3F1D]" />
                            </div>
                            <div>
                                <h3 className="text-lg font-semibold text-[#3E2723]">
                                    Date-Specific Availability
                                </h3>
                                <p className="text-sm text-[#6B3F1D]/70">
                                    Click dates to customize
                                </p>
                            </div>
                        </div>

                        <div className="space-y-3">
                            <h4 className="text-sm font-medium text-[#6B3F1D] uppercase tracking-wide">
                                Upcoming Overrides
                            </h4>
                            {availability.overrides && Object.keys(availability.overrides).length > 0 ? (
                                <div className="space-y-3 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                                    {Object.entries(availability.overrides)
                                        .sort(([a], [b]) => a.localeCompare(b))
                                        .filter(([date]) => new Date(date) >= new Date(new Date().setHours(0, 0, 0, 0)))
                                        .map(([date, override]) => (
                                            <div
                                                key={date}
                                                className="group flex items-center justify-between p-4 bg-warm-beige rounded-xl border border-[#6B3F1D]/10 hover:border-[#6B3F1D]/30 hover:shadow-sm transition-all duration-200"
                                            >
                                                <div className="flex-1">
                                                    <div className="font-medium text-[#3E2723] mb-1">
                                                        {format(parseISO(date), "EEEE, MMM d")}
                                                    </div>
                                                    <div className="flex items-center gap-2">
                                                        {override.closed ? (
                                                            <Badge className="bg-red-100 text-red-800 hover:bg-red-100 border-0">
                                                                Closed
                                                            </Badge>
                                                        ) : (
                                                            <Badge className="bg-[#8B6F47]/10 text-[#6B3F1D] hover:bg-[#8B6F47]/20 border-0 flex items-center gap-1">
                                                                <Clock className="w-3 h-3" />
                                                                {override.open} - {override.close}
                                                            </Badge>
                                                        )}
                                                    </div>
                                                </div>
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    onClick={() => handleDayClick(parseISO(date))}
                                                    className="opacity-0 group-hover:opacity-100 transition-opacity text-[#6B3F1D] hover:bg-[#6B3F1D]/10"
                                                >
                                                    Edit
                                                </Button>
                                            </div>
                                        ))}
                                </div>
                            ) : (
                                <div className="text-center py-12 px-4">
                                    <div className="w-12 h-12 mx-auto mb-3 rounded-full bg-[#6B3F1D]/10 flex items-center justify-center">
                                        <CalendarIcon className="w-6 h-6 text-[#6B3F1D]/50" />
                                    </div>
                                    <p className="text-sm text-[#6B3F1D]/60">
                                        No upcoming overrides set
                                    </p>
                                    <p className="text-xs text-[#6B3F1D]/50 mt-1">
                                        Click on a date to create one
                                    </p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* Edit Dialog */}
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                <DialogContent className="sm:max-w-[540px] bg-warm-beige">
                    <DialogHeader>
                        <DialogTitle className="text-xl font-semibold text-[#3E2723]">
                            {selectedDate ? format(selectedDate, "EEEE, MMMM d, yyyy") : "Edit Availability"}
                        </DialogTitle>
                    </DialogHeader>

                    <div className="grid gap-6 py-4">
                        {/* Show bookings for the selected date */}
                        {selectedDateBookings.length > 0 && (
                            <div className="space-y-3">
                                <div className="flex items-center gap-2 text-sm font-medium text-[#3E2723]">
                                    <CalendarIcon className="w-4 h-4" />
                                    <span>Bookings on this day ({selectedDateBookings.length})</span>
                                </div>
                                <div className="space-y-2 max-h-[200px] overflow-y-auto pr-2 custom-scrollbar">
                                    {selectedDateBookings.map((booking) => (
                                        <div
                                            key={booking.id}
                                            className="p-3 bg-white rounded-lg border border-[#6B3F1D]/20 shadow-sm"
                                        >
                                            <div className="flex items-start justify-between gap-3">
                                                <div className="flex-1 space-y-1">
                                                    <div className="flex items-center gap-2 text-sm font-medium text-[#3E2723]">
                                                        <Clock className="w-3.5 h-3.5 text-[#6B3F1D]" />
                                                        {booking.appointment_time}
                                                    </div>
                                                    {booking.client_name && (
                                                        <div className="flex items-center gap-2 text-xs text-gray-600">
                                                            <User className="w-3 h-3" />
                                                            {booking.client_name}
                                                        </div>
                                                    )}
                                                    {booking.services && booking.services.length > 0 && (
                                                        <div className="text-xs text-gray-500">
                                                            {booking.services.map(s => s.name).join(", ")}
                                                        </div>
                                                    )}
                                                </div>
                                                <Badge
                                                    className={`text-xs ${booking.status === "confirmed"
                                                        ? "bg-green-100 text-green-800"
                                                        : booking.status === "pending_payment"
                                                            ? "bg-yellow-100 text-yellow-800"
                                                            : "bg-gray-100 text-gray-800"
                                                        }`}
                                                >
                                                    {booking.status}
                                                </Badge>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        <div className="space-y-3">
                            <Label className="text-sm font-medium text-[#3E2723]">Availability Status</Label>
                            <Select
                                value={overrideType}
                                onValueChange={(val: any) => setOverrideType(val)}
                            >
                                <SelectTrigger className="w-full border-[#6B3F1D]/30 focus:border-[#6B3F1D] bg-white">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent className="bg-warm-beige">
                                    <SelectItem value="default">Use Weekly Schedule</SelectItem>
                                    <SelectItem value="open">Custom Hours</SelectItem>
                                    <SelectItem value="closed">Closed</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        {overrideType === "open" && (
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label className="text-sm font-medium text-[#3E2723]">Open Time</Label>
                                    <Input
                                        type="time"
                                        value={openTime}
                                        onChange={(e) => setOpenTime(e.target.value)}
                                        className="border-[#6B3F1D]/30 focus:border-[#6B3F1D] bg-white"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label className="text-sm font-medium text-[#3E2723]">Close Time</Label>
                                    <Input
                                        type="time"
                                        value={closeTime}
                                        onChange={(e) => setCloseTime(e.target.value)}
                                        className="border-[#6B3F1D]/30 focus:border-[#6B3F1D] bg-white"
                                    />
                                </div>
                            </div>
                        )}

                        {overrideType === "default" && (
                            <div className="p-4 bg-[#F5E6D3]/50 rounded-lg border border-[#6B3F1D]/20">
                                <p className="text-sm text-[#6B3F1D]">
                                    The standard weekly hours will apply to this date.
                                </p>
                            </div>
                        )}

                        {overrideType === "closed" && (
                            <div className="p-4 bg-red-50 rounded-lg border border-red-200">
                                <p className="text-sm text-red-800">
                                    No appointments will be available on this date.
                                </p>
                            </div>
                        )}
                    </div>

                    <DialogFooter className="gap-2 sm:gap-0">
                        <Button
                            variant="outline"
                            onClick={() => setIsDialogOpen(false)}
                            className="border-[#6B3F1D]/30 hover:bg-[#F5E6D3]/50 bg-white"
                        >
                            Cancel
                        </Button>
                        <Button
                            onClick={handleSaveOverride}
                            disabled={isSaving}
                            className="bg-[#6B3F1D] hover:bg-[#5A3317] text-white"
                        >
                            {isSaving ? "Saving..." : "Save Changes"}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            <style>{`
                .custom-scrollbar::-webkit-scrollbar {
                    width: 6px;
                }
                .custom-scrollbar::-webkit-scrollbar-track {
                    background: #F5E6D3;
                    border-radius: 10px;
                }
                .custom-scrollbar::-webkit-scrollbar-thumb {
                    background: #6B3F1D;
                    border-radius: 10px;
                }
                .custom-scrollbar::-webkit-scrollbar-thumb:hover {
                    background: #5A3317;
                }
            `}</style>
        </div>
    );
};
