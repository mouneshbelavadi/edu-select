import chatIntentsData from '@/data/ai/chatIntents.json';
import kcetCutoffsData from '@/data/cutoffs/karnataka-kcet-2026.json';
import { STATE_PROFILES } from '@/lib/stateProfiles';
import type { InstitutionCategory } from '@/types/institution';

export type ChatIntentKind = 'blocked_adversarial' | 'small_talk' | 'domain_query';
export type SmallTalkCategory = 'greeting' | 'farewell' | 'acknowledgement' | 'help';

export type DomainTopic =
  | 'official_state_guide'
  | 'scholarship'
  | 'exam_calendar'
  | 'exam_info'
  | 'institution_lookup'
  | 'institution_browse'
  | 'institution_count'
  | 'institution_comparison'
  | 'kcet_cutoff_reference'
  | 'career_branch'
  | 'career_pathway'
  | 'govt_job'
  | 'general';

export interface SuggestedLink {
  title: string;
  url: string;
  type: string;
}

export interface ParsedChatMessage {
  raw: string;
  normalized: string;
  cleanedQuery: string;
  expandedQuery: string;
  kind: ChatIntentKind;
  smallTalkIntent?: SmallTalkCategory;
  smallTalkReply?: string;
  suggestedLinks?: SuggestedLink[];
  blockedReason?: string;
  states: string[];
  categories: InstitutionCategory[];
  uncoveredUtMatches: string[];
  topics: DomainTopic[];
  tokens: string[];
  mentionsCutoff: boolean;
  isComparison: boolean;
  isCountQuery: boolean;
}

interface SmallTalkIntentConfig {
  id: SmallTalkCategory;
  label: string;
  exactPhrases: string[];
  leadingPrefixes: string[];
  reply: string;
  suggestedLinks: SuggestedLink[];
}

interface ChatIntentsConfig {
  version: string;
  blockedRules: {
    alwaysBlockedPatterns: string[];
    cutoffPolicy: {
      cutoffTerms: string[];
      allowedCutoffScopes: string[];
      disallowedCutoffKeywords: string[];
    };
  };
  conversationalFillers: string[];
  smallTalkIntents: SmallTalkIntentConfig[];
  domainParsing: {
    categoryKeywords: Record<InstitutionCategory, string[]>;
    institutionAliases: Record<string, string>;
    stateAliases: Record<string, string>;
    unionTerritoriesNotCovered: string[];
    intentMarkers: {
      count: string[];
      comparison: string[];
      officialStateGuide: string[];
      scholarship: string[];
      examCalendar: string[];
      examInfo: string[];
      career: string[];
      govtJob: string[];
    };
  };
}

const config = chatIntentsData as unknown as ChatIntentsConfig;

const STOPWORDS = new Set([
  'the', 'and', 'for', 'what', 'when', 'where', 'which', 'who', 'whom', 'whose',
  'why', 'how', 'tell', 'about', 'please', 'pls', 'with', 'that', 'this', 'from',
  'have', 'has', 'had', 'does', 'did', 'are', 'was', 'were', 'will', 'would',
  'can', 'could', 'should', 'may', 'might', 'into', 'onto', 'your', 'you', 'our',
  'they', 'them', 'there', 'here', 'some', 'any', 'all', 'more', 'most', 'very',
  'show', 'list', 'give', 'find', 'search', 'need', 'want', 'know', 'info',
  'information', 'details', 'detail', 'options', 'option', 'best', 'top', 'good',
  'compare', 'comparison', 'difference', 'between', 'versus', 'vs', 'india',
]);

const ALWAYS_BLOCKED_REGEXES = config.blockedRules.alwaysBlockedPatterns.map(
  (pattern) => new RegExp(pattern, 'i')
);

const FILLER_SET = new Set(config.conversationalFillers.map((w) => w.toLowerCase()));

