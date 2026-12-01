const express = require('express');
const { body, param } = require('express-validator');
const {
  getCalendars,
  createCalendar,
  updateCalendar,
  deleteCalendar,
  shareCalendar,
  removeCollaborator
} = require('../controllers/calendarController');
const authMiddleware = require('../middlewares/authMiddleware');
const validateRequest = require('../middlewares/validateMiddleware');

const router = express.Router();

router.use(authMiddleware);

router.get('/', getCalendars);

router.post(
  '/',
  [
    body('name').trim().notEmpty().withMessage('Calendar name is required').isLength({ max: 80 }),
    body('description').optional().trim().isLength({ max: 300 }),
    body('color').optional().matches(/^#[0-9A-Fa-f]{6}$/).withMessage('Invalid hex color format')
  ],
  validateRequest,
  createCalendar
);

router.patch(
  '/:id',
  [
    param('id').isMongoId().withMessage('Invalid calendar ID'),
    body('name').optional().trim().notEmpty().withMessage('Calendar name cannot be empty').isLength({ max: 80 }),
    body('description').optional().trim().isLength({ max: 300 }),
    body('color').optional().matches(/^#[0-9A-Fa-f]{6}$/).withMessage('Invalid hex color format'),
    body('myColor').optional().matches(/^#[0-9A-Fa-f]{6}$/).withMessage('Invalid hex color format'),
    body('isVisible').optional().isBoolean().withMessage('isVisible must be a boolean')
  ],
  validateRequest,
  updateCalendar
);

router.delete(
  '/:id',
  [param('id').isMongoId().withMessage('Invalid calendar ID')],
  validateRequest,
  deleteCalendar
);

router.post(
  '/:id/share',
  [
    param('id').isMongoId().withMessage('Invalid calendar ID'),
    body('email').isEmail().normalizeEmail().withMessage('Valid collaborator email is required'),
    body('role').optional().isIn(['viewer', 'editor']).withMessage('Role must be viewer or editor'),
    body('color').optional().matches(/^#[0-9A-Fa-f]{6}$/).withMessage('Invalid hex color format')
  ],
  validateRequest,
  shareCalendar
);

router.delete(
  '/:id/share/:userId',
  [
    param('id').isMongoId().withMessage('Invalid calendar ID'),
    param('userId').isMongoId().withMessage('Invalid user ID')
  ],
  validateRequest,
  removeCollaborator
);

module.exports = router;
