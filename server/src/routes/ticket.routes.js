import express from 'express';
import { createTicket, listTickets, getTicketById, updateTicket, deleteTicket, addComment } from '../controllers/ticket.controller.js';
import { protect } from '../middleware/auth.middleware.js';

const router = express.Router();

router.use(protect);

router.post('/', createTicket);
router.get('/', listTickets);
router.get('/:id', getTicketById);
router.patch('/:id', updateTicket);
router.delete('/:id', deleteTicket);
router.post('/:id/comments', addComment);

export default router;