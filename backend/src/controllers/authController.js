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
  username: user.username || null,
  email: user.email,
  region: user.region,
  defaultEventColor: user.defaultEventColor,
  createdAt: user.createdAt
});

const register = async (req, res, next) => {
  try {
    const { name, username, email, password, region } = req.body;
    const normalizedEmail = String(email).trim().toLowerCase();
    const normalizedUsername = username ? String(username).trim().toLowerCase() : undefined;

    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(409).json({ error: 'User with this email already exists' });
    }

    if (normalizedUsername) {
      const existingLogin = await User.findOne({ username: normalizedUsername });
      if (existingLogin) {
        return res.status(409).json({ error: 'User with this login already exists' });
      }
    }

    const userPayload = {
      name: (name || username || '').trim(),
      email: normalizedEmail,
      password,
      region: region ? String(region).toUpperCase() : 'UA'
    };
    if (normalizedUsername) {
      userPayload.username = normalizedUsername;
    }

    const user = await User.create(userPayload);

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
    const { identifier, email, username, password } = req.body;
    const rawLogin = String(identifier || email || username || '').trim().toLowerCase();

    const user = await User.findOne({
      $or: [{ email: rawLogin }, { username: rawLogin }]
    }).select('+password');

    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid credentials' });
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
