import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/seo';
import { STATE_PROFILES } from '@/lib/stateProfiles';
import { getInstitutionsByScope } from '@/lib/institutions/repository';
import pathways from '@/data/careers/pathways.json';
import branches from '@/data/careers/engineeringBranches.json';
import degrees from '@/data/careers/graduateCareers.json';
import jobs from '@/data/careers/govtJobs.json';
import exams from '@/data/careers/exams.json';
export default function sitemap(): MetadataRoute.Sitemap {
  const paths = ['/', '/states', '/colleges', '/careers', '/exams', '/calendar', '/documents', '/cost-calculator', '/scholarships', '/predictors', '/kcet-2026-predictor', '/about-data', '/privacy', '/disclaimer'];
  STATE_PROFILES.forEach(p => paths.push(`/states/${p.slug}`));
  getInstitutionsByScope('engineering').forEach(c => paths.push(`/colleges/${encodeURIComponent(c.slug)}`));
  for (const [kind, data] of [['pathway', pathways], ['branch', branches], ['degree', degrees], ['govtJob', jobs]] as const) data.items.forEach(item => paths.push(`/careers/${kind}/${encodeURIComponent(item.id)}`));
  exams.items.forEach(e => paths.push(`/exams/${encodeURIComponent(e.id)}`));
  return [...new Set(paths)].map(path => ({ url: SITE_URL + path }));
}
