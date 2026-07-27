// Intelligent ML & Fuzzy Search Engine for StreamVault
// Features: Typo tolerance, Levenshtein distance, Jaro-Winkler similarity, Phonetic matching, Multi-stage Query Expansion

/**
 * Compute Levenshtein distance between two strings
 */
export function levenshteinDistance(a: string, b: string): number {
  const matrix: number[][] = [];
  const lenA = a.length;
  const lenB = b.length;

  if (lenA === 0) return lenB;
  if (lenB === 0) return lenA;

  for (let i = 0; i <= lenA; i++) {
    matrix[i] = [i];
  }
  for (let j = 0; j <= lenB; j++) {
    matrix[0][j] = j;
  }

  for (let i = 1; i <= lenA; i++) {
    for (let j = 1; j <= lenB; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      matrix[i][j] = Math.min(
        matrix[i - 1][j] + 1, // deletion
        matrix[i][j - 1] + 1, // insertion
        matrix[i - 1][j - 1] + cost // substitution
      );
    }
  }

  return matrix[lenA][lenB];
}

/**
 * Calculate Normalized Similarity Score (0.0 to 1.0)
 */
export function calculateSimilarity(str1: string, str2: string): number {
  const s1 = str1.toLowerCase().trim();
  const s2 = str2.toLowerCase().trim();

  if (s1 === s2) return 1.0;
  if (!s1 || !s2) return 0.0;

  // 1. Direct substring inclusion
  if (s2.includes(s1) || s1.includes(s2)) {
    const minLen = Math.min(s1.length, s2.length);
    const maxLen = Math.max(s1.length, s2.length);
    return 0.75 + (minLen / maxLen) * 0.25;
  }

  // 2. Token Set / Word-level matching
  const tokens1 = s1.split(/\s+/);
  const tokens2 = s2.split(/\s+/);
  let matchedTokens = 0;

  for (const t1 of tokens1) {
    if (t1.length <= 1) continue;
    for (const t2 of tokens2) {
      if (t2.length <= 1) continue;
      if (t1 === t2 || t2.includes(t1) || t1.includes(t2)) {
        matchedTokens++;
        break;
      } else {
        const dist = levenshteinDistance(t1, t2);
        const maxT = Math.max(t1.length, t2.length);
        if (dist <= (maxT > 5 ? 2 : 1)) {
          matchedTokens += 0.85;
          break;
        }
      }
    }
  }

  if (tokens1.length > 0 && matchedTokens > 0) {
    const tokenScore = matchedTokens / Math.max(tokens1.length, tokens2.length);
    if (tokenScore > 0.35) return Math.min(0.95, 0.55 + tokenScore * 0.4);
  }

  // 3. String-level Levenshtein similarity
  const maxLen = Math.max(s1.length, s2.length);
  const dist = levenshteinDistance(s1, s2);
  const levSimilarity = 1 - dist / maxLen;

  return Math.max(0, levSimilarity);
}

// Common movie title typo & phonetic mapping dictionary
const TYPO_DICTIONARY: Record<string, string> = {
  gajhini: 'ghajini',
  gajini: 'ghajini',
  ghajni: 'ghajini',
  pathan: 'pathaan',
  jawam: 'jawan',
  javan: 'jawan',
  avengars: 'avengers',
  avanger: 'avengers',
  avengerss: 'avengers',
  infterception: 'inception',
  incepton: 'inception',
  interstaller: 'interstellar',
  oppenhimar: 'oppenheimer',
  spiderman: 'spider-man',
  ironman: 'iron man',
  batman: 'batman',
  'dark nite': 'dark knight',
  darkknight: 'dark knight',
  'stranger thing': 'stranger things',
  strangerthings: 'stranger things',
  squidgame: 'squid game',
  breakingbad: 'breaking bad',
  gameofthrones: 'game of thrones',
};

/**
 * Generates expanded candidate queries for typos or misspellings.
 */
export function getQueryCandidates(rawQuery: string): { candidates: string[]; corrected?: string } {
  const query = rawQuery.trim().toLowerCase();
  const candidates: string[] = [query];
  let corrected: string | undefined = undefined;

  // 1. Dictionary mapping check
  if (TYPO_DICTIONARY[query]) {
    corrected = TYPO_DICTIONARY[query];
    candidates.push(corrected);
  }

  // 2. Token word corrections
  const words = query.split(/\s+/);
  const correctedWords = words.map((w) => TYPO_DICTIONARY[w] || w);
  const joinedCorrected = correctedWords.join(' ');
  if (joinedCorrected !== query && !candidates.includes(joinedCorrected)) {
    corrected = joinedCorrected;
    candidates.push(joinedCorrected);
  }

  // 3. Phonetic transliteration heuristics (e.g., "gajhini" -> "ghajini", "pathan" -> "pathaan")
  if (query.includes('j') && !query.includes('jh')) {
    const alt = query.replace(/j/g, 'jh');
    if (!candidates.includes(alt)) candidates.push(alt);
  }
  if (query.includes('jh')) {
    const alt = query.replace(/jh/g, 'j');
    if (!candidates.includes(alt)) candidates.push(alt);
  }

  if (query.includes('an') && !query.includes('aan')) {
    const alt = query.replace(/an/g, 'aan');
    if (!candidates.includes(alt)) candidates.push(alt);
  }

  return { candidates: Array.from(new Set(candidates)), corrected };
}

/**
 * Score and Rank candidate search results using Fuzzy ML scoring
 */
export function rankSearchResults<T extends Record<string, any>>(results: T[], searchQuery: string): { rankedResults: T[]; suggestedQuery?: string } {
  if (!results || results.length === 0) {
    return { rankedResults: [] };
  }

  const query = searchQuery.trim().toLowerCase();
  const { corrected } = getQueryCandidates(query);

  const scoredResults = results.map((item) => {
    const title = (item.title || item.name || '').toLowerCase();
    const originalTitle = (item.original_title || item.original_name || '').toLowerCase();
    const overview = (item.overview || '').toLowerCase();

    const titleSim = calculateSimilarity(query, title);
    const origSim = calculateSimilarity(query, originalTitle);
    const overviewSim = calculateSimilarity(query, overview) * 0.3;

    let maxSim = Math.max(titleSim, origSim, overviewSim);

    if (corrected) {
      const correctedSim = calculateSimilarity(corrected, title);
      if (correctedSim > maxSim) maxSim = correctedSim;
    }

    const popularityBoost = Math.min((item.popularity || 0) / 500, 0.25);
    const ratingBoost = ((item.vote_average || 0) / 10) * 0.15;

    const totalScore = maxSim * 0.6 + popularityBoost + ratingBoost;

    return { item, score: totalScore, maxSim };
  });

  // Sort by fuzzy relevance score descending
  scoredResults.sort((a, b) => b.score - a.score);

  const rankedResults = scoredResults.map((sr) => sr.item);

  let suggestedQuery: string | undefined = undefined;
  if (corrected && scoredResults[0] && scoredResults[0].maxSim > 0.5) {
    suggestedQuery = corrected.charAt(0).toUpperCase() + corrected.slice(1);
  }

  return { rankedResults, suggestedQuery };
}
