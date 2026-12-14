const User = require('../models/User');

const PUBLIC_DEVELOPER_FIELDS =
  'name college department graduationYear bio profileImage skills interests experienceLevel availability github linkedin reputationPoints createdAt';

/**
 * Escapes special regular expression characters so user search terms like
 * "C++" or "React.js" match literally without throwing a RegExp SyntaxError.
 */
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * @desc    Search and discover registered student developers (excludes self & admins)
 * @route   GET /api/developers?search=keyword
 * @access  Private
 */
const getAllDevelopers = async (req, res) => {
  try {
    const rawSearch =
      typeof req.query.search === 'string' ? req.query.search.trim() : '';

    const filter = {
      _id: { $ne: req.user._id },
      role: 'student',
    };

    if (rawSearch) {
      const searchRegex = new RegExp(escapeRegex(rawSearch), 'i');
      filter.$or = [
        { name: searchRegex },
        { college: searchRegex },
        { department: searchRegex },
        { skills: searchRegex },
        { interests: searchRegex },
      ];
    }

    // Pagination-ready query structure (can chain .skip() and .limit() on Day 4)
    const developersQuery = User.find(filter)
      .select(PUBLIC_DEVELOPER_FIELDS)
      .sort({ createdAt: -1 });

    const developers = await developersQuery;

    return res.status(200).json({
      success: true,
      message:
        developers.length > 0
          ? 'Developers fetched successfully'
          : 'No matching developers found',
      count: developers.length,
      data: developers,
    });
  } catch (error) {
    console.error('Get All Developers Error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch developers.',
    });
  }
};

module.exports = { getAllDevelopers };
