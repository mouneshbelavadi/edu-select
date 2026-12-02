import 'server-only';

import { getInstitutionsByScope } from '@/lib/institutions/repository';
import pathwaysData from '@/data/careers/pathways.json';
import examsData from '@/data/careers/exams.json';
import branchesData from '@/data/careers/engineeringBranches.json';

import { SearchItem, SearchMatch, SearchResponse, SearchDomain } from './types';
import { normalizeText, tokenize, sanitizeQuery } from './normalizer';
import { extractIntent } from './intentParser';
import { damerauLevenshtein, isTypoMatch } from './fuzzy';
import synonymsData from './synonyms.json';

const INSTITUTION_SYNONYMS: Record<string, string> = synonymsData.institutions;
const CITY_SYNONYMS: Record<string, string> = synonymsData.cities;

const FIELD_CODE = {
  code: 0,
  title: 1,
  location: 2,
  category: 3,
  tags: 4,
} as const;

const STOP_WORDS = new Set([
  'of',
  'and',
  'the',
  'for',
  'in',
  'at',
  'to',
  'college',
  'colleges',
  'institute',
  'institutes',
  'institution',
  'university',
  'engineering',
  'technology',
  'science',
  'sciences',
  'school',
  'academy',
  'research',
  'india',
]);

interface VocabEntry {
  token: string;
  mask: number;
}

function charBitMask(str: string): number {
  let mask = 0;
  for (let i = 0; i < str.length; i++) {
    const code = str.charCodeAt(i);
    if (code >= 97 && code <= 122) {
      mask |= 1 << (code - 97);
    } else if (code >= 48 && code <= 57) {
      mask |= 1 << (26 + ((code - 48) % 6));
    }
  }
  return mask;
}

function popcount32(n: number): number {
  n = n - ((n >>> 1) & 0x55555555);
  n = (n & 0x33333333) + ((n >>> 2) & 0x33333333);
  return (((n + (n >>> 4)) & 0x0f0f0f0f) * 0x01010101) >>> 24;
}

function projectSearchItem(item: SearchItem): SearchItem {
  if (!item.tags || item.tags.length <= 8) return item;
  return {
    ...item,
    tags: item.tags.slice(0, 8),
  };
}

class UniversalSearchEngine {
  private items: SearchItem[] = [];
  private normTitles: string[] = [];
  private normCodes: string[] = [];
  private normLocations: string[] = [];
  private invertedIndex: Map<string, number[]> = new Map();
  private vocab: VocabEntry[] = [];
  private isIndexed = false;

