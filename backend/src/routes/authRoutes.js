const express = require('express');
const { body } = require('express-validator');
const { register, login, getMe, updateMe } = require('../controllers/authController');
const authMiddleware = require('../middlewares/authMiddleware');
const validateRequest = require('../middlewares/validateMiddleware');

const router = express.Router();

router.post(
  '/register',
  [
    body('name').trim().isLength({ min: 2, max: 60 }).withMessage('Name must be between 2 and 60 characters'),
    body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
    body('region').optional().isLength({ min: 2, max: 2 }).withMessage('Region must be a 2-letter country code')
  ],
  validateRequest,
  register
);

router.post(
  '/login',
  [
    body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
    body('password').notEmpty().withMessage('Password is required')
  ],
  validateRequest,
  login
);

router.get('/me', authMiddleware, getMe);

router.patch(
  '/me',
  authMiddleware,
  [
    body('name').optional().trim().isLength({ min: 2, max: 60 }).withMessage('Name must be between 2 and 60 characters'),
    body('region').optional().isLength({ min: 2, max: 2 }).withMessage('Region must be a 2-letter country code'),
    body('defaultEventColor').optional().matches(/^#[0-9A-Fa-f]{6}$/).withMessage('Invalid hex color format')
  ],
  validateRequest,
  updateMe
);

module.exports = router;
