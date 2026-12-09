const express = require('express');
const { body, param } = require('express-validator');
const {
  getEvents,
  createEvent,
  getEventById,
  updateEvent,
  deleteEvent,
  inviteToEvent,
  getInvitations,
  respondToInvitation,
  sendReminderEmailNow,
  addEventNote,
  getOutboxNotifications
} = require('../controllers/eventController');
const authMiddleware = require('../middlewares/authMiddleware');
const validateRequest = require('../middlewares/validateMiddleware');

const router = express.Router();

router.use(authMiddleware);

router.get('/notifications/outbox', getOutboxNotifications);
router.get('/invitations', getInvitations);
router.get('/', getEvents);

router.post(
  '/',
  [
    body('title').trim().notEmpty().withMessage('Event title is required').isLength({ max: 120 }),
    body('description').optional().trim().isLength({ max: 1000 }),
    body('calendarId').optional().isMongoId().withMessage('Invalid calendar ID'),
    body('type').optional().isIn(['arrangement', 'reminder', 'task']).withMessage('Invalid event category'),
    body('startDate').notEmpty().withMessage('Start date is required').isISO8601().withMessage('Invalid start date format'),
    body('endDate').optional().isISO8601().withMessage('Invalid end date format'),
    body('allDay').optional().isBoolean().withMessage('allDay must be a boolean'),
    body('color').optional().matches(/^#[0-9A-Fa-f]{6}$/).withMessage('Invalid hex color format'),
    body('location').optional().trim().isLength({ max: 200 }),
    body('status').optional().isIn(['pending', 'completed']).withMessage('Invalid task status'),
    body('priority').optional().isIn(['low', 'medium', 'high']).withMessage('Invalid priority level'),
    body('remindMinutesBefore').optional().isInt({ min: 0 }).withMessage('Reminder offset must be 0 or greater'),
    body('attendees').optional().isArray().withMessage('Attendees must be an array')
  ],
  validateRequest,
  createEvent
);

router.get(
  '/:id',
  [param('id').isMongoId().withMessage('Invalid event ID')],
  validateRequest,
  getEventById
);

router.patch(
  '/:id',
  [
    param('id').isMongoId().withMessage('Invalid event ID'),
    body('title').optional().trim().notEmpty().withMessage('Event title cannot be empty').isLength({ max: 120 }),
    body('description').optional().trim().isLength({ max: 1000 }),
    body('calendarId').optional().isMongoId().withMessage('Invalid calendar ID'),
    body('type').optional().isIn(['arrangement', 'reminder', 'task']).withMessage('Invalid event category'),
    body('startDate').optional().isISO8601().withMessage('Invalid start date format'),
    body('endDate').optional().isISO8601().withMessage('Invalid end date format'),
    body('allDay').optional().isBoolean().withMessage('allDay must be a boolean'),
    body('color').optional().matches(/^#[0-9A-Fa-f]{6}$/).withMessage('Invalid hex color format'),
    body('location').optional().trim().isLength({ max: 200 }),
    body('status').optional().isIn(['pending', 'completed']).withMessage('Invalid task status'),
    body('priority').optional().isIn(['low', 'medium', 'high']).withMessage('Invalid priority level'),
    body('remindMinutesBefore').optional().isInt({ min: 0 }).withMessage('Reminder offset must be 0 or greater'),
    body('attendees').optional().isArray().withMessage('Attendees must be an array')
  ],
  validateRequest,
  updateEvent
);

router.delete(
  '/:id',
  [param('id').isMongoId().withMessage('Invalid event ID')],
  validateRequest,
  deleteEvent
);

router.post(
  '/:id/invite',
  [
    param('id').isMongoId().withMessage('Invalid event ID'),
    body('emails').isArray({ min: 1 }).withMessage('Provide at least one email address')
  ],
  validateRequest,
  inviteToEvent
);

router.post(
  '/:id/respond',
  [
    param('id').isMongoId().withMessage('Invalid event ID'),
    body('status').isIn(['accepted', 'declined']).withMessage('Status must be accepted or declined')
  ],
  validateRequest,
  respondToInvitation
);

router.post(
  '/:id/send-reminder',
  [param('id').isMongoId().withMessage('Invalid event ID')],
  validateRequest,
  sendReminderEmailNow
);

router.post(
  '/:id/notes',
  [
    param('id').isMongoId().withMessage('Invalid event ID'),
    body('text').trim().isLength({ min: 1, max: 500 }).withMessage('Note text must be 1 to 500 characters')
  ],
  validateRequest,
  addEventNote
);

module.exports = router;
