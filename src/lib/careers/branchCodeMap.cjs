const branchCodeMapData = require('./branchCodeMap.json');

const CANONICAL_BRANCH_CODES = new Set(branchCodeMapData.canonicalCodes || []);

/**
 * Resolve a raw course branchCode (and optional courseName for documented shifted rows)
 * against the authoritative branchCodeMap.json single source of truth.
 * Never mutates the original rawCode.
 */
function resolveBranchCode(rawCode, courseName = '', canonicalCodesOverride = CANONICAL_BRANCH_CODES) {
  const canonicalSet = canonicalCodesOverride instanceof Set
    ? canonicalCodesOverride
    : new Set(canonicalCodesOverride || CANONICAL_BRANCH_CODES);

  const raw = rawCode == null ? '' : String(rawCode).trim();
  const trimmedName = courseName == null ? '' : String(courseName).trim();

  if (!raw) {
    return {
      status: 'unknown',
      rawCode: rawCode == null ? '' : String(rawCode),
      courseName: trimmedName,
      canonicalCode: null,
      reason: 'Empty branchCode',
    };
  }

  const codeKey = raw.toUpperCase();

  if (canonicalSet.has(codeKey)) {
    return {
      status: 'canonical',
      rawCode: raw,
      canonicalCode: codeKey,
    };
  }

  const aliasEntry = branchCodeMapData.engineeringAliases?.[codeKey];
  if (aliasEntry) {
    if (!canonicalSet.has(aliasEntry.canonicalCode)) {
      return {
        status: 'unknown',
        rawCode: raw,
        courseName: trimmedName,
        canonicalCode: null,
        reason: `Alias ${codeKey} points to missing canonical code ${aliasEntry.canonicalCode}`,
      };
    }
    return {
      status: 'alias',
      rawCode: raw,
      canonicalCode: aliasEntry.canonicalCode,
      secondaryCanonicalCodes: aliasEntry.secondaryCanonicalCodes || [],
      note: aliasEntry.note,
    };
  }

  const nonEngEntry = branchCodeMapData.nonEngineeringPrograms?.[codeKey];
  if (nonEngEntry) {
    return {
      status: 'non-engineering',
      rawCode: raw,
      programCode: codeKey,
      canonicalCode: null,
      discipline: nonEngEntry.discipline,
      programCategory: nonEngEntry.programCategory,
      note: nonEngEntry.note,
    };
  }

  const shiftedEntry = branchCodeMapData.shiftedCollegePrefixes?.[codeKey];
  if (shiftedEntry) {
    const exactMatch = Object.hasOwn(shiftedEntry.exactCourseMappings || {}, trimmedName)
      ? shiftedEntry.exactCourseMappings[trimmedName]
      : null;

    if (!exactMatch) {
      return {
        status: 'unknown',
        rawCode: raw,
        courseName: trimmedName,
        canonicalCode: null,
        reason: `Shifted KEA prefix ${codeKey} has unmapped or novel course name "${trimmedName}"`,
      };
    }

    if (exactMatch.kind === 'canonical') {
      if (!canonicalSet.has(exactMatch.canonicalCode)) {
        return {
          status: 'unknown',
          rawCode: raw,
          courseName: trimmedName,
          canonicalCode: null,
          reason: `Shifted rule (${codeKey} + "${trimmedName}") points to missing canonical code ${exactMatch.canonicalCode}`,
        };
      }
      return {
        status: 'shifted',
        rawCode: raw,
        shiftedPrefix: codeKey,
        courseName: trimmedName,
        resolutionKind: 'canonical',
        canonicalCode: exactMatch.canonicalCode,
        programCode: null,
        sourceQuirk: shiftedEntry.sourceQuirk,
      };
    }

    if (exactMatch.kind === 'non-engineering') {
      return {
        status: 'shifted',
        rawCode: raw,
        shiftedPrefix: codeKey,
        courseName: trimmedName,
        resolutionKind: 'non-engineering',
        canonicalCode: null,
        programCode: exactMatch.programCode || 'AR',
        discipline: exactMatch.discipline || 'Architecture',
        sourceQuirk: shiftedEntry.sourceQuirk,
      };
    }
  }

  return {
    status: 'unknown',
    rawCode: raw,
    courseName: trimmedName,
    canonicalCode: null,
    reason: `Unknown unmapped branchCode: ${raw}`,
  };
}

function assertValidBranchCode(rawCode, courseName = '', canonicalCodesOverride = CANONICAL_BRANCH_CODES) {
  const res = resolveBranchCode(rawCode, courseName, canonicalCodesOverride);
  if (res.status === 'unknown') {
    throw new Error(res.reason || `Unknown branchCode: ${rawCode}`);
  }
  return res;
}

function getCanonicalBranchCode(rawCode, courseName = '') {
  const res = resolveBranchCode(rawCode, courseName);
  return res.canonicalCode || null;
}

module.exports = {
  BRANCH_CODE_MAP: branchCodeMapData,
  CANONICAL_BRANCH_CODES,
  resolveBranchCode,
  assertValidBranchCode,
  getCanonicalBranchCode,
};
