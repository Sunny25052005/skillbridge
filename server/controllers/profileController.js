const User = require('../models/User');

const EDITABLE_STRING_FIELDS = [
  'college',
  'department',
  'experienceLevel',
  'availability',
];

const URL_FIELDS = ['profileImage', 'github', 'linkedin'];

const ALLOWED_EDITABLE_FIELDS = new Set([
  'name',
  'college',
  'department',
  'graduationYear',
  'bio',
  'profileImage',
  'skills',
  'interests',
  'experienceLevel',
  'availability',
  'github',
  'linkedin',
]);

const PROTECTED_FIELDS = new Set([
  '_id',
  'id',
  'userId',
  'email',
  'password',
  'role',
  'reputationPoints',
  'createdAt',
]);

/**
 * Formats a Mongoose User document into a safe profile payload (never includes password).
 */
const formatProfile = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  college: user.college,
  department: user.department,
  graduationYear: user.graduationYear,
  bio: user.bio,
  profileImage: user.profileImage,
  skills: user.skills,
  interests: user.interests,
  experienceLevel: user.experienceLevel,
  availability: user.availability,
  github: user.github,
  linkedin: user.linkedin,
  role: user.role,
  reputationPoints: user.reputationPoints,
  createdAt: user.createdAt,
});

const isValidHttpUrl = (value) => {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
};

const normalizeStringArray = (rawValue, fieldName) => {
  if (!Array.isArray(rawValue)) {
    return { error: `${fieldName} must be an array of strings.` };
  }

  if (rawValue.length > 30) {
    return { error: `You can list at most 30 ${fieldName}.` };
  }

  const cleaned = [];
  const seen = new Set();

  for (const item of rawValue) {
    if (typeof item !== 'string') {
      return { error: `Every item in ${fieldName} must be a text string.` };
    }
    const trimmed = item.trim();
    if (!trimmed) {
      return { error: `${fieldName} cannot contain empty entries.` };
    }
    if (trimmed.length > 50) {
      return { error: `Each ${fieldName.slice(0, -1)} cannot exceed 50 characters.` };
    }
    const normalizedKey = trimmed.toLowerCase();
    if (seen.has(normalizedKey)) {
      return { error: `Duplicate entry '${trimmed}' is not allowed in ${fieldName}.` };
    }
    seen.add(normalizedKey);
    cleaned.push(trimmed);
  }

  return { value: cleaned };
};

/**
 * Validates and extracts ONLY allowlisted editable fields from req.body.
 * Protected fields (role, reputationPoints, email, password, _id) are never included.
 */
const buildAllowedUpdates = (body) => {
  for (const key of Object.keys(body)) {
    if (PROTECTED_FIELDS.has(key)) {
      return { error: `Field '${key}' is protected and cannot be modified.` };
    }
    if (!ALLOWED_EDITABLE_FIELDS.has(key)) {
      return { error: `Unexpected field '${key}' is not allowed.` };
    }
  }

  const updates = {};

  if (body.name !== undefined) {
    if (typeof body.name !== 'string' || !body.name.trim()) {
      return { error: 'Name cannot be empty.' };
    }
    if (body.name.trim().length < 2) {
      return { error: 'Name must be at least 2 characters long.' };
    }
    if (body.name.trim().length > 60) {
      return { error: 'Name cannot exceed 60 characters.' };
    }
    updates.name = body.name.trim();
  }

  if (body.bio !== undefined) {
    if (typeof body.bio !== 'string') {
      return { error: 'Bio must be a string.' };
    }
    if (body.bio.trim().length > 500) {
      return { error: 'Bio cannot exceed 500 characters.' };
    }
    updates.bio = body.bio.trim();
  }

  if (body.graduationYear !== undefined) {
    if (body.graduationYear === null || body.graduationYear === '') {
      updates.graduationYear = null;
    } else {
      const year = Number(body.graduationYear);
      if (!Number.isInteger(year) || year < 2000 || year > 2040) {
        return { error: 'Graduation year must be a valid year between 2000 and 2040.' };
      }
      updates.graduationYear = year;
    }
  }

  for (const field of EDITABLE_STRING_FIELDS) {
    if (body[field] !== undefined) {
      if (typeof body[field] !== 'string') {
        return { error: `${field} must be a string.` };
      }
      if (body[field].length > 0 && body[field].trim().length === 0) {
        return { error: `${field} cannot contain only whitespace.` };
      }
      if (body[field].trim().length > 120) {
        return { error: `${field} cannot exceed 120 characters.` };
      }
      updates[field] = body[field].trim();
    }
  }

  for (const urlField of URL_FIELDS) {
    if (body[urlField] !== undefined) {
      if (typeof body[urlField] !== 'string') {
        return { error: `${urlField} must be a URL string.` };
      }
      const trimmedUrl = body[urlField].trim();
      if (trimmedUrl && !isValidHttpUrl(trimmedUrl)) {
        return { error: `${urlField} must be a valid http:// or https:// URL.` };
      }
      updates[urlField] = trimmedUrl;
    }
  }

  for (const arrayField of ['skills', 'interests']) {
    if (body[arrayField] !== undefined) {
      const result = normalizeStringArray(body[arrayField], arrayField);
      if (result.error) {
        return { error: result.error };
      }
      updates[arrayField] = result.value;
    }
  }

  return { updates };
};

/**
 * @desc    Get logged-in student's profile
 * @route   GET /api/profile/me
 * @access  Private
 */
const getMyProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('-password');
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Student profile not found.',
      });
    }

    return res.status(200).json({
      success: true,
      profile: formatProfile(user),
    });
  } catch (error) {
    console.error('Get My Profile Error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to load student profile.',
    });
  }
};

/**
 * @desc    Update logged-in student's own profile
 * @route   PUT /api/profile/me
 * @access  Private
 */
const updateMyProfile = async (req, res) => {
  try {
    const body = req.body || {};
    const { updates, error } = buildAllowedUpdates(body);

    if (error) {
      return res.status(400).json({
        success: false,
        message: error,
      });
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Please provide at least one editable profile field to update.',
      });
    }

    const updatedUser = await User.findByIdAndUpdate(
      req.user._id,
      { $set: updates },
      { returnDocument: 'after', runValidators: true }
    ).select('-password');

    if (!updatedUser) {
      return res.status(404).json({
        success: false,
        message: 'Student profile not found.',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Profile updated successfully!',
      profile: formatProfile(updatedUser),
    });
  } catch (err) {
    if (err.name === 'ValidationError') {
      const firstMsg = Object.values(err.errors)[0]?.message;
      return res.status(400).json({
        success: false,
        message: firstMsg || 'Invalid profile data.',
      });
    }

    if (err.name === 'CastError') {
      return res.status(400).json({
        success: false,
        message: 'Invalid profile field format.',
      });
    }

    console.error('Update My Profile Error:', err.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to update student profile.',
    });
  }
};

module.exports = { getMyProfile, updateMyProfile };
