import branchCodeMapJson from './branchCodeMap.json';

export interface EngineeringAliasEntry {
  canonicalCode: string;
  secondaryCanonicalCodes?: string[];
  sourceLabels: string[];
  note: string;
}

export interface NonEngineeringProgramEntry {
  discipline: string;
  programCategory: string;
  sourceLabels: string[];
  note: string;
}

export interface ShiftedExactCourseMapping {
  kind: 'canonical' | 'non-engineering';
  canonicalCode?: string;
  programCode?: string;
  discipline?: string;
}

export interface ShiftedCollegePrefixEntry {
  sourceQuirk: string;
  exactCourseMappings: Record<string, ShiftedExactCourseMapping>;
}

export interface BranchCodeMapData {
  version: string;
  description: string;
  canonicalCodes: string[];
  engineeringAliases: Record<string, EngineeringAliasEntry>;
  nonEngineeringPrograms: Record<string, NonEngineeringProgramEntry>;
  shiftedCollegePrefixes: Record<string, ShiftedCollegePrefixEntry>;
}

export type BranchCodeResolution =
  | {
      status: 'canonical';
      rawCode: string;
      canonicalCode: string;
    }
  | {
      status: 'alias';
      rawCode: string;
      canonicalCode: string;
      secondaryCanonicalCodes: string[];
      note: string;
    }
  | {
      status: 'non-engineering';
      rawCode: string;
      programCode: string;
      canonicalCode: null;
      discipline: string;
      programCategory: string;
      note: string;
    }
  | {
      status: 'shifted';
      rawCode: string;
      shiftedPrefix: string;
      courseName: string;
      resolutionKind: 'canonical' | 'non-engineering';
      canonicalCode: string | null;
      programCode: string | null;
      discipline?: string;
      sourceQuirk: string;
    }
  | {
      status: 'unknown';
      rawCode: string;
      courseName: string;
      canonicalCode: null;
      reason: string;
    };

export const BRANCH_CODE_MAP = branchCodeMapJson as BranchCodeMapData;
export const CANONICAL_BRANCH_CODES: ReadonlySet<string> = new Set(BRANCH_CODE_MAP.canonicalCodes);

/**
 * Resolve a raw course branchCode (plus courseName for documented shifted rows)
 * against branchCodeMap.json while preserving the original rawCode.
 */
export function resolveBranchCode(
  rawCode: string | null | undefined,
  courseName: string | null | undefined = '',
  canonicalCodesOverride: ReadonlySet<string> | Iterable<string> = CANONICAL_BRANCH_CODES
): BranchCodeResolution {
  const canonicalSet =
    canonicalCodesOverride instanceof Set
      ? canonicalCodesOverride
      : new Set(canonicalCodesOverride);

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

  const aliasEntry = BRANCH_CODE_MAP.engineeringAliases[codeKey];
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

  const nonEngEntry = BRANCH_CODE_MAP.nonEngineeringPrograms[codeKey];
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

  const shiftedEntry = BRANCH_CODE_MAP.shiftedCollegePrefixes[codeKey];
  if (shiftedEntry) {
    const exactMatch = Object.prototype.hasOwnProperty.call(
      shiftedEntry.exactCourseMappings,
      trimmedName
    )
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
      if (!exactMatch.canonicalCode || !canonicalSet.has(exactMatch.canonicalCode)) {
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

export function assertValidBranchCode(
  rawCode: string | null | undefined,
  courseName: string | null | undefined = '',
  canonicalCodesOverride: ReadonlySet<string> | Iterable<string> = CANONICAL_BRANCH_CODES
): Exclude<BranchCodeResolution, { status: 'unknown' }> {
  const res = resolveBranchCode(rawCode, courseName, canonicalCodesOverride);
  if (res.status === 'unknown') {
    throw new Error(res.reason || `Unknown branchCode: ${rawCode}`);
  }
  return res;
}

export function getCanonicalBranchCode(
  rawCode: string | null | undefined,
  courseName: string | null | undefined = ''
): string | null {
  const res = resolveBranchCode(rawCode, courseName);
  return res.canonicalCode || null;
}

export function isNonEngineeringProgramCode(rawCode: string | null | undefined): boolean {
  const key = rawCode == null ? '' : String(rawCode).trim().toUpperCase();
  return Boolean(BRANCH_CODE_MAP.nonEngineeringPrograms[key]);
}

export function isShiftedCollegeCodePrefix(rawCode: string | null | undefined): boolean {
  const key = rawCode == null ? '' : String(rawCode).trim().toUpperCase();
  return Boolean(BRANCH_CODE_MAP.shiftedCollegePrefixes[key]);
}
