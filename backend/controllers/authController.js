import User from '../models/User.js';
import generateToken from '../utils/generateToken.js';

const sanitizeUser = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  post: user.post,
  photo: user.photo,
  currentProject: user.currentProject,
});

// @desc    Register a new member (admins are created via seed script only)
// @route   POST /api/auth/register
// @access  Public
export const registerMember = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      res.status(400);
      throw new Error('Name, email and password are required');
    }

    const exists = await User.findOne({ email: email.toLowerCase().trim() });
    if (exists) {
      res.status(409);
      throw new Error('An account with this email already exists');
    }

    // role is always 'member' here, never taken from the request body
    const user = await User.create({ name, email, password, role: 'member' });

    res.status(201).json({
      success: true,
      token: generateToken(user),
      user: sanitizeUser(user),
    });
  } catch (error) {
    next(error);
  }
};

// Shared credential check
const authenticate = async (email, password) => {
  if (!email || !password) return null;
  const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');
  if (!user) return null;
  const match = await user.matchPassword(password);
  return match ? user : null;
};

// @desc    Member login
// @route   POST /api/auth/login
// @access  Public
export const loginMember = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const user = await authenticate(email, password);

    if (!user) {
      res.status(401);
      throw new Error('Invalid email or password');
    }

    if (user.role === 'admin') {
      res.status(403);
      throw new Error('Admins must use the admin login');
    }

    if (!user.isActive) {
      res.status(403);
      throw new Error('Your account has been deactivated');
    }

    res.json({
      success: true,
      token: generateToken(user),
      user: sanitizeUser(user),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Admin login (separate section on the auth page)
// @route   POST /api/auth/admin/login
// @access  Public
export const loginAdmin = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const user = await authenticate(email, password);

    if (!user || user.role !== 'admin') {
      res.status(401);
      throw new Error('Invalid admin credentials');
    }

    if (!user.isActive) {
      res.status(403);
      throw new Error('Your account has been deactivated');
    }

    res.json({
      success: true,
      token: generateToken(user),
      user: sanitizeUser(user),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get the logged-in user's profile
// @route   GET /api/auth/me
// @access  Private
export const getMe = async (req, res) => {
  res.json({ success: true, user: sanitizeUser(req.user) });
};