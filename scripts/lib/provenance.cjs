const fs = require('node:fs');
const path = require('node:path');
function isVerified(record) {
  return record.status === 'verified' && record.confidence === 'official' &&
    /^https:\/\//.test(record.source_url || '') && Number.isInteger(record.data_year) &&
    /^\d{4}-\d{2}-\d{2}$/.test(record.last_verified_at || '') && !Number.isNaN(Date.parse(record.last_verified_at));
}
function reportProvenance(root, institutions) {
  const groups = { institutions };
  const dir = path.join(root, 'src/data/cutoffs');
  groups.cutoffs = fs.existsSync(dir) ? fs.readdirSync(dir).filter(f => f.endsWith('.json')).flatMap(f => {
    const data = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
    return Array.isArray(data) ? data : data.items || [];
  }) : [];
  for (const [label, records] of Object.entries(groups)) {
    const complete = records.filter(r => ['source_url', 'data_year', 'last_verified_at', 'confidence'].every(k => Object.hasOwn(r, k))).length;
    const verified = records.filter(isVerified).length;
    console.log(`Provenance ${label}: ${complete}/${records.length} with fields; ${verified}/${records.length} verified official records.`);
    if (complete < records.length) console.warn(`WARNING: ${records.length - complete} ${label} lack provenance. Legacy records remain usable but unverified.`);
  }
}
module.exports = { isVerified, reportProvenance };
