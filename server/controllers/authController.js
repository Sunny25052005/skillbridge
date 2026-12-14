const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * @desc    Register a new student account
 * @route   POST /api/auth/register
 * @access  Public
 */
const registerUser = async (req, res) => {
  try {
    const { name, email, password } = req.body || {};

    // 1. Validate required fields are present and non-empty strings
    if (
      typeof name !== 'string' ||
      typeof email !== 'string' ||
      typeof password !== 'string' ||
      !name.trim() ||
      !email.trim() ||
      !password
    ) {
      return res.status(400).json({
        success: false,
        message: 'Please provide name, email, and password.',
      });
    }

    const trimmedName = name.trim();
    const normalizedEmail = email.trim().toLowerCase();

    if (trimmedName.length < 2) {
      return res.status(400).json({
        success: false,
        message: 'Name must be at least 2 characters long.',
      });
    }

    // 2. Validate email format
    if (!EMAIL_REGEX.test(normalizedEmail)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email address.',
      });
    }

    // 3. Validate password length before hashing
    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters long.',
      });
    }

    // 4. Check if a user with this normalized email already exists
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists.',
      });
    }

    // 5. Generate salt and hash the password (never store plain-text passwords)
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // 6. Create the user in MongoDB (force role to 'student' regardless of client input)
    const user = await User.create({
      name: trimmedName,
      email: normalizedEmail,
      password: hashedPassword,
      role: 'student',
    });

    // 7. Return safe user fields only (never return password or hash)
    return res.status(201).json({
      success: true,
      message: 'Student registered successfully!',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        reputationPoints: user.reputationPoints,
        createdAt: user.createdAt,
      },
    });
  } catch (error) {
    // Handle Mongoose schema validation errors
    if (error.name === 'ValidationError') {
      const firstError = Object.values(error.errors)[0]?.message;
      return res.status(400).json({
        success: false,
        message: firstError || 'Invalid registration data.',
      });
    }

    // Handle MongoDB duplicate-key error (race condition fallback on unique email index)
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists.',
      });
    }

    console.error('Register User Error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Something went wrong while registering your account.',
    });
  }
};

/**
 * @desc    Authenticate student and return a signed JWT token
 * @route   POST /api/auth/login
 * @access  Public
 */
const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body || {};

    // 1. Validate required fields are present
    if (
      typeof email !== 'string' ||
      typeof password !== 'string' ||
      !email.trim() ||
      !password
    ) {
      return res.status(400).json({
        success: false,
        message: 'Please provide email and password.',
      });
    }

    // 2. Normalize and validate email format
    const normalizedEmail = email.trim().toLowerCase();
    if (!EMAIL_REGEX.test(normalizedEmail)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email address.',
      });
    }

    // 3. Look up user and explicitly include password hash (User model uses select: false)
    const user = await User.findOne({ email: normalizedEmail }).select('+password');
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    // 4. Compare entered password with stored bcrypt hash
    const isPasswordMatch = await bcrypt.compare(password, user.password);
    if (!isPasswordMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    // 5. Ensure JWT secret is configured before signing
    if (!process.env.JWT_SECRET) {
      console.error('Login User Error: JWT_SECRET is not configured in environment.');
      return res.status(500).json({
        success: false,
        message: 'Authentication configuration error on server.',
      });
    }

    // 6. Sign JWT with user's MongoDB ID (never store password/hash in token)
    const token = jwt.sign(
      { id: user._id },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '1d' }
    );

    // 7. Return token and safe user info (never expose password or hash)
    return res.status(200).json({
      success: true,
      message: 'Login successful!',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        reputationPoints: user.reputationPoints,
        createdAt: user.createdAt,
      },
    });
  } catch (error) {
    console.error('Login User Error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Something went wrong while logging in.',
    });
  }
};

/**
 * @desc    Get the currently authenticated student's profile
 * @route   GET /api/auth/me
 * @access  Private (Protected by JWT middleware)
 */
const getMe = async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Not authorized. User not found.',
      });
    }

    return res.status(200).json({
      success: true,
      user: {
        id: req.user._id,
        name: req.user.name,
        email: req.user.email,
        college: req.user.college,
        department: req.user.department,
        graduationYear: req.user.graduationYear,
        bio: req.user.bio,
        profileImage: req.user.profileImage,
        skills: req.user.skills,
        interests: req.user.interests,
        experienceLevel: req.user.experienceLevel,
        availability: req.user.availability,
        github: req.user.github,
        linkedin: req.user.linkedin,
        role: req.user.role,
        reputationPoints: req.user.reputationPoints,
        createdAt: req.user.createdAt,
      },
    });
  } catch (error) {
    console.error('Get Me Error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve authenticated user.',
    });
  }
};

module.exports = { registerUser, loginUser, getMe };
