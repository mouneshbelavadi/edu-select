const fs = require('fs');
const path = require('path');
const { loadCategoryInstitutions } = require('./lib/load-institutions.cjs');
const { BRANCH_CODE_MAP, resolveBranchCode } = require('../src/lib/careers/branchCodeMap.cjs');

function checkCareerData() {
  console.log('--- Checking EduSelect Career Datasets Relational Integrity ---');

  const baseDir = path.join(process.cwd(), 'src', 'data', 'careers');

  const taxonomy = JSON.parse(fs.readFileSync(path.join(baseDir, 'taxonomy.json'), 'utf-8'));
  const clusters = JSON.parse(fs.readFileSync(path.join(baseDir, 'careerClusters.json'), 'utf-8'));
  const pathways = JSON.parse(fs.readFileSync(path.join(baseDir, 'pathways.json'), 'utf-8'));
  const exams = JSON.parse(fs.readFileSync(path.join(baseDir, 'exams.json'), 'utf-8'));
  const branches = JSON.parse(fs.readFileSync(path.join(baseDir, 'engineeringBranches.json'), 'utf-8'));
  const graduates = JSON.parse(fs.readFileSync(path.join(baseDir, 'graduateCareers.json'), 'utf-8'));
  const govtJobs = JSON.parse(fs.readFileSync(path.join(baseDir, 'govtJobs.json'), 'utf-8'));
  const colleges = loadCategoryInstitutions('engineering');

  console.log(`[Loaded] Taxonomy version: ${taxonomy.meta?.version || '1.0.0'}`);
  console.log(`[Count] Clusters: ${clusters.items.length}`);
  console.log(`[Count] Pathways: ${pathways.items.length}`);
  console.log(`[Count] Exams: ${exams.items.length}`);
  console.log(`[Count] Engineering Branches: ${branches.items.length}`);
  console.log(`[Count] Graduate Careers: ${graduates.items.length}`);
  console.log(`[Count] Government Jobs: ${govtJobs.items.length}`);
  console.log(`[Count] Real Colleges: ${colleges.length}`);

  const examIds = new Set(exams.items.map((e) => e.id));
  const clusterIds = new Set(clusters.items.map((c) => c.id));
  const govtJobIds = new Set(govtJobs.items.map((g) => g.id));
  const branchCodes = new Set(branches.items.map((b) => b.code));

  const errors = [];

  // 1. Pathways checks
  pathways.items.forEach((p) => {
    (p.entranceExamIds || []).forEach((eid) => {
      if (!examIds.has(eid)) errors.push(`Pathway ${p.id} references missing entranceExamId: ${eid}`);
    });
    (p.nextExamIds || []).forEach((eid) => {
      if (!examIds.has(eid)) errors.push(`Pathway ${p.id} references missing nextExamId: ${eid}`);
    });
    (p.clusterIds || []).forEach((cid) => {
      if (!clusterIds.has(cid)) errors.push(`Pathway ${p.id} references missing clusterId: ${cid}`);
    });
    if (p.linkedDataset && !['engineeringBranches', 'govtJobs'].includes(p.linkedDataset)) {
      errors.push(`Pathway ${p.id} has invalid linkedDataset: ${p.linkedDataset}`);
    }
  });

  // 2. Engineering Branches checks
  branches.items.forEach((b) => {
    (b.clusterIds || []).forEach((cid) => {
      if (!clusterIds.has(cid)) errors.push(`Branch ${b.id} references missing clusterId: ${cid}`);
    });
  });

  // 3. commonToAllBranches checks
  (branches.commonToAllBranches?.governmentExams || []).forEach((ge) => {
    if (!govtJobIds.has(ge.examId)) errors.push(`commonToAllBranches references missing govt examId: ${ge.examId}`);
  });
  (branches.commonToAllBranches?.higherStudies || []).forEach((hs) => {
    (hs.examIds || []).forEach((eid) => {
      if (!examIds.has(eid)) errors.push(`commonToAllBranches higherStudies references missing examId: ${eid}`);
    });
  });

  // 4. Graduate Careers checks
  graduates.items.forEach((g) => {
    (g.clusterIds || []).forEach((cid) => {
      if (!clusterIds.has(cid)) errors.push(`Graduate Career ${g.id} references missing clusterId: ${cid}`);
    });
    (g.govtJobIds || []).forEach((gid) => {
      if (!govtJobIds.has(gid)) errors.push(`Graduate Career ${g.id} references missing govtJobId: ${gid}`);
    });
    (g.pgExamIds || []).forEach((eid) => {
      if (!examIds.has(eid)) errors.push(`Graduate Career ${g.id} references missing pgExamId: ${eid}`);
    });
  });

  // 5. Govt Jobs checks
  govtJobs.items.forEach((j) => {
    (j.clusterIds || []).forEach((cid) => {
      if (!clusterIds.has(cid)) errors.push(`Govt Job ${j.id} references missing clusterId: ${cid}`);
    });
  });

  // 5b. branchCodeMap single-source-of-truth synchronization checks
  const mapCanonical = new Set(BRANCH_CODE_MAP.canonicalCodes || []);
  for (const code of branchCodes) {
    if (!mapCanonical.has(code)) {
      errors.push(`branchCodeMap.json missing canonical branch code from engineeringBranches.json: ${code}`);
    }
  }
  for (const code of mapCanonical) {
    if (!branchCodes.has(code)) {
      errors.push(`branchCodeMap.json lists canonical code missing from engineeringBranches.json: ${code}`);
    }
  }

  const aliasCodes = Object.keys(BRANCH_CODE_MAP.engineeringAliases || {});
  const nonEngCodes = Object.keys(BRANCH_CODE_MAP.nonEngineeringPrograms || {});
  const shiftedCodes = Object.keys(BRANCH_CODE_MAP.shiftedCollegePrefixes || {});

  for (const code of aliasCodes) {
    if (branchCodes.has(code)) errors.push(`branchCodeMap.json alias overlaps canonical code: ${code}`);
    if (Object.hasOwn(BRANCH_CODE_MAP.nonEngineeringPrograms || {}, code)) {
      errors.push(`branchCodeMap.json alias overlaps non-engineering code: ${code}`);
    }
    if (Object.hasOwn(BRANCH_CODE_MAP.shiftedCollegePrefixes || {}, code)) {
      errors.push(`branchCodeMap.json alias overlaps shifted prefix: ${code}`);
    }
    const target = BRANCH_CODE_MAP.engineeringAliases[code]?.canonicalCode;
    if (!branchCodes.has(target)) {
      errors.push(`branchCodeMap.json alias ${code} maps to unknown canonicalCode: ${target}`);
    }
  }
  for (const code of nonEngCodes) {
    if (branchCodes.has(code)) errors.push(`branchCodeMap.json non-engineering code overlaps canonical code: ${code}`);
    if (Object.hasOwn(BRANCH_CODE_MAP.shiftedCollegePrefixes || {}, code)) {
      errors.push(`branchCodeMap.json non-engineering code overlaps shifted prefix: ${code}`);
    }
  }
  for (const prefix of shiftedCodes) {
    if (branchCodes.has(prefix)) errors.push(`branchCodeMap.json shifted prefix overlaps canonical code: ${prefix}`);
    const exactMap = BRANCH_CODE_MAP.shiftedCollegePrefixes[prefix]?.exactCourseMappings || {};
    for (const [courseName, mapping] of Object.entries(exactMap)) {
      if (mapping.kind === 'canonical' && !branchCodes.has(mapping.canonicalCode)) {
        errors.push(`branchCodeMap.json shifted rule (${prefix} + "${courseName}") maps to unknown canonicalCode: ${mapping.canonicalCode}`);
      }
    }
  }

  // 6. Colleges branchCodes resolve cleanly via canonical codes + branchCodeMap
  const resolutionStats = {
    canonical: 0,
    alias: 0,
    nonEngineering: 0,
    shifted: 0,
    missingBranchCode: 0,
  };

  colleges.forEach((c) => {
    (c.courses || []).forEach((crs) => {
      if (!crs.branchCode) {
        resolutionStats.missingBranchCode++;
        return;
      }
      const resolved = resolveBranchCode(crs.branchCode, crs.name, branchCodes);
      if (resolved.status === 'unknown') {
        errors.push(
          `College ${c.id} course ${crs.id} has unknown branchCode: ${crs.branchCode} (${resolved.reason})`
        );
      } else if (resolved.status === 'canonical') {
        resolutionStats.canonical++;
      } else if (resolved.status === 'alias') {
        resolutionStats.alias++;
      } else if (resolved.status === 'non-engineering') {
        resolutionStats.nonEngineering++;
      } else if (resolved.status === 'shifted') {
        resolutionStats.shifted++;
      }
    });
  });

  console.log(
    `[Branch Resolution] canonical=${resolutionStats.canonical}, alias=${resolutionStats.alias}, nonEngineering=${resolutionStats.nonEngineering}, shifted=${resolutionStats.shifted}, missingBranchCode=${resolutionStats.missingBranchCode}`
  );

  if (errors.length > 0) {
    console.error(`\n❌ Found ${errors.length} relational errors in career datasets:`);
    errors.slice(0, 20).forEach((err) => console.error(`  - ${err}`));
    if (errors.length > 20) console.error(`  ... and ${errors.length - 20} more errors.`);
    process.exit(1);
  }

  console.log('\n✅ All career and college relational links verified successfully! 0 errors.\n');
}

if (require.main === module) {
  checkCareerData();
}

module.exports = { checkCareerData };
