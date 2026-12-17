import { Router } from 'express';
import { authenticateToken } from '../middleware/auth.js';
import * as bookingController from '../controllers/booking-controller.js';

const router = Router();

// Protect all booking routes with Clerk auth
router.use(authenticateToken);

router.get('/', bookingController.list);
router.get('/:id', bookingController.get);
router.get('/:id/receipt', bookingController.receipt);
router.patch('/:id', bookingController.update);
router.patch('/:id/cancel', bookingController.cancel);
router.post('/availability', bookingController.checkAvailability);
router.post('/:id/calendar-sync', bookingController.calendarSync);

export { router as bookingRoutes };
