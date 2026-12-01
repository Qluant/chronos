const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Calendar = require('../models/Calendar');

const generateToken = (userId) => {
  const secret = process.env.JWT_SECRET || 'supersecretjwtkey_change_in_production';
  return jwt.sign({ id: userId }, secret, { expiresIn: '7d' });
};

const sanitizeUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  region: user.region,
  defaultEventColor: user.defaultEventColor,
  createdAt: user.createdAt
});

const register = async (req, res, next) => {
  try {
    const { name, email, password, region } = req.body;
    const normalizedEmail = String(email).trim().toLowerCase();

    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(409).json({ error: 'User with this email already exists' });
    }

    const user = await User.create({
      name,
      email: normalizedEmail,
      password,
      region: region ? String(region).toUpperCase() : 'UA'
    });

    const defaultCalendar = await Calendar.create({
      name: 'Main',
      description: 'Default personal calendar',
      color: '#3b82f6',
      owner: user._id,
      isDefault: true,
      isVisible: true
    });

    const token = generateToken(user._id);
    return res.status(201).json({
      token,
      user: sanitizeUser(user),
      defaultCalendar
    });
  } catch (err) {
    return next(err);
  }
};

const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const normalizedEmail = String(email).trim().toLowerCase();

    const user = await User.findOne({ email: normalizedEmail }).select('+password');
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const existingDefault = await Calendar.findOne({ owner: user._id, isDefault: true });
    if (!existingDefault) {
      await Calendar.create({
        name: 'Main',
        description: 'Default personal calendar',
        color: '#3b82f6',
        owner: user._id,
        isDefault: true,
        isVisible: true
      });
    }

    const token = generateToken(user._id);
    return res.status(200).json({
      token,
      user: sanitizeUser(user)
    });
  } catch (err) {
    return next(err);
  }
};

const getMe = async (req, res) => {
  return res.status(200).json({ user: sanitizeUser(req.user) });
};

const updateMe = async (req, res, next) => {
  try {
    const { name, region, defaultEventColor } = req.body;
    const updates = {};
    if (name !== undefined) {
      updates.name = name;
    }
    if (region !== undefined) {
      updates.region = String(region).toUpperCase();
    }
    if (defaultEventColor !== undefined) {
      updates.defaultEventColor = defaultEventColor;
    }

    const updatedUser = await User.findByIdAndUpdate(
      req.user._id,
      updates,
      { new: true, runValidators: true }
    );

    return res.status(200).json({ user: sanitizeUser(updatedUser) });
  } catch (err) {
    return next(err);
  }
};

module.exports = { register, login, getMe, updateMe };