  private ensureIndexed() {
    if (this.isIndexed) return;
    const start = Date.now();

    const rawItems: SearchItem[] = [];

    // 1. Index Engineering Colleges (28 States)
    getInstitutionsByScope('engineering').forEach((col) => {
      const colMgmtRaw = (col.type || '').toLowerCase();
      const colMgmt = colMgmtRaw.includes('gov')
        ? 'Government'
        : colMgmtRaw.includes('aid')
        ? 'Aided'
        : colMgmtRaw.includes('priv') || colMgmtRaw.includes('unaided')
        ? 'Private'
        : undefined;
      rawItems.push({
        id: col.id,
        domain: 'colleges',
        title: col.name,
        code: col.entranceExams?.[0]?.code || col.id,
        subtitle: `${col.city}, ${col.state}`,
        location: `${col.city} ${col.state}`,
        category: col.typeDetail || col.type,
        management: colMgmt,
        fee: col.fees,
        rank: col.nirfRank2025 || null,
        tags: [
          col.city,
          col.state,
          'engineering',
          ...(col.courses || []).map((c: any) => c.name || c.branchCode),
          ...(col.entranceExams || []).map((e: any) => `${e.exam} ${e.code}`),
        ].filter(Boolean),
        metadata: { slug: col.slug, established: col.established, category: 'engineering', state: col.state },
      });
    });

    // 2. Index Pre-University Colleges (State-wise)
    getInstitutionsByScope('puc').forEach((puc) => {
      const rawMgmt = (puc.management || puc.managementType || '').trim();
      const mgmt = rawMgmt.toLowerCase();
      rawItems.push({
        id: puc.id,
        domain: 'puc',
        title: puc.name,
        code: puc.code,
        subtitle: `${puc.district || puc.city}, ${puc.state}${rawMgmt ? ` • ${rawMgmt}` : ''}`,
        location: `${puc.district || puc.city} ${puc.state} ${puc.address || ''}`,
        category: (puc.streams || []).join(' '),
        management: mgmt.includes('government')
          ? 'Government'
          : mgmt.includes('aided')
          ? 'Aided'
          : mgmt.includes('private') || mgmt.includes('unaided')
          ? 'Private'
          : undefined,
        tags: [puc.district || puc.city, puc.state, puc.code || '', 'puc', ...(puc.streams || [])].filter(Boolean),
        metadata: { district: puc.district, streams: puc.streams, category: 'puc', state: puc.state },
      });
    });

    // 3. Index Health Sciences & Allied Institutes (Medical, Architecture, Agriculture-Veterinary)
    getInstitutionsByScope(['medical', 'architecture', 'agriculture-veterinary']).forEach((med) => {
      const rawMgmt = (med.managementType || '').trim();
      const mgmt = rawMgmt.toLowerCase();
      rawItems.push({
        id: med.id,
        domain: 'medical',
        title: med.name,
        code: med.code,
        subtitle: `${med.discipline || med.category} • ${med.city}, ${med.state}${rawMgmt ? ` • ${rawMgmt}` : ''}`,
        location: `${med.city} ${med.state} ${med.address || ''}`,
        category: med.discipline || med.category,
        management: mgmt.includes('government')
          ? 'Government'
          : mgmt.includes('aided')
          ? 'Aided'
          : mgmt.includes('private') || mgmt.includes('unaided')
          ? 'Private'
          : undefined,
        seats: med.totalApprovedSeats,
        tags: [
          med.discipline || '',
          med.category,
          med.state,
          med.course || '',
          med.city,
          med.entranceExam || '',
          ...(med.coursesOffered || []),
        ].filter(Boolean),
        metadata: {
          govQuotaSeats: med.govQuotaSeats,
          totalApprovedSeats: med.totalApprovedSeats,
          discipline: med.discipline,
          category: med.category,
          state: med.state,
        },
      });
    });

    // 4. Index Additional State-Wise Categories (BBA, MBA, Arts/Science/Commerce, Polytechnic, Law)
    getInstitutionsByScope(['bba', 'mba', 'arts-science-commerce', 'polytechnic', 'law']).forEach((inst) => {
      const mgmt = (inst.managementType || inst.type || '').toLowerCase();
      rawItems.push({
        id: inst.id,
        domain: 'colleges',
        title: inst.name,
        code: inst.code || inst.id,
        subtitle: `${inst.category.toUpperCase()} • ${inst.city}, ${inst.state}`,
        location: `${inst.city} ${inst.state}`,
        category: inst.category,
        management: mgmt.includes('government')
          ? 'Government'
          : mgmt.includes('aided')
          ? 'Aided'
          : mgmt.includes('private') || mgmt.includes('unaided')
          ? 'Private'
          : undefined,
        fee: inst.fees,
        rank: inst.nirfRank2025 || null,
        tags: [inst.category, inst.city, inst.state, ...(inst.coursesOffered || [])].filter(Boolean),
        metadata: { slug: inst.slug, category: inst.category, state: inst.state },
      });
    });

    // 5. Index Career Explorer (Pathways, Exams, Branches)
    (pathwaysData.items as any[]).forEach((p) => {
      rawItems.push({
        id: p.id,
        domain: 'careers',
        title: p.name,
        subtitle: `${p.level} Pathway • ${p.category}`,
        category: p.category,
        tags: [...(p.streams || []), ...(p.sectors || []), ...(p.keySubjects || [])],
        metadata: { level: p.level, duration: p.duration },
      });
    });

    (examsData.items as any[]).forEach((e) => {
      rawItems.push({
        id: e.id,
        domain: 'careers',
        title: e.name,
        subtitle: `${e.type} Exam conducted by ${e.conductingBody}`,
        tags: [e.type, e.conductingBody, ...(e.forLevels || [])],
        metadata: { officialSite: e.officialSite },
      });
    });

    (branchesData.items as any[]).forEach((b) => {
      const rolesArray =
        b.roles && typeof b.roles === 'object'
          ? [...(b.roles.entry || []), ...(b.roles.mid || []), ...(b.roles.senior || [])]
          : Array.isArray(b.roles)
            ? b.roles
            : [];
      const recruitersArray =
        b.topRecruiters && typeof b.topRecruiters === 'object'
          ? [...(b.topRecruiters.private || []), ...(b.topRecruiters.public || [])]
          : Array.isArray(b.topRecruiters)
            ? b.topRecruiters
            : [];

      rawItems.push({
        id: b.id,
        domain: 'careers',
        title: b.name,
        code: b.code,
        subtitle: `Engineering Branch • GATE: ${b.gatePaper || 'N/A'}`,
        category: 'Engineering Specialization',
        tags: [b.code, ...(b.aliases || []), ...rolesArray, ...recruitersArray],
        metadata: { outlook: b.outlook },
      });
    });

    // 6. Build Inverted Index & Precompute Normalized Text Arrays
    this.items = new Array(rawItems.length);
    this.normTitles = new Array(rawItems.length);
    this.normCodes = new Array(rawItems.length);
    this.normLocations = new Array(rawItems.length);

    for (let itemIdx = 0; itemIdx < rawItems.length; itemIdx++) {
      const item = rawItems[itemIdx];
      this.items[itemIdx] = projectSearchItem(item);

      const normTitle = normalizeText(item.title);
      const normCode = normalizeText(item.code || '');
      const normLocation = item.location ? normalizeText(item.location) : '';
      this.normTitles[itemIdx] = normTitle;
      this.normCodes[itemIdx] = normCode;
      this.normLocations[itemIdx] = normLocation;

      // Track highest-priority field code per token for this item to prevent duplicate postings
      const seenFieldForItem = new Map<string, number>();

      const recordFieldTokens = (tokens: string[], fieldCode: number) => {
        for (let t = 0; t < tokens.length; t++) {
          const tok = tokens[t];
          if (tok.length < 2) continue;
          const prev = seenFieldForItem.get(tok);
          if (prev === undefined || fieldCode < prev) {
            seenFieldForItem.set(tok, fieldCode);
          }
        }
      };

      if (normCode) recordFieldTokens(normCode.split(' '), FIELD_CODE.code);
      if (normTitle) recordFieldTokens(normTitle.split(' '), FIELD_CODE.title);
      if (normLocation) recordFieldTokens(normLocation.split(' '), FIELD_CODE.location);
      if (item.category) recordFieldTokens(tokenize(item.category), FIELD_CODE.category);
      if (item.tags) {
        for (let i = 0; i < item.tags.length; i++) {
          const tag = item.tags[i];
          if (tag) recordFieldTokens(tokenize(tag), FIELD_CODE.tags);
        }
      }

      seenFieldForItem.forEach((fieldCode, tok) => {
        const packed = itemIdx * 8 + fieldCode;
        let list = this.invertedIndex.get(tok);
        if (!list) {
          list = [packed];
          this.invertedIndex.set(tok, list);
        } else {
          list.push(packed);
        }
      });
    }

    const vocabList: VocabEntry[] = [];
    this.invertedIndex.forEach((_, token) => {
      vocabList.push({ token, mask: charBitMask(token) });
    });
    this.vocab = vocabList;

    this.isIndexed = true;
    console.log(`⚡ Inverted Index built lazily for ${this.items.length} items in ${Date.now() - start}ms`);
  }

