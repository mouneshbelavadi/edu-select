import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getInstitutionsByScope } from '@/lib/institutions/repository';
import { SITE_URL, jsonLd } from '@/lib/seo';
import CollegeDetailClient from './CollegeDetailClient';
const findCollege = (id: string) => getInstitutionsByScope('engineering').find(c => c.id === id || c.slug === id);
export function generateMetadata({ params }: { params: { id: string } }): Metadata {
  const college = findCollege(params.id);
  if (!college) return { title: 'College not found | EduSelect', robots: { index: false } };
  return { title: `${college.name} | EduSelect`, description: `Explore the stored profile for ${college.name}. Check source provenance and verify current details with the institution.`, alternates: { canonical: `/colleges/${college.slug}` } };
}
export default function CollegePage({ params }: { params: { id: string } }) {
  const college = findCollege(params.id); if (!college) notFound();
  return <><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd({ '@context': 'https://schema.org', '@type': 'EducationalOrganization', name: college.name, url: `${SITE_URL}/colleges/${college.slug}` }) }} /><CollegeDetailClient /></>;
}
