import React, { useState } from "react";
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
import { Calendar as CalendarIcon, Clock, Plus, Trash2, User } from "lucide-react";
import { useStylistBookings } from "@/hooks/useStylistBookings";
import { useUser } from "@clerk/clerk-react";

interface BlockedPeriod {
    start: string;
    end: string;
}

interface AvailabilityOverride {
    open: string;
    close: string;
    closed: boolean;
    blockedPeriods?: BlockedPeriod[];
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
    const { user } = useUser();
    const stylistId = user?.publicMetadata?.stylistId as number;

    const [selectedDate, setSelectedDate] = useState<Date | undefined>(undefined);
    const [currentMonth, setCurrentMonth] = useState<Date>(new Date());
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [overrideType, setOverrideType] = useState<"default" | "open" | "closed">("default");
    const [openTime, setOpenTime] = useState("09:00");
    const [closeTime, setCloseTime] = useState("17:00");
    const [blockedPeriods, setBlockedPeriods] = useState<BlockedPeriod[]>([]);
    const [isSaving, setIsSaving] = useState(false);

    // Fetch bookings for the current month
    const { data: bookings = [] } = useStylistBookings(stylistId, currentMonth);

    // Helper to get override for a date
    const getOverride = (date: Date) => {
        if (!availability.overrides) return null;
        const dateStr = format(date, "yyyy-MM-dd");
        return availability.overrides[dateStr];
    };

    // Helper to check if a date has bookings
    const hasBookings = (date: Date) => {
        const dateStr = format(date, "yyyy-MM-dd");
        return bookings.some(booking => booking.appointment_date === dateStr);
    };

    // Get bookings for selected date
    const selectedDateBookings = selectedDate
        ? bookings.filter(b => b.appointment_date === format(selectedDate, "yyyy-MM-dd"))
        : [];

    // Handle date selection
    const handleDayClick = (date: Date) => {
        setSelectedDate(date);
        const override = getOverride(date);

        if (override) {
            if (override.closed) {
                setOverrideType("closed");
                setBlockedPeriods([]);
            } else {
                setOverrideType("open");
                setOpenTime(override.open);
                setCloseTime(override.close);
                setBlockedPeriods(override.blockedPeriods || []);
            }
        } else {
            setOverrideType("default");
            setOpenTime("09:00");
            setCloseTime("17:00");
            setBlockedPeriods([]);
        }

        setIsDialogOpen(true);
    };

    const addBlockedPeriod = () => {
        setBlockedPeriods([...blockedPeriods, { start: "12:00", end: "13:00" }]);
    };

    const removeBlockedPeriod = (index: number) => {
        const newPeriods = [...blockedPeriods];
        newPeriods.splice(index, 1);
        setBlockedPeriods(newPeriods);
    };

