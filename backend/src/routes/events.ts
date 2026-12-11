import { Router } from 'express';
import { authenticate, requireAdmin } from '../middleware/auth';
import { createEvent, getEvents, searchEvents, updateEvent, deleteEvent, addSeats } from '../controllers/eventsController';
import { bookTickets } from '../controllers/bookingsController';

const router = Router();

router.get('/search', authenticate, searchEvents);
router.get('/', authenticate, getEvents);
router.post('/', authenticate, requireAdmin, createEvent);
router.put('/:id', authenticate, requireAdmin, updateEvent);
router.delete('/:id', authenticate, requireAdmin, deleteEvent);
router.post('/:id/add-seats', authenticate, requireAdmin, addSeats);
router.post('/:id/book', authenticate, bookTickets);

export default router;
