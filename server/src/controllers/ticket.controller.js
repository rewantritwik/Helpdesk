import Ticket from '../models/Ticket.js';
import User from '../models/User.js';

const PRIORITIES = ['low', 'medium', 'high'];
const STATUSES = ['open', 'in-progress', 'resolved'];
const STATUS_TRANSITIONS = {
  open: 'in-progress',
  'in-progress': 'resolved'
};

const validateTicketPayload = (body, { partial = false } = {}) => {
  const errors = [];

  if (!partial || body.title !== undefined) {
    if (typeof body.title !== 'string' || body.title.trim().length === 0) {
      errors.push('Title is required');
    }
  }

  if (body.description !== undefined && typeof body.description !== 'string') {
    errors.push('Description must be a string');
  }

  if (body.priority !== undefined) {
    if (!PRIORITIES.includes(body.priority)) {
      errors.push('Priority must be low, medium or high');
    }
  }

  if (body.status !== undefined) {
    if (!STATUSES.includes(body.status)) {
      errors.push('Status must be open, in-progress or resolved');
    }
  }

  if (
    body.assignedTo !== undefined &&
    body.assignedTo !== null &&
    body.assignedTo !== '' &&
    !/^[0-9a-fA-F]{24}$/.test(body.assignedTo)
  ) {
    errors.push('assignedTo must be a valid user id');
  }

  if (errors.length > 0) {
    const err = new Error(errors.join('; '));
    err.status = 400;
    throw err;
  }
};

const validateCommentPayload = (body) => {
  if (typeof body.content !== 'string' || body.content.trim().length === 0) {
    const err = new Error('Comment content is required');
    err.status = 400;
    throw err;
  }
};

export const createTicket = async (req, res, next) => {
  try {
    validateTicketPayload(req.body);

    const status = req.user.role === 'admin' && req.body.status
      ? req.body.status
      : 'open';

    const ticket = new Ticket({
      title: req.body.title.trim(),
      description: req.body.description || '',
      priority: req.body.priority || 'medium',
      status,
      createdBy: req.user._id
    });

    const saved = await ticket.save();
    res.status(201).json(saved);
  } catch (error) {
    next(error);
  }
};

export const listTickets = async (req, res, next) => {
  try {
    const { status, priority } = req.query;

    if (status && !STATUSES.includes(status)) {
      return res.status(400).json({ message: 'Invalid status filter' });
    }
    if (priority && !PRIORITIES.includes(priority)) {
      return res.status(400).json({ message: 'Invalid priority filter' });
    }

    const filter = {};
    if (status) filter.status = status;
    if (priority) filter.priority = priority;

    const query = Ticket.find(filter)
      .populate('assignedTo', 'name email')
      .populate('createdBy', 'name email');

    if (!req.user || req.user.role !== 'admin') {
      // employees see only their own tickets
      query.where('createdBy').equals(req.user._id);
    }

    const tickets = await query;
    res.json(tickets);
  } catch (error) {
    next(error);
  }
};

export const getTicketById = async (req, res, next) => {
  try {
    const ticket = await Ticket.findById(req.params.id)
      .populate('assignedTo', 'name email')
      .populate('createdBy', 'name email');

    if (!ticket) {
      const err = new Error('Ticket not found');
      err.status = 404;
      return next(err);
    }

    if (
      !req.user ||
      (
        req.user.role !== 'admin' &&
        ticket.createdBy._id.toString() !== req.user._id.toString()
      )
    ) {
      const err = new Error('Not authorized to view this ticket');
      err.status = 403;
      return next(err);
    }

    res.json(ticket);
  } catch (error) {
    next(error);
  }
};

export const updateTicket = async (req, res, next) => {
  try {
    validateTicketPayload(req.body, { partial: true });

    const updateData = {};
    if (req.body.title !== undefined) updateData.title = req.body.title.trim();
    if (req.body.description !== undefined) updateData.description = req.body.description;
    if (req.body.priority !== undefined) updateData.priority = req.body.priority;
    if (req.body.status !== undefined) updateData.status = req.body.status;
    if (req.body.assignedTo !== undefined) {
      updateData.assignedTo = req.body.assignedTo === '' ? null : req.body.assignedTo;
    }

    const ticket = await Ticket.findById(req.params.id).populate('createdBy');
    if (!ticket) {
      const err = new Error('Ticket not found');
      err.status = 404;
      return next(err);
    }

    if (!req.user || (req.user.role !== 'admin' && ticket.createdBy._id.toString() !== req.user._id.toString())) {
      const err = new Error('Not authorized to modify this ticket');
      err.status = 403;
      return next(err);
    }

    const isAdmin = req.user.role === 'admin';
    const changesRestrictedFields =
      updateData.assignedTo !== undefined || updateData.status !== undefined;

    if (!isAdmin && changesRestrictedFields) {
      const err = new Error('Only admins can assign tickets or change status');
      err.status = 403;
      return next(err);
    }

    if (
      isAdmin &&
      updateData.assignedTo !== undefined &&
      updateData.assignedTo !== null
    ) {
      const assignedUser = await User.findById(updateData.assignedTo).select('_id');
      if (!assignedUser) {
        const err = new Error('assignedTo user does not exist');
        err.status = 400;
        return next(err);
      }
    }

    if (updateData.status !== undefined && updateData.status !== ticket.status) {
      if (STATUS_TRANSITIONS[ticket.status] !== updateData.status) {
        const err = new Error(
          `Invalid status transition: ${ticket.status} cannot move to ${updateData.status}`
        );
        err.status = 400;
        return next(err);
      }
    }

    Object.assign(ticket, updateData);
    const saved = await ticket.save();
    res.json(saved);
  } catch (error) {
    next(error);
  }
};

export const deleteTicket = async (req, res, next) => {
  try {
    const ticket = await Ticket.findById(req.params.id);
    if (!ticket) {
      const err = new Error('Ticket not found');
      err.status = 404;
      return next(err);
    }

    if (!req.user || (req.user.role !== 'admin' && ticket.createdBy.toString() !== req.user._id.toString())) {
      const err = new Error('Not authorized to delete this ticket');
      err.status = 403;
      return next(err);
    }

    await ticket.deleteOne();
    res.json({ message: 'Ticket deleted' });
  } catch (error) {
    next(error);
  }
};

export const addComment = async (req, res, next) => {
  try {
    validateCommentPayload(req.body);

    const ticket = await Ticket.findById(req.params.id);
    if (!ticket) {
      const err = new Error('Ticket not found');
      err.status = 404;
      return next(err);
    }

    // Only admin or the creator can comment
    if (!req.user || (req.user.role !== 'admin' && ticket.createdBy.toString() !== req.user._id.toString())) {
      const err = new Error('Not authorized to comment on this ticket');
      err.status = 403;
      return next(err);
    }

    const comment = { content: req.body.content.trim(), author: req.user._id };
    ticket.comments.push(comment);
    await ticket.save();

    await ticket.populate({ path: 'comments.author', select: '-password' });
    res.json(ticket.comments);
  } catch (error) {
    next(error);
  }
};