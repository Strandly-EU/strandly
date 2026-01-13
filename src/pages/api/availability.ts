import { NextApiRequest, NextApiResponse } from 'next';
import { getServerSession } from 'next-auth/next';
import { authOptions } from './auth/[...nextauth]';
import { prisma } from '@/lib/prisma';

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const session = await getServerSession(req, res, authOptions);
    if (!session) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { stylistId, date } = req.body;

    if (!stylistId || !date) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // Get stylist's working hours and availability
    const stylist = await prisma.stylist.findUnique({
      where: { id: String(stylistId) },
      include: {
        availability: true,
        appointments: {
          where: {
            date: {
              equals: new Date(date),
            },
            status: {
              not: 'cancelled',
            },
          },
        },
      },
    });

    if (!stylist) {
      return res.status(404).json({ error: 'Stylist not found' });
    }

    // Default working hours (10 AM to 6 PM)
    const defaultWorkingHours = {
      start: 10, // 10 AM
      end: 18,   // 6 PM
    };

    // Get available time slots (30-minute intervals)
    const timeSlots = [];
    const startHour = stylist.availability?.startHour ?? defaultWorkingHours.start;
    const endHour = stylist.availability?.endHour ?? defaultWorkingHours.end;

    for (let hour = startHour; hour < endHour; hour++) {
      for (let minute of [0, 30]) {
        const time = `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
        const slotStart = new Date(date);
        const [h, m] = time.split(':').map(Number);
        slotStart.setHours(h, m, 0, 0);

        // Check if slot is available (not booked)
        const isBooked = stylist.appointments.some((appt: any) => {
          const apptTime = new Date(appt.date);
          return apptTime.getHours() === h && apptTime.getMinutes() === m;
        });

        timeSlots.push({
          time,
          available: !isBooked,
        });
      }
    }

    return res.status(200).json({ timeSlots });
  } catch (error) {
    console.error('Error checking availability:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}
