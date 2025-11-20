import React, { useState } from "react";
import { DayPicker } from "react-day-picker";
import { format, parseISO } from "date-fns";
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
import { Calendar as CalendarIcon, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";

interface AvailabilityOverride {
    open: string;
    close: string;
    closed: boolean;
}

interface AvailabilityData {
    [key: string]: any; // For weekly schedule (monday, tuesday, etc.)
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
            // Default times just in case they switch to 'open'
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
            // Remove override
            delete newAvailability.overrides[dateStr];
        } else {
            // Set override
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

    // Custom modifiers for the calendar
    const modifiers = {
        hasOverride: (date: Date) => !!getOverride(date),
        isClosed: (date: Date) => {
            const override = getOverride(date);
            return !!override?.closed;
        },
        isOpenOverride: (date: Date) => {
            const override = getOverride(date);
            return !!override && !override.closed;
        },
    };

    const modifiersStyles = {
        hasOverride: { fontWeight: "bold" },
        isClosed: { color: "var(--destructive)", textDecoration: "line-through" },
        isOpenOverride: { color: "var(--primary)" },
    };

    return (
        <div className="space-y-4">
            <div className="flex flex-col md:flex-row gap-8">
                <div className="p-4 bg-background border border-border rounded-lg shadow-sm w-fit">
                    <DayPicker
                        mode="single"
                        selected={selectedDate}
                        onSelect={setSelectedDate}
                        onDayClick={handleDayClick}
                        modifiers={modifiers}
                        modifiersStyles={modifiersStyles}
                        className="p-0"
                        classNames={{
                            day_selected: "bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground focus:bg-primary focus:text-primary-foreground",
                            day_today: "bg-accent text-accent-foreground",
                        }}
                        footer={
                            <div className="mt-4 text-sm text-muted-foreground flex gap-4 justify-center">
                                <div className="flex items-center gap-1">
                                    <div className="w-2 h-2 rounded-full bg-primary" />
                                    <span>Custom Hours</span>
                                </div>
                                <div className="flex items-center gap-1">
                                    <div className="w-2 h-2 rounded-full bg-destructive" />
                                    <span>Closed</span>
                                </div>
                            </div>
                        }
                    />
                </div>

                <div className="flex-1 space-y-6">
                    <div className="bg-muted/30 p-6 rounded-lg border border-border">
                        <h3 className="text-lg font-medium mb-2 flex items-center gap-2">
                            <CalendarIcon className="w-5 h-5 text-primary" />
                            Date-Specific Availability
                        </h3>
                        <p className="text-muted-foreground text-sm mb-4">
                            Click on a date in the calendar to set specific hours or mark it as closed.
                            This overrides your weekly recurring schedule.
                        </p>

                        <div className="space-y-2">
                            <h4 className="text-sm font-medium">Upcoming Overrides</h4>
                            {availability.overrides && Object.keys(availability.overrides).length > 0 ? (
                                <div className="space-y-2 max-h-[300px] overflow-y-auto pr-2">
                                    {Object.entries(availability.overrides)
                                        .sort(([a], [b]) => a.localeCompare(b))
                                        .filter(([date]) => new Date(date) >= new Date(new Date().setHours(0, 0, 0, 0)))
                                        .map(([date, override]) => (
                                            <div key={date} className="flex items-center justify-between p-3 bg-background rounded border border-border text-sm">
                                                <div className="flex items-center gap-3">
                                                    <Badge variant="outline">{format(parseISO(date), "MMM d, yyyy")}</Badge>
                                                    <span className={cn(override.closed ? "text-destructive" : "text-primary")}>
                                                        {override.closed ? "Closed" : `${override.open} - ${override.close}`}
                                                    </span>
                                                </div>
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    onClick={() => handleDayClick(parseISO(date))}
                                                >
                                                    Edit
                                                </Button>
                                            </div>
                                        ))}
                                </div>
                            ) : (
                                <div className="text-sm text-muted-foreground italic p-4 text-center border border-dashed rounded">
                                    No upcoming overrides set.
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                <DialogContent className="sm:max-w-[425px]">
                    <DialogHeader>
                        <DialogTitle>
                            {selectedDate ? format(selectedDate, "EEEE, MMMM d, yyyy") : "Edit Availability"}
                        </DialogTitle>
                    </DialogHeader>

                    <div className="grid gap-4 py-4">
                        <div className="space-y-2">
                            <Label>Availability Status</Label>
                            <Select
                                value={overrideType}
                                onValueChange={(val: any) => setOverrideType(val)}
                            >
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="default">Use Weekly Schedule (Default)</SelectItem>
                                    <SelectItem value="open">Custom Hours</SelectItem>
                                    <SelectItem value="closed">Closed</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        {overrideType === "open" && (
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label>Open Time</Label>
                                    <Input
                                        type="time"
                                        value={openTime}
                                        onChange={(e) => setOpenTime(e.target.value)}
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label>Close Time</Label>
                                    <Input
                                        type="time"
                                        value={closeTime}
                                        onChange={(e) => setCloseTime(e.target.value)}
                                    />
                                </div>
                            </div>
                        )}

                        {overrideType === "default" && (
                            <div className="p-3 bg-muted rounded text-sm text-muted-foreground flex gap-2">
                                <AlertCircle className="w-4 h-4 mt-0.5" />
                                <p>The standard hours for this day of the week will be applied.</p>
                            </div>
                        )}
                    </div>

                    <DialogFooter>
                        <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
                            Cancel
                        </Button>
                        <Button onClick={handleSaveOverride} disabled={isSaving}>
                            {isSaving ? "Saving..." : "Save Changes"}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
};
