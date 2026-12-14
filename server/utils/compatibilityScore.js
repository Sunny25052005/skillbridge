const SKILLS_WEIGHT = 70;
const INTERESTS_WEIGHT = 30;

/**
 * Normalizes an array of tags (skills or interests) into a Map keyed by
 * trimmed lowercase string, preserving the first clean display label and
 * removing blanks/duplicates.
 */
const normalizeTagMap = (items) => {
  const tagMap = new Map();
  if (!Array.isArray(items)) {
    return tagMap;
  }

  for (const item of items) {
    if (typeof item !== 'string') continue;
    const trimmed = item.trim();
    if (!trimmed) continue;

    const key = trimmed.toLowerCase();
    if (!tagMap.has(key)) {
      tagMap.set(key, trimmed);
    }
  }

  return tagMap;
};

/**
 * Computes Jaccard similarity = |A ∩ B| / |A ∪ B| between two tag arrays,
 * returning 0 when both sets are empty (avoids division by zero).
 */
const calculateSetSimilarity = (sourceItems, targetItems) => {
  const sourceMap = normalizeTagMap(sourceItems);
  const targetMap = normalizeTagMap(targetItems);

  const unionKeys = new Set([...sourceMap.keys(), ...targetMap.keys()]);
  if (unionKeys.size === 0) {
    return { similarity: 0, matches: [] };
  }

  const matches = [];
  for (const [key, label] of targetMap.entries()) {
    if (sourceMap.has(key)) {
      matches.push(label);
    }
  }

  return {
    similarity: matches.length / unionKeys.size,
    matches,
  };
};

/**
 * Calculates weighted developer compatibility (0–100) between the current
 * student and a candidate student using Jaccard similarity:
 *   Score = (Skills Similarity * 70) + (Interests Similarity * 30)
 */
const calculateCompatibility = (currentUser, candidateUser) => {
  if (!currentUser || !candidateUser) {
    return {
      compatibilityScore: 0,
      matchingSkills: [],
      matchingInterests: [],
    };
  }

  if (
    currentUser._id &&
    candidateUser._id &&
    String(currentUser._id) === String(candidateUser._id)
  ) {
    return {
      compatibilityScore: 0,
      matchingSkills: [],
      matchingInterests: [],
    };
  }

  const skillsResult = calculateSetSimilarity(
    currentUser.skills,
    candidateUser.skills
  );
  const interestsResult = calculateSetSimilarity(
    currentUser.interests,
    candidateUser.interests
  );

  const rawScore =
    skillsResult.similarity * SKILLS_WEIGHT +
    interestsResult.similarity * INTERESTS_WEIGHT;

  const clampedScore = Math.min(100, Math.max(0, rawScore));
  const compatibilityScore = Math.round(clampedScore * 100) / 100;

  return {
    compatibilityScore,
    matchingSkills: skillsResult.matches,
    matchingInterests: interestsResult.matches,
  };
};

module.exports = {
  calculateCompatibility,
  calculateSetSimilarity,
  normalizeTagMap,
};
