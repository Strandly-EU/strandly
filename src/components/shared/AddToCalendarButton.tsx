import React from 'react';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Calendar as CalendarIcon } from 'lucide-react';
import { google, outlook, office365, yahoo, ics } from 'calendar-link';

interface AddToCalendarButtonProps {
    event: {
        title: string;
        description: string;
        startTime: string; // ISO string or YYYY-MM-DD HH:mm
        endTime: string;   // ISO string or YYYY-MM-DD HH:mm
        location?: string;
    };
    variant?: 'default' | 'outline' | 'secondary' | 'ghost' | 'link' | 'hero' | 'hero-outline';
    size?: 'default' | 'sm' | 'lg' | 'icon';
    className?: string;
}

export const AddToCalendarButton: React.FC<AddToCalendarButtonProps> = ({
    event,
    variant = 'outline',
    size = 'sm',
    className
}) => {
    const eventDetails = {
        title: event.title,
        description: event.description,
        start: event.startTime,
        end: event.endTime,
        location: event.location
    };

    const handleCalendarClick = (link: string) => {
        window.open(link, '_blank');
    };

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button variant={variant} size={size} className={className}>
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    Add to Calendar
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => handleCalendarClick(google(eventDetails))}>
                    Google Calendar
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => handleCalendarClick(outlook(eventDetails))}>
                    Outlook
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => handleCalendarClick(office365(eventDetails))}>
                    Office 365
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => handleCalendarClick(yahoo(eventDetails))}>
                    Yahoo
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => handleCalendarClick(ics(eventDetails))}>
                    iCal / Apple
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
    );
};
