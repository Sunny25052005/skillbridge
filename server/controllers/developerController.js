const User = require('../models/User');
const { calculateCompatibility } = require('../utils/compatibilityScore');

const PUBLIC_DEVELOPER_FIELDS =
  'name college department graduationYear bio profileImage skills interests experienceLevel availability github linkedin reputationPoints createdAt';

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 50;

const DB_SORT_OPTIONS = {
  newest: { createdAt: -1 },
  oldest: { createdAt: 1 },
  name_asc: { name: 1, createdAt: -1 },
  name_desc: { name: -1, createdAt: -1 },
};

const VALID_SORT_KEYS = [...Object.keys(DB_SORT_OPTIONS), 'compatibility'];

const ALLOWED_QUERY_PARAMS = new Set([
  'search',
  'skills',
  'interests',
  'college',
  'department',
  'graduationYear',
  'sort',
  'page',
  'limit',
]);

/**
 * Escapes special regular expression characters so user input like
 * "C++" or "React.js" matches literally without throwing a RegExp SyntaxError.
 */
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Ensures query parameters are plain strings (blocking NoSQL operator objects like ?college[$ne]=x).
 */
const getStringParam = (rawValue, paramName) => {
  if (rawValue === undefined) {
    return { value: '' };
  }
  if (typeof rawValue !== 'string') {
    return { error: `Invalid '${paramName}' query parameter.` };
  }
  return { value: rawValue.trim() };
};

/**
 * Parses comma-separated filter values (e.g. "React.js,Node.js") into
 * case-insensitive escaped RegExp objects for MongoDB $in matching.
 */
const parseRegexList = (rawValue, paramName) => {
  const { value, error } = getStringParam(rawValue, paramName);
  if (error) return { error };
  if (!value) return { values: [] };

  const regexList = value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
    .map((item) => new RegExp(escapeRegex(item), 'i'));

  return { values: regexList };
};

/**
 * Parses and validates pagination parameters (page, limit) with a hard cap of MAX_LIMIT.
 */
const parsePagination = (query) => {
  const pageParam = getStringParam(query.page, 'page');
  if (pageParam.error) return { error: pageParam.error };

  const limitParam = getStringParam(query.limit, 'limit');
  if (limitParam.error) return { error: limitParam.error };

  let page = DEFAULT_PAGE;
  if (pageParam.value !== '') {
    const parsedPage = Number(pageParam.value);
    if (!Number.isInteger(parsedPage) || parsedPage < 1) {
      return { error: 'Page must be a positive integer starting from 1.' };
    }
    page = parsedPage;
  }

  let limit = DEFAULT_LIMIT;
  if (limitParam.value !== '') {
    const parsedLimit = Number(limitParam.value);
    if (!Number.isInteger(parsedLimit) || parsedLimit < 1) {
      return { error: 'Limit must be a positive integer.' };
    }
    limit = Math.min(parsedLimit, MAX_LIMIT);
  }

  return { page, limit, skip: (page - 1) * limit };
};

/**
 * Builds the validated MongoDB filter, sort option, and pagination from req.query.
 */
