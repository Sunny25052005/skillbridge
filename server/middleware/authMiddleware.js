const jwt = require('jsonwebtoken');
const User = require('../models/User');

/**
 * Protects private routes by verifying the Bearer JWT in the Authorization header
 * and attaching the authenticated user document (without password) to req.user.
 */
const protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    // 1. Check that the Authorization header exists and uses "Bearer <token>" format
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Not authorized. No Bearer token provided.',
      });
    }

    // 2. Extract the token part after "Bearer "
    const token = authHeader.split(' ')[1];
    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Not authorized. Token is missing.',
      });
    }

    // 3. Ensure server JWT_SECRET is configured
    if (!process.env.JWT_SECRET) {
      console.error('Auth Middleware Error: JWT_SECRET is not configured.');
      return res.status(500).json({
        success: false,
        message: 'Authentication configuration error on server.',
      });
    }

    // 4. Verify signature and expiration using JWT_SECRET
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // 5. Look up the user in MongoDB and explicitly exclude password
    const user = await User.findById(decoded.id).select('-password');
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Not authorized. User no longer exists.',
      });
    }

    // 6. Attach the authenticated user to the request object and continue
    req.user = user;
    return next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        message: 'Token expired. Please log in again.',
      });
    }

    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({
        success: false,
        message: 'Invalid token. Authorization denied.',
      });
    }

    console.error('Auth Middleware Error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Authentication verification failed.',
    });
  }
};

module.exports = { protect };