  public search(
    rawQuery: string,
    options: {
      domain?: SearchDomain;
      limit?: number;
      page?: number;
      management?: string;
      city?: string;
    } = {}
  ): SearchResponse {
    const startTime = Date.now();
    this.ensureIndexed();

    const query = sanitizeQuery(rawQuery || '');
    const intent = extractIntent(query);
    const domainFilter = options.domain || intent.targetDomain || 'all';
    const page = Math.max(1, options.page || 1);
    const limit = Math.min(100, Math.max(1, options.limit || 20));

    if (!query.trim()) {
      return {
        query,
        intent,
        results: [],
        totalMatches: 0,
        page,
        limit,
        totalPages: 0,
        tookMs: Date.now() - startTime,
      };
    }

    const normQuery = normalizeText(query);
    const queryTokens = normQuery ? normQuery.split(' ').filter(Boolean) : [];

    const candidateScores = new Map<
      number,
      { score: number; matchType: SearchMatch['matchedOn']; details: string }
    >();

    const addCandidateScore = (
      itemIdx: number,
      weight: number,
      matchType: SearchMatch['matchedOn'],
      details: string
    ) => {
      const existing = candidateScores.get(itemIdx);
      if (!existing) {
        candidateScores.set(itemIdx, { score: weight, matchType, details });
      } else {
        existing.score += weight;
      }
    };

    // 1. Direct query tokens + city synonyms + targeted institution synonym resolution
    const tokensWithHits = new Set<string>();
    const synonymPhrases: string[] = [];
    const lookupTokens: Array<{ token: string; source: 'direct' | 'city' | 'inst' }> = [];

    for (const tok of queryTokens) {
      lookupTokens.push({ token: tok, source: 'direct' });
      if (CITY_SYNONYMS[tok]) {
        lookupTokens.push({ token: CITY_SYNONYMS[tok], source: 'city' });
      }
      if (INSTITUTION_SYNONYMS[tok]) {
        const phraseNorm = normalizeText(INSTITUTION_SYNONYMS[tok]);
        if (phraseNorm) synonymPhrases.push(phraseNorm);
        const synTokens = phraseNorm.split(' ').filter(Boolean);
        const anchorTokens = synTokens.filter((t) => t.length >= 2 && !STOP_WORDS.has(t));
        const chosen = anchorTokens.length > 0 ? anchorTokens : synTokens;
        for (const anchor of chosen) {
          lookupTokens.push({ token: anchor, source: 'inst' });
        }
      }
    }

    for (const { token, source } of lookupTokens) {
      const postings = this.invertedIndex.get(token);
      if (!postings) continue;
      if (source === 'direct') tokensWithHits.add(token);

      for (let i = 0; i < postings.length; i++) {
        const packed = postings[i];
        const itemIdx = Math.floor(packed / 8);
        const item = this.items[itemIdx];
        if (domainFilter !== 'all' && item.domain !== domainFilter) continue;

        const fieldCode = packed % 8;
        let weight = 10;
        let matchType: SearchMatch['matchedOn'] = source === 'direct' ? 'token_match' : 'synonym';
        let fieldLabel = 'tags';

        if (fieldCode === FIELD_CODE.code) {
          weight = 100;
          matchType = source === 'direct' ? 'exact_code' : 'synonym';
          fieldLabel = 'code';
        } else if (fieldCode === FIELD_CODE.title) {
          weight = source === 'inst' ? 60 : 40;
          matchType = source === 'direct' ? 'exact_title' : 'synonym';
          fieldLabel = 'title';
        } else if (fieldCode === FIELD_CODE.location) {
          weight = 20;
          fieldLabel = 'location';
        } else if (fieldCode === FIELD_CODE.category) {
          fieldLabel = 'category';
        }

        addCandidateScore(itemIdx, weight, matchType, `Matched on token "${token}" in ${fieldLabel}`);
      }
    }

    // Fast phrase boost for institution synonyms (runs only when an acronym like "rvce" or "iisc" was typed)
    if (synonymPhrases.length > 0) {
      for (let i = 0; i < this.normTitles.length; i++) {
        if (domainFilter !== 'all' && this.items[i].domain !== domainFilter) continue;
        const t = this.normTitles[i];
        for (const phrase of synonymPhrases) {
          if (t.includes(phrase)) {
            candidateScores.set(i, {
              score: (candidateScores.get(i)?.score || 0) + 120,
              matchType: 'synonym',
              details: `Synonym phrase match ("${phrase}")`,
            });
          }
        }
      }
    }

    // 2. Boost exact code / title phrase matches among existing candidates
    if (candidateScores.size > 0) {
      candidateScores.forEach((info, idx) => {
        const normCode = this.normCodes[idx];
        const normTitle = this.normTitles[idx];
        if (normCode && (normCode === normQuery || normCode.startsWith(normQuery))) {
          info.score = Math.max(info.score + 40, 120);
          info.matchType = 'exact_code';
          info.details = `Exact code match (${this.items[idx].code})`;
        } else if (normTitle.includes(normQuery)) {
          info.score += 50;
          info.matchType = 'exact_title';
          info.details = `Title contains "${normQuery}"`;
        }
      });
    }

    // 3. Fast Vocabulary Prefix & Typo Fallback (O(|vocab|) with bitmask pruning — never O(N*T) Levenshtein)
    const missingTokens = queryTokens.filter(
      (tok) =>
        tok.length >= 3 &&
        !tokensWithHits.has(tok) &&
        !CITY_SYNONYMS[tok] &&
        !INSTITUTION_SYNONYMS[tok]
    );

    if (missingTokens.length > 0 && (candidateScores.size === 0 || queryTokens.length <= 2)) {
      for (const qTok of missingTokens) {
        const qLen = qTok.length;
        const maxAllowed = qLen <= 4 ? 1 : 2;
        const qMask = charBitMask(qTok);

        for (let v = 0; v < this.vocab.length; v++) {
          const entry = this.vocab[v];
          const vTok = entry.token;
          const isPrefix = qLen >= 3 && vTok.startsWith(qTok);

          let matchedKind: 'prefix' | 'fuzzy' | null = null;
          if (isPrefix) {
            matchedKind = 'prefix';
          } else if (Math.abs(vTok.length - qLen) <= maxAllowed) {
            // Exact character-set lower bound: eliminates >98% of vocab tokens before Levenshtein
            if (
              popcount32(qMask & ~entry.mask) <= maxAllowed &&
              popcount32(entry.mask & ~qMask) <= maxAllowed &&
              isTypoMatch(qTok, vTok)
            ) {
              matchedKind = 'fuzzy';
            }
          }

          if (!matchedKind) continue;

          const postings = this.invertedIndex.get(vTok);
          if (!postings) continue;
          const weight = matchedKind === 'prefix' ? 30 : 25;

          for (let p = 0; p < postings.length; p++) {
            const packed = postings[p];
            const itemIdx = Math.floor(packed / 8);
            const item = this.items[itemIdx];
            if (domainFilter !== 'all' && item.domain !== domainFilter) continue;

            const fieldCode = packed % 8;
            const fieldBoost = fieldCode === FIELD_CODE.title || fieldCode === FIELD_CODE.code ? weight : 12;
            addCandidateScore(
              itemIdx,
              fieldBoost,
              matchedKind,
              matchedKind === 'prefix'
                ? `Prefix match: "${qTok}" -> "${vTok}"`
                : `Typo resolution: "${qTok}" matches "${vTok}"`
            );
          }
        }
      }
    }

    // 4. Post-scoring Boosts & Intent / Explicit Option Filters
    const scoredMatches: SearchMatch[] = [];
    const optManagement = options.management?.trim().toLowerCase();
    const optCity = options.city?.trim().toLowerCase();
    const candidateCount = candidateScores.size;

    candidateScores.forEach((info, idx) => {
      const item = this.items[idx];
      if (optManagement && (item.management || '').toLowerCase() !== optManagement) return;
      if (optCity && !this.normLocations[idx].includes(optCity)) return;

      let finalScore = info.score;

      if (intent.cityOrDistrict) {
        if (this.normLocations[idx].includes(intent.cityOrDistrict)) {
          finalScore += 30;
        } else if (candidateCount > 20) {
          finalScore -= 20;
        }
      }

      if (intent.management && item.management) {
        if (item.management.toLowerCase() === intent.management.toLowerCase()) {
          finalScore += 25;
        } else if (candidateCount > 20) {
          finalScore -= 30;
        }
      }

      if (intent.maxBudget && item.fee) {
        if (item.fee <= intent.maxBudget) {
          finalScore += 20;
        } else {
          finalScore -= 40;
        }
      }

      if (intent.discipline && item.category) {
        if (item.category.toLowerCase().includes(intent.discipline.toLowerCase())) {
          finalScore += 40;
        } else {
          finalScore -= 50;
        }
      }

      if (item.rank && item.rank > 0 && item.rank <= 100) {
        finalScore += Math.max(5, 25 - Math.round(item.rank / 4));
      }

      if (finalScore > 5) {
        scoredMatches.push({
          item,
          score: finalScore,
          matchedOn: info.matchType,
          matchDetails: info.details,
        });
      }
    });

    // 5. Deterministic Sort (Score desc -> Rank asc -> Title asc -> ID asc)
    scoredMatches.sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      if (a.item.rank && b.item.rank) return a.item.rank - b.item.rank;
      if (a.item.rank && !b.item.rank) return -1;
      if (!a.item.rank && b.item.rank) return 1;
      const titleCmp = a.item.title.localeCompare(b.item.title);
      if (titleCmp !== 0) return titleCmp;
      return a.item.id.localeCompare(b.item.id);
    });

    const totalMatches = scoredMatches.length;
    const totalPages = Math.ceil(totalMatches / limit);
    const offset = (page - 1) * limit;
    const paginated = scoredMatches.slice(offset, offset + limit);

    let didYouMean: string | undefined;
    if (totalMatches === 0) {
      for (const tok of queryTokens) {
        for (const cityAlias of Object.keys(CITY_SYNONYMS)) {
          if (damerauLevenshtein(tok, cityAlias) === 1) {
            didYouMean = query.replace(tok, CITY_SYNONYMS[cityAlias]);
            break;
          }
        }
        if (didYouMean) break;
      }
    }

    return {
      query,
      intent,
      results: paginated,
      totalMatches,
      page,
      limit,
      totalPages,
      tookMs: Date.now() - startTime,
      didYouMean,
    };
  }
}

// Global Singleton Instance (lazy-indexed on first search call)
export const searchEngine = new UniversalSearchEngine();
