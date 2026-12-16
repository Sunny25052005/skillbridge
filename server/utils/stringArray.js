/**
 * Validates, trims, and case-insensitively deduplicates an array of strings
 * (shared across student skills/interests and project techStack/requiredSkills).
 */
const normalizeStringArray = (rawValue, fieldName, singularLabel) => {
  if (!Array.isArray(rawValue)) {
    return { error: `${fieldName} must be an array of strings.` };
  }

  if (rawValue.length > 30) {
    return { error: `You can list at most 30 ${fieldName}.` };
  }

  const itemLabel = singularLabel || fieldName.slice(0, -1);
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
      return { error: `Each ${itemLabel} cannot exceed 50 characters.` };
    }
    const normalizedKey = trimmed.toLowerCase();
    if (seen.has(normalizedKey)) {
      return {
        error: `Duplicate entry '${trimmed}' is not allowed in ${fieldName}.`,
      };
    }
    seen.add(normalizedKey);
    cleaned.push(trimmed);
  }

  return { value: cleaned };
};

module.exports = { normalizeStringArray };
