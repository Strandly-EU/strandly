import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Clock, ArrowRight, ArrowLeft } from 'lucide-react';
import { useToastSimple } from '@/hooks/use-toast-simple';

interface BusinessHours {
    open: string;
    close: string;
    closed: boolean;
}

interface WeeklyHours {
    [key: string]: BusinessHours;
}

const AvailabilityPage = () => {
    const navigate = useNavigate();
    const { showSuccess } = useToastSimple();

    const defaultHours: BusinessHours = { open: "09:00", close: "17:00", closed: false };
    const closedHours: BusinessHours = { open: "09:00", close: "17:00", closed: true };

    const [businessHours, setBusinessHours] = useState<WeeklyHours>({
        monday: { ...defaultHours },
        tuesday: { ...defaultHours },
        wednesday: { ...defaultHours },
        thursday: { ...defaultHours },
        friday: { ...defaultHours },
        saturday: { ...closedHours },
        sunday: { ...closedHours },
    });

    useEffect(() => {
        // Load existing data from localStorage
        const savedData = JSON.parse(localStorage.getItem('stylistOnboardingData') || '{}');
        if (savedData.availability) {
            setBusinessHours(savedData.availability);
        }
    }, []);

    const handleHoursChange = (day: string, field: keyof BusinessHours, value: any) => {
        setBusinessHours(prev => ({
            ...prev,
            [day]: {
                ...prev[day],
                [field]: value
            }
        }));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        // Save to localStorage
        const savedData = JSON.parse(localStorage.getItem('stylistOnboardingData') || '{}');
        localStorage.setItem('stylistOnboardingData', JSON.stringify({
            ...savedData,
            availability: businessHours
        }));

        showSuccess('Availability saved!');
        navigate('/onboarding/stylist/specialties');
    };

    const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];

    return (
        <div className="min-h-screen bg-cream flex flex-col items-center justify-center p-4 sm:p-8 font-body text-foreground">
            <div className="w-full max-w-2xl">
                <h1 className="font-display text-3xl sm:text-4xl text-center mb-6 sm:mb-8 text-brown-700">Strandly Account Setup</h1>

                <Card className="bg-background border-strandly-brown/30 shadow-warm">
                    <CardHeader>
                        <CardTitle className="text-2xl font-display text-center">Set Your Availability</CardTitle>
                        <p className="text-center text-muted-foreground">
                            Define your standard weekly working hours. You can adjust these later in your dashboard.
                        </p>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={handleSubmit} className="space-y-6">
                            <div className="space-y-3">
                                {days.map((day) => (
                                    <div
                                        key={day}
                                        className="flex flex-col sm:flex-row sm:items-center justify-between p-4 bg-strandly-brown/5 rounded-lg border border-strandly-brown/20 gap-3 sm:gap-0"
                                    >
                                        <div className="w-32">
                                            <label className="block text-sm font-medium text-foreground capitalize flex items-center gap-2">
                                                <Clock className="w-4 h-4 text-strandly-brown" />
                                                {day}
                                            </label>
                                        </div>

                                        <div className="flex items-center gap-4 flex-1 justify-end">
                                            <div className="flex items-center gap-2">
                                                <input
                                                    type="checkbox"
                                                    id={`closed-${day}`}
                                                    checked={!businessHours[day].closed}
                                                    onChange={(e) => handleHoursChange(day, 'closed', !e.target.checked)}
                                                    className="h-4 w-4 rounded border-strandly-brown text-strandly-brown focus:ring-strandly-brown"
                                                />
                                                <label htmlFor={`closed-${day}`} className="text-sm text-foreground">
                                                    Open
                                                </label>
                                            </div>

                                            {!businessHours[day].closed && (
                                                <div className="flex items-center gap-2">
                                                    <input
                                                        type="time"
                                                        value={businessHours[day].open}
                                                        onChange={(e) => handleHoursChange(day, 'open', e.target.value)}
                                                        className="p-2 text-sm bg-background border border-strandly-brown/30 rounded-md focus:border-strandly-brown focus:ring-strandly-brown"
                                                    />
                                                    <span className="text-muted-foreground">-</span>
                                                    <input
                                                        type="time"
                                                        value={businessHours[day].close}
                                                        onChange={(e) => handleHoursChange(day, 'close', e.target.value)}
                                                        className="p-2 text-sm bg-background border border-strandly-brown/30 rounded-md focus:border-strandly-brown focus:ring-strandly-brown"
                                                    />
                                                </div>
                                            )}

                                            {businessHours[day].closed && (
                                                <span className="text-sm text-muted-foreground italic px-2">Closed</span>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>

                            <div className="flex justify-between pt-4">
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => navigate('/onboarding/stylist/services')}
                                    className="border-strandly-brown text-strandly-brown hover:bg-strandly-brown/10"
                                >
                                    <ArrowLeft className="w-4 h-4 mr-2" />
                                    Back
                                </Button>
                                <Button
                                    type="submit"
                                    className="bg-strandly-brown hover:bg-strandly-brown/90 text-white"
                                >
                                    Next
                                    <ArrowRight className="w-4 h-4 ml-2" />
                                </Button>
                            </div>
                        </form>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
};

export default AvailabilityPage;
