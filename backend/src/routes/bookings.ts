import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import { getMyBookings, cancelBooking } from '../controllers/bookingsController';

const router = Router();

router.get('/me', authenticate, getMyBookings);
router.post('/:id/cancel', authenticate, cancelBooking);

export default router;
