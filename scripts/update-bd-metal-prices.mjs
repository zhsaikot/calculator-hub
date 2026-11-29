import fs from 'node:fs';
import path from 'node:path';

const GRAMS_PER_VORI = 11.664;
const BAJUS_URL = 'https://www.bajus.org/gold-price';

const METAL_DEFS = {
  gold: [
    { key: '22k', match: '22 KARAT Gold', label: '22K Gold', banglaLabel: '২২ ক্যারেট স্বর্ণ', purityDesc: '91.6% pure', purityRatio: 0.916 },
    { key: '21k', match: '21 KARAT Gold', label: '21K Gold', banglaLabel: '২১ ক্যারেট স্বর্ণ', purityDesc: '87.5% pure', purityRatio: 0.875 },
    { key: '18k', match: '18 KARAT Gold', label: '18K Gold', banglaLabel: '১৮ ক্যারেট স্বর্ণ', purityDesc: '75.0% pure', purityRatio: 0.75 },
    { key: 'traditional', match: 'TRADITIONAL Gold', label: 'Traditional', banglaLabel: 'সনাতন পদ্ধতি', purityDesc: 'Old/Traditional', purityRatio: 0.6 },
  ],
  silver: [
    { key: '22k', match: '22 KARAT Silver', label: '22K Silver', banglaLabel: '২২ ক্যারেট রুপা', purityDesc: '91.6% pure', purityRatio: 0.916 },
    { key: '21k', match: '21 KARAT Silver', label: '21K Silver', banglaLabel: '২১ ক্যারেট রুপা', purityDesc: '87.5% pure', purityRatio: 0.875 },
    { key: '18k', match: '18 KARAT Silver', label: '18K Silver', banglaLabel: '১৮ ক্যারেট রুপা', purityDesc: '75.0% pure', purityRatio: 0.75 },
    { key: 'traditional', match: 'TRADITIONAL Silver', label: 'Traditional', banglaLabel: 'সনাতন পদ্ধতি', purityDesc: 'Old/Traditional', purityRatio: 0.6 },
  ],
};

function parsePrice(html, label) {
  const escaped = label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regex = new RegExp(`${escaped}[\\s\\S]*?<span class="price">([\\d,]+)\\s*BDT\\/GRAM<\\/span>`, 'i');
  const match = html.match(regex);
  if (!match) {
    throw new Error(`Could not parse BAJUS price for "${label}"`);
  }
  const value = parseInt(match[1].replace(/,/g, ''), 10);
  if (!Number.isFinite(value) || value <= 0) {
    throw new Error(`Invalid BAJUS price parsed for "${label}": ${match[1]}`);
  }
  return value;
}

function parseEffectiveDate(html) {
  const pdfMatch = html.match(/Gold Price\/([^"]+?)\.pdf/i);
  if (pdfMatch && pdfMatch[1]) {
    return pdfMatch[1].trim();
  }
  return new Date().toISOString().split('T')[0];
}

async function run() {
  console.log(`Fetching official BAJUS rates from ${BAJUS_URL}...`);
  const response = await fetch(BAJUS_URL, {
    headers: {
      'User-Agent': 'CalcHub-RateSync/1.0 (+https://github.com/zhsaikot/calculator-hub)',
      Accept: 'text/html',
    },
  });

  if (!response.ok) {
    throw new Error(`BAJUS request failed with status ${response.status}`);
  }

  const html = await response.text();
  const effectiveDate = parseEffectiveDate(html);

  const buildSection = (items) => {
    const out = {};
    for (const def of items) {
      const perGram = parsePrice(html, def.match);
      out[def.key] = {
        id: def.key,
        label: def.label,
        banglaLabel: def.banglaLabel,
        purityDesc: def.purityDesc,
        purityRatio: def.purityRatio,
        perGram,
        perVori: Math.round(perGram * GRAMS_PER_VORI),
      };
    }
    return out;
  };

  const payload = {
    source: 'BAJUS Official',
    sourceUrl: BAJUS_URL,
    effectiveDate,
    updatedAt: new Date().toISOString(),
    gold: buildSection(METAL_DEFS.gold),
    silver: buildSection(METAL_DEFS.silver),
  };

  const jsonContent = JSON.stringify(payload, null, 2) + '\n';
  const publicTarget = path.resolve(process.cwd(), 'public/data/bd-metal-prices.json');
  fs.mkdirSync(path.dirname(publicTarget), { recursive: true });
  fs.writeFileSync(publicTarget, jsonContent, 'utf8');
  console.log(`Updated ${publicTarget} (Effective: ${effectiveDate})`);

  const docsDir = path.resolve(process.cwd(), 'docs');
  if (fs.existsSync(docsDir)) {
    const docsTarget = path.join(docsDir, 'data/bd-metal-prices.json');
    fs.mkdirSync(path.dirname(docsTarget), { recursive: true });
    fs.writeFileSync(docsTarget, jsonContent, 'utf8');
    console.log(`Synced ${docsTarget}`);
  }

  console.log(`22K Gold: ৳${payload.gold['22k'].perVori.toLocaleString()}/vori (৳${payload.gold['22k'].perGram.toLocaleString()}/g)`);
  console.log(`22K Silver: ৳${payload.silver['22k'].perVori.toLocaleString()}/vori (৳${payload.silver['22k'].perGram.toLocaleString()}/g)`);
}

run().catch((err) => {
  console.error('Failed to update BAJUS rates:', err);
  process.exit(1);
});