const buildDeveloperQueryOptions = (query, currentUserId) => {
  for (const key of Object.keys(query)) {
    if (!ALLOWED_QUERY_PARAMS.has(key)) {
      return { error: `Unsupported query parameter '${key}'.` };
    }
  }

  const filter = {
    _id: { $ne: currentUserId },
    role: 'student',
  };

  const searchParam = getStringParam(query.search, 'search');
  if (searchParam.error) return { error: searchParam.error };
  if (searchParam.value) {
    const searchRegex = new RegExp(escapeRegex(searchParam.value), 'i');
    filter.$or = [
      { name: searchRegex },
      { college: searchRegex },
      { department: searchRegex },
      { skills: searchRegex },
      { interests: searchRegex },
    ];
  }

  const skillsParam = parseRegexList(query.skills, 'skills');
  if (skillsParam.error) return { error: skillsParam.error };
  if (skillsParam.values.length > 0) {
    filter.skills = { $in: skillsParam.values };
  }

  const interestsParam = parseRegexList(query.interests, 'interests');
  if (interestsParam.error) return { error: interestsParam.error };
  if (interestsParam.values.length > 0) {
    filter.interests = { $in: interestsParam.values };
  }

  const collegeParam = getStringParam(query.college, 'college');
  if (collegeParam.error) return { error: collegeParam.error };
  if (collegeParam.value) {
    filter.college = new RegExp(escapeRegex(collegeParam.value), 'i');
  }

  const deptParam = getStringParam(query.department, 'department');
  if (deptParam.error) return { error: deptParam.error };
  if (deptParam.value) {
    filter.department = new RegExp(escapeRegex(deptParam.value), 'i');
  }

  const yearParam = getStringParam(query.graduationYear, 'graduationYear');
  if (yearParam.error) return { error: yearParam.error };
  if (yearParam.value) {
    const year = Number(yearParam.value);
    if (!Number.isInteger(year) || year < 2000 || year > 2040) {
      return { error: 'Graduation year must be a valid integer between 2000 and 2040.' };
    }
    filter.graduationYear = year;
  }

  const sortParam = getStringParam(query.sort, 'sort');
  if (sortParam.error) return { error: sortParam.error };
  const sortKey = sortParam.value || 'newest';
  if (!VALID_SORT_KEYS.includes(sortKey)) {
    return {
      error: `Invalid sort option '${sortKey}'. Allowed values: ${VALID_SORT_KEYS.join(', ')}.`,
    };
  }

  const pagination = parsePagination(query);
  if (pagination.error) return { error: pagination.error };

  return {
    filter,
    sortKey,
    pagination,
  };
};

/**
 * Attaches compatibilityScore, matchingSkills, and matchingInterests relative to req.user.
 */
const enrichWithCompatibility = (currentUser, developers) =>
  developers.map((dev) => ({
    ...dev,
    ...calculateCompatibility(currentUser, dev),
  }));

/**
 * @desc    Search, filter, score compatibility, sort, and paginate student developers
 * @route   GET /api/developers
 * @access  Private
 */
const getAllDevelopers = async (req, res) => {
  try {
    const { filter, sortKey, pagination, error } = buildDeveloperQueryOptions(
      req.query,
      req.user._id
    );

    if (error) {
      return res.status(400).json({
        success: false,
        message: error,
      });
    }

    const { page, limit, skip } = pagination;
    let totalDevelopers = 0;
    let developers = [];

    if (sortKey === 'compatibility') {
      // Compatibility depends dynamically on req.user, so we score in application code
      // before slicing the requested page to keep pagination accurate across all matches.
      const candidates = await User.find(filter)
        .select(PUBLIC_DEVELOPER_FIELDS)
        .sort({ createdAt: -1 })
        .lean();

      const scored = enrichWithCompatibility(req.user, candidates).sort((a, b) => {
        if (b.compatibilityScore !== a.compatibilityScore) {
          return b.compatibilityScore - a.compatibilityScore;
        }
        return new Date(b.createdAt) - new Date(a.createdAt);
      });

      totalDevelopers = scored.length;
      developers = scored.slice(skip, skip + limit);
    } else {
      const [count, rawPageDevelopers] = await Promise.all([
        User.countDocuments(filter),
        User.find(filter)
          .select(PUBLIC_DEVELOPER_FIELDS)
          .sort(DB_SORT_OPTIONS[sortKey])
          .skip(skip)
          .limit(limit)
          .lean(),
      ]);

      totalDevelopers = count;
      developers = enrichWithCompatibility(req.user, rawPageDevelopers);
    }

    const totalPages = Math.ceil(totalDevelopers / limit);

    return res.status(200).json({
      success: true,
      message:
        developers.length > 0
          ? 'Developers fetched successfully'
          : 'No matching developers found',
      data: developers,
      pagination: {
        currentPage: page,
        totalPages,
        totalDevelopers,
        limit,
      },
    });
  } catch (err) {
    console.error('Get All Developers Error:', err.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch developers.',
    });
  }
};

module.exports = { getAllDevelopers };