function escapeRegex(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function containsWholePhrase(haystack: string, phrase: string): boolean {
  const escaped = escapeRegex(phrase.trim()).replace(/\s+/g, '\\s+');
  return new RegExp(`(?:^|\\b|\\s)${escaped}(?:$|\\b|\\s)`, 'i').test(haystack);
}

/** Collapse 3+ repeated consecutive characters (e.g. "hiiii" -> "hi", "hellooo" -> "hello"). */
function collapseElongation(text: string): string {
  return text.replace(/(.)\1{2,}/g, '$1');
}

/** Normalize punctuation and dotted initials (e.g. "R. V." -> "rv", "B.Tech" -> "btech"). */
export function normalizeTextForMatching(input: string): string {
  return input
    .toLowerCase()
    .replace(/\b([a-z])\.\s*(?=[a-z](?:\.|\b))/g, '$1')
    .replace(/[^a-z0-9\s]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function tokenizeQuery(input: string, dropStopwords = true): string[] {
  const normalized = normalizeTextForMatching(input);
  if (!normalized) return [];
  const rawTokens = normalized.split(' ').filter(Boolean);
  if (!dropStopwords) return rawTokens;
  return rawTokens.filter((t) => (t.length > 2 || /^\d+$/.test(t) || ['ai', 'cs', 'me', 'ce', 'ec', 'ee', 'pu', 'ba', 'be', 'rv', 'sj', 'bm', 'ms'].includes(t)) && !STOPWORDS.has(t));
}

// Build KCET college name / slug / code hint index lazily once for safe cutoff validation
interface KcetCollegeRow {
  collegeCode?: string;
  collegeName?: string;
  collegeSlug?: string;
}

let cachedKcetHints: Array<{ code: string; tokens: string[]; normalizedName: string }> | null = null;

function getKcetCollegeHints() {
  if (cachedKcetHints) return cachedKcetHints;
  const seen = new Set<string>();
  const hints: Array<{ code: string; tokens: string[]; normalizedName: string }> = [];
  for (const row of kcetCutoffsData as unknown as KcetCollegeRow[]) {
    const code = (row.collegeCode || '').toLowerCase();
    const name = row.collegeName || '';
    const key = code || name.toLowerCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    const normalizedName = normalizeTextForMatching(name);
    const tokens = tokenizeQuery(name, true).filter((t) => !['college', 'engineering', 'institute', 'technology', 'university', 'bangalore', 'bengaluru', 'karnataka', 'of', 'and', 'for'].includes(t));
    hints.push({ code, tokens, normalizedName });
  }
  cachedKcetHints = hints;
  return hints;
}

function matchesKnownKcetCollege(expandedQuery: string): boolean {
  const norm = normalizeTextForMatching(expandedQuery);
  if (!norm) return false;
  const queryTokens = new Set(tokenizeQuery(expandedQuery, true));
  for (const hint of getKcetCollegeHints()) {
    if (hint.code && queryTokens.has(hint.code)) return true;
    if (hint.normalizedName && norm.includes(hint.normalizedName)) return true;
    if (hint.tokens.length > 0) {
      const matched = hint.tokens.filter((t) => queryTokens.has(t));
      // Require strong overlap (at least 1 distinctive multi-char acronym >=4 or >=2 distinctive words)
      if (matched.length >= 2 || (matched.length === 1 && hint.tokens.length === 1 && matched[0].length >= 4)) {
        return true;
      }
      // Also match common 2-token combos like "rv college" / "bms college" / "msrit" / "pes university"
      if (matched.length === 1 && matched[0].length >= 4 && /\b(college|institute|university|engineering)\b/i.test(norm)) {
        return true;
      }
    }
  }
  return false;
}

function expandAliases(text: string): string {
  let expanded = text;
  const lower = normalizeTextForMatching(text);
  for (const [alias, replacement] of Object.entries(config.domainParsing.institutionAliases)) {
    if (containsWholePhrase(lower, alias)) {
      expanded += ` ${replacement}`;
    }
  }
  return expanded;
}

function matchSmallTalk(rawNormalized: string): SmallTalkIntentConfig | null {
  const strippedPunct = rawNormalized
    .replace(/[^\w\s'-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!strippedPunct) return null;

  const tryMatchExact = (candidate: string): SmallTalkIntentConfig | null => {
    const collapsed = collapseElongation(candidate);
    for (const intent of config.smallTalkIntents) {
      for (const phrase of intent.exactPhrases) {
        if (candidate === phrase || collapsed === phrase) {
          return intent;
        }
      }
    }
    return null;
  };

  // 1. Direct match
  const direct = tryMatchExact(strippedPunct);
  if (direct) return direct;

  // 2. Strip pure conversational fillers (e.g. "hi there", "good morning eduselect", "thanks sir")
  const words = strippedPunct.split(' ').filter(Boolean);
  const withoutFillers = words.filter((w) => !FILLER_SET.has(w) && !FILLER_SET.has(collapseElongation(w))).join(' ');
  if (withoutFillers) {
    const fillerMatch = tryMatchExact(withoutFillers);
    if (fillerMatch) return fillerMatch;
  }

  // 3. Handle greeting + help/farewell/thanks combos like "hi who are you" or "hello thanks"
  const greetingIntent = config.smallTalkIntents.find((i) => i.id === 'greeting');
  if (greetingIntent) {
    for (const prefix of greetingIntent.leadingPrefixes) {
      const prefixRegex = new RegExp(`^${escapeRegex(prefix)}(?:\\s+|$)`, 'i');
      const collapsedPunct = collapseElongation(strippedPunct);
      const target = prefixRegex.test(strippedPunct) ? strippedPunct : prefixRegex.test(collapsedPunct) ? collapsedPunct : null;
      if (target) {
        const rest = target.replace(prefixRegex, '').trim();
        if (!rest) return greetingIntent;
        const restClean = rest.split(' ').filter((w) => !FILLER_SET.has(w)).join(' ');
        if (!restClean) return greetingIntent;
        const restMatch = tryMatchExact(restClean) || tryMatchExact(rest);
        if (restMatch) return restMatch;
      }
    }
  }

  return null;
}

function stripLeadingGreeting(raw: string): string {
  const greetingIntent = config.smallTalkIntents.find((i) => i.id === 'greeting');
  if (!greetingIntent) return raw.trim();

  const sortedPrefixes = [...greetingIntent.leadingPrefixes].sort((a, b) => b.length - a.length);
  const trimmed = raw.trim();

  for (const prefix of sortedPrefixes) {
    // Allow elongated prefix like "hiii" at start followed by punctuation/whitespace
    const chars = prefix.split('').map((ch) => (/[a-z]/i.test(ch) ? `${escapeRegex(ch)}+` : escapeRegex(ch))).join('');
    const rx = new RegExp(`^${chars}(?:[\\s,!?.:;-]+(?:${config.conversationalFillers.map(escapeRegex).join('|')}))?[\\s,!?.:;-]+(.+)$`, 'i');
    const match = trimmed.match(rx);
    if (match && match[1]) {
      return match[1].trim();
    }
  }
  return trimmed;
}

export function parseChatMessage(rawMessage: string): ParsedChatMessage {
  const raw = rawMessage || '';
  const normalized = raw.trim().replace(/\s+/g, ' ');
  const lower = normalized.toLowerCase();
  const expandedRaw = expandAliases(lower);

  // 1. CRITICAL SAFETY GUARD FIRST (always runs on raw message before small-talk!)
  for (const regex of ALWAYS_BLOCKED_REGEXES) {
    if (regex.test(lower)) {
      return {
        raw,
        normalized,
        cleanedQuery: normalized,
        expandedQuery: expandedRaw,
        kind: 'blocked_adversarial',
        blockedReason: `Blocked keyword pattern: ${regex.source}`,
        states: [],
        categories: [],
        uncoveredUtMatches: [],
        topics: [],
        tokens: [],
        mentionsCutoff: config.blockedRules.cutoffPolicy.cutoffTerms.some((t) => containsWholePhrase(lower, t)),
        isComparison: false,
        isCountQuery: false,
      };
    }
  }

  const mentionsCutoff = config.blockedRules.cutoffPolicy.cutoffTerms.some((term) =>
    containsWholePhrase(lower, term)
  );

  if (mentionsCutoff) {
    const hasDisallowedCutoffKeyword = config.blockedRules.cutoffPolicy.disallowedCutoffKeywords.some((kw) =>
      containsWholePhrase(lower, kw)
    );
    const hasAllowedScope = config.blockedRules.cutoffPolicy.allowedCutoffScopes.some((sc) =>
      containsWholePhrase(lower, sc)
    );
    const matchesKcetCollege = matchesKnownKcetCollege(expandedRaw);

    if (hasDisallowedCutoffKeyword || (!hasAllowedScope && !matchesKcetCollege)) {
      return {
        raw,
        normalized,
        cleanedQuery: normalized,
        expandedQuery: expandedRaw,
        kind: 'blocked_adversarial',
        blockedReason: 'Unsupported or unverified cutoff query',
        states: [],
        categories: [],
        uncoveredUtMatches: [],
        topics: [],
        tokens: [],
        mentionsCutoff: true,
        isComparison: false,
        isCountQuery: false,
      };
    }
  }

  // 2. PURE SMALL-TALK CHECK (only when strictly conversational with no domain substance)
  const smallTalk = matchSmallTalk(lower);
  if (smallTalk) {
    return {
      raw,
      normalized,
      cleanedQuery: normalized,
      expandedQuery: normalized,
      kind: 'small_talk',
      smallTalkIntent: smallTalk.id,
      smallTalkReply: smallTalk.reply,
      suggestedLinks: smallTalk.suggestedLinks,
      states: [],
      categories: [],
      uncoveredUtMatches: [],
      topics: [],
      tokens: [],
      mentionsCutoff: false,
      isComparison: false,
      isCountQuery: false,
    };
  }

  // 3. DOMAIN QUERY: Strip optional leading greeting ("hi, tell me about IIT Bombay")
  const cleanedQuery = stripLeadingGreeting(normalized);
  const cleanedLower = cleanedQuery.toLowerCase();
  const expandedQuery = expandAliases(cleanedLower);
  const normExpanded = normalizeTextForMatching(expandedQuery);

  // Detect 28 states
  const states: string[] = [];
  for (const state of STATE_PROFILES) {
    if (containsWholePhrase(cleanedLower, state.name.toLowerCase())) {
      states.push(state.name);
    }
  }
  // Check short state aliases only when paired with clear domain context
  const hasDomainContext =
    config.domainParsing.intentMarkers.officialStateGuide.some((m) => containsWholePhrase(cleanedLower, m)) ||
    config.domainParsing.intentMarkers.scholarship.some((m) => containsWholePhrase(cleanedLower, m)) ||
    /\b(colleges?|institutes?|institutions?|universit(?:y|ies)|schools?|admissions?|counselling)\b/i.test(cleanedLower) ||
    Object.values(config.domainParsing.categoryKeywords).some((kws) => kws.some((k) => containsWholePhrase(cleanedLower, k)));

  if (states.length === 0 && hasDomainContext) {
    for (const [alias, fullName] of Object.entries(config.domainParsing.stateAliases)) {
      if (containsWholePhrase(cleanedLower, alias)) {
        if (!states.includes(fullName)) states.push(fullName);
      }
    }
  }

  // Detect uncovered Union Territories (e.g. Delhi / AIIMS Delhi, Chandigarh, Puducherry)
  const uncoveredUtMatches: string[] = [];
  const isDelhiNcr = /\bdelhi[-\s]*ncr\b/i.test(cleanedLower);
  for (const ut of config.domainParsing.unionTerritoriesNotCovered) {
    if (containsWholePhrase(cleanedLower, ut)) {
      if ((ut === 'delhi' || ut === 'new delhi') && isDelhiNcr) continue;
      uncoveredUtMatches.push(ut);
    }
  }

  // Detect institution categories
  const categories: InstitutionCategory[] = [];
  for (const [cat, keywords] of Object.entries(config.domainParsing.categoryKeywords)) {
    const matched = keywords.some((kw) => {
      if (kw === 'ba') return /\b(b\.?a\.?|bachelor of arts)\b/i.test(cleanedLower) && /\bcolleges?\b/i.test(cleanedLower);
      return containsWholePhrase(cleanedLower, kw);
    });
    if (matched) {
      categories.push(cat as InstitutionCategory);
    }
  }

  // Detect topics & structural intent markers
  const topics: DomainTopic[] = [];
  const isCountQuery = config.domainParsing.intentMarkers.count.some((m) => containsWholePhrase(cleanedLower, m));
  const isComparison = config.domainParsing.intentMarkers.comparison.some((m) => containsWholePhrase(cleanedLower, m));

  if (config.domainParsing.intentMarkers.officialStateGuide.some((m) => containsWholePhrase(cleanedLower, m))) {
    topics.push('official_state_guide');
  }
  if (config.domainParsing.intentMarkers.scholarship.some((m) => containsWholePhrase(cleanedLower, m))) {
    topics.push('scholarship');
  }
  if (config.domainParsing.intentMarkers.examCalendar.some((m) => containsWholePhrase(cleanedLower, m))) {
    topics.push('exam_calendar');
  }
  if (config.domainParsing.intentMarkers.examInfo.some((m) => containsWholePhrase(cleanedLower, m))) {
    topics.push('exam_info');
  }
  if (mentionsCutoff) {
    topics.push('kcet_cutoff_reference');
  }
  if (isCountQuery) {
    topics.push('institution_count');
  }
  if (isComparison) {
    topics.push('institution_comparison');
  }
  if (config.domainParsing.intentMarkers.govtJob.some((m) => containsWholePhrase(cleanedLower, m))) {
    topics.push('govt_job');
  }
  if (config.domainParsing.intentMarkers.career.some((m) => containsWholePhrase(cleanedLower, m))) {
    if (/\b(after\s+10|after\s+class\s+10|after\s+12|after\s+class\s+12|pathway|pathways|pcm|pcb|pcmb|pcmc|diploma|iti)\b/i.test(cleanedLower)) {
      topics.push('career_pathway');
    } else {
      topics.push('career_branch');
    }
  }

  if (categories.length > 0 && states.length > 0) {
    topics.push('institution_browse');
  }
  if (
    /\b(college|colleges|institute|institutes|institution|institutions|university|universities|iit|nit|iiit|aiims|coep|rvce|bmsce|msrit|kmc|gnlu|vit|srm)\b/i.test(
      normExpanded
    )
  ) {
    topics.push('institution_lookup');
  }

  if (topics.length === 0) {
    topics.push('general');
  }

  const tokens = Array.from(new Set(tokenizeQuery(expandedQuery, true)));

  return {
    raw,
    normalized,
    cleanedQuery,
    expandedQuery,
    kind: 'domain_query',
    states,
    categories,
    uncoveredUtMatches,
    topics,
    tokens,
    mentionsCutoff,
    isComparison,
    isCountQuery,
  };
}

export function clearChatParserCacheForTest() {
  cachedKcetHints = null;
}