    const updateBlockedPeriod = (index: number, field: keyof BlockedPeriod, value: string) => {
        const newPeriods = [...blockedPeriods];
        newPeriods[index] = { ...newPeriods[index], [field]: value };
        setBlockedPeriods(newPeriods);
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

        if (overrideType === "default" && blockedPeriods.length === 0) {
            delete newAvailability.overrides[dateStr];
        } else {
            newAvailability.overrides[dateStr] = {
                closed: overrideType === "closed",
                open: overrideType === "default" ? openTime : openTime,
                close: overrideType === "default" ? closeTime : closeTime,
                blockedPeriods: overrideType === "closed" ? [] : blockedPeriods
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
                            color: #6B3F1D !important;
                        }
                        
                        .custom-daypicker .rdp-nav_button:hover {
                            background-color: #F5E6D3;
                            color: #5A3317 !important;
                        }

                        .custom-daypicker .rdp-day_today {
                            font-weight: 700;
                            border: 1px solid #6B3F1D !important;
                            background-color: transparent !important;
                            color: #6B3F1D !important;
                        }

                        .custom-daypicker .rdp-day_selected:not(.rdp-day_disabled) {
                            background-color: #6B3F1D !important;
                            color: #FFF8F0 !important;
                            font-weight: 600;
                            border: none !important;
                        }

                        .custom-daypicker .rdp-day:hover:not(.rdp-day_disabled):not(.rdp-day_selected) {
                            background-color: #F5E6D3 !important;
                            color: #5A3317 !important;
                        }

                        .custom-daypicker .rdp-day_disabled {
                            opacity: 0.4;
                            background-color: transparent !important;
                            color: #A1887F !important; /* Muted brown */
                            cursor: not-allowed;
                        }

                        /* Day Off - Hatched pattern */
                        .custom-daypicker .day-closed {
                            background-image: repeating-linear-gradient(
                                45deg,
                                #FFEBEE,
                                #FFEBEE 10px,
                                #FFCDD2 10px,
                                #FFCDD2 20px
                            ) !important;
                            color: #B71C1C !important;
                            font-weight: 600;
                            border: 1px solid #EF9A9A !important;
                        }
                        
                        /* Custom Hours - Solid warm beige */
                        .custom-daypicker .day-custom {
                            background-color: #D7CCC8 !important;
                            color: #3E2723 !important;
                            font-weight: 600;
                            border: 1px dashed #8D6E63 !important;
                        }
                        
                        /* Bookings - Copper dot */
                        .custom-daypicker .day-has-bookings::after {
                            content: '';
                            position: absolute;
                            top: 4px;
                            right: 4px;
                            width: 6px;
                            height: 6px;
                            border-radius: 50%;
                            background-color: #BF360C; /* Deep copper/rust */
                            box-shadow: 0 0 0 1px #FFF8F0;
                        }
                    `}</style>

                    <div className="custom-daypicker">
                        <DayPicker
                            mode="single"
                            selected={selectedDate}
                            onDayClick={handleDayClick}
                            onMonthChange={setCurrentMonth}
                            disabled={{ before: new Date() }}
                            modifiers={{
                                closed: (date) => {
                                    const override = getOverride(date);
                                    return !!override?.closed;
                                },
                                custom: (date) => {
                                    const override = getOverride(date);
                                    return !!override && !override.closed;
                                },
                                hasBookings: (date) => hasBookings(date),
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
                                <div className="w-4 h-4 rounded border border-[#6B3F1D]" />
                                <span className="text-sm text-gray-700">Today</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <div className="w-4 h-4 rounded bg-[#D7CCC8] border border-dashed border-[#8D6E63]" />
                                <span className="text-sm text-gray-700">Custom Hours</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <div className="w-4 h-4 rounded bg-[#FFEBEE] border border-[#EF9A9A]" style={{ backgroundImage: 'repeating-linear-gradient(45deg, #FFEBEE, #FFEBEE 2px, #FFCDD2 2px, #FFCDD2 4px)' }} />
                                <span className="text-sm text-gray-700">Day Off</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <div className="w-2 h-2 rounded-full bg-[#BF360C]" />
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
                                                    <div className="flex flex-col gap-1">
                                                        {override.closed ? (
                                                            <Badge className="bg-red-100 text-red-800 hover:bg-red-100 border-0 w-fit">
                                                                Day Off
                                                            </Badge>
                                                        ) : (
                                                            <div className="flex flex-col gap-1">
                                                                <Badge className="bg-[#8B6F47]/10 text-[#6B3F1D] hover:bg-[#8B6F47]/20 border-0 flex items-center gap-1 w-fit">
                                                                    <Clock className="w-3 h-3" />
                                                                    Working: {override.open} - {override.close}
                                                                </Badge>
                                                                {override.blockedPeriods && override.blockedPeriods.length > 0 && (
                                                                    <div className="flex flex-col gap-1 mt-1">
                                                                        {override.blockedPeriods.map((period, idx) => (
                                                                            <span key={idx} className="text-xs text-[#6B3F1D]/80 flex items-center gap-1">
                                                                                <span className="w-1.5 h-1.5 rounded-full bg-[#6B3F1D]/40"></span>
                                                                                Break: {period.start} - {period.end}
                                                                            </span>
                                                                        ))}
                                                                    </div>
                                                                )}
                                                            </div>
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
                        {/* Bookings Section */}
                        {selectedDateBookings.length > 0 && (
                            <div className="mb-6 p-4 bg-white/50 rounded-lg border border-[#6B3F1D]/10">
                                <h4 className="text-sm font-medium text-[#6B3F1D] mb-3 flex items-center gap-2">
                                    <User className="w-4 h-4" />
                                    Bookings for this day
                                </h4>
                                <div className="space-y-2">
                                    {selectedDateBookings.map(booking => (
                                        <div key={booking.id} className="flex items-center justify-between text-sm p-2 bg-white rounded border border-[#6B3F1D]/10">
                                            <div className="flex items-center gap-2">
                                                <Badge variant="outline" className="border-[#6B3F1D]/30 text-[#6B3F1D]">
                                                    {booking.appointment_time.slice(0, 5)}
                                                </Badge>
                                                <span className="text-[#3E2723] font-medium">
                                                    {booking.client_name || "Client Booking"}
                                                </span>
                                            </div>
                                            <Badge className="bg-green-100 text-green-800 hover:bg-green-100 border-0">
                                                {booking.status}
                                            </Badge>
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

                        {overrideType !== "closed" && (
                            <div className="space-y-3 border-t border-[#6B3F1D]/20 pt-4">
                                <div className="flex items-center justify-between">
                                    <Label className="text-sm font-medium text-[#3E2723]">Blocked Hours (Breaks)</Label>
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={addBlockedPeriod}
                                        className="h-8 text-[#6B3F1D] hover:bg-[#6B3F1D]/10"
                                    >
                                        <Plus className="w-4 h-4 mr-1" />
                                        Add Break
                                    </Button>
                                </div>

                                <div className="space-y-2">
                                    {blockedPeriods.map((period, index) => (
                                        <div key={index} className="flex items-center gap-2">
                                            <Input
                                                type="time"
                                                value={period.start}
                                                onChange={(e) => updateBlockedPeriod(index, "start", e.target.value)}
                                                className="border-[#6B3F1D]/30 focus:border-[#6B3F1D] bg-white"
                                            />
                                            <span className="text-[#6B3F1D]">-</span>
                                            <Input
                                                type="time"
                                                value={period.end}
                                                onChange={(e) => updateBlockedPeriod(index, "end", e.target.value)}
                                                className="border-[#6B3F1D]/30 focus:border-[#6B3F1D] bg-white"
                                            />
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                onClick={() => removeBlockedPeriod(index)}
                                                className="h-9 w-9 text-red-500 hover:bg-red-50 hover:text-red-600"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </Button>
                                        </div>
                                    ))}
                                    {blockedPeriods.length === 0 && (
                                        <p className="text-xs text-[#6B3F1D]/60 italic">
                                            No blocked hours added.
                                        </p>
                                    )}
                                </div>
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
