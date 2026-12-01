const fs = require('fs');
const path = require('path');

const ROOT_DIR = path.resolve(__dirname, '..', '..');
const INST_DIR = path.join(ROOT_DIR, 'src', 'data', 'institutions');

function loadCategoryInstitutions(category) {
  const catDir = path.join(INST_DIR, category);
  if (!fs.existsSync(catDir)) return [];
  const files = fs
    .readdirSync(catDir)
    .filter((f) => f.endsWith('.json') && !f.startsWith('_'))
    .sort();
  const items = [];
  for (const f of files) {
    const data = JSON.parse(fs.readFileSync(path.join(catDir, f), 'utf8'));
    if (Array.isArray(data)) items.push(...data);
    else if (Array.isArray(data.items)) items.push(...data.items);
  }
  return items;
}

function loadMedicalAndAlliedInstitutions() {
  return [
    ...loadCategoryInstitutions('medical'),
    ...loadCategoryInstitutions('architecture'),
    ...loadCategoryInstitutions('agriculture-veterinary'),
  ];
}

function loadRegistry() {
  const regPath = path.join(INST_DIR, 'registry.json');
  if (!fs.existsSync(regPath)) return null;
  return JSON.parse(fs.readFileSync(regPath, 'utf8'));
}

module.exports = {
  loadCategoryInstitutions,
  loadMedicalAndAlliedInstitutions,
  loadRegistry,
};
