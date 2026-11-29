export const GRAMS_PER_VORI = 11.664;
export const ANA_PER_VORI = 16;
export const ROTI_PER_ANA = 6;
export const ROTI_PER_VORI = 96;
export const GRAMS_PER_TROY_OZ = 31.1034768;

export type MetalType = 'gold' | 'silver';
export type KaratPurity = '22k' | '21k' | '18k' | 'traditional';

export interface MetalRateEntry {
  id: KaratPurity;
  label: string;
  banglaLabel: string;
  purityDesc: string;
  purityRatio: number;
  perGram: number;
  perVori: number;
}

export interface BdMetalMarketData {
  source: string;
  sourceUrl: string;
  effectiveDate: string;
  updatedAt: string;
  gold: Record<KaratPurity, MetalRateEntry>;
  silver: Record<KaratPurity, MetalRateEntry>;
}

export interface LiveSpotRates {
  xauUsdPerOz: number;
  xagUsdPerOz: number;
  usdToBdt: number;
  gold24kBdtPerGram: number;
  gold22kBdtPerVoriSpot: number;
  silver24kBdtPerGram: number;
  silver22kBdtPerVoriSpot: number;
  updatedAt: string;
}

export interface WeightInput {
  vori?: number;
  ana?: number;
  roti?: number;
  grams?: number;
}

export interface GoldBreakdown {
  totalVori: number;
  totalGrams: number;
  vori: number;
  ana: number;
  roti: number;
  goldPrice: number;
  makingCharge: number;
  subtotal: number;
  vatAmount: number;
  totalPrice: number;
}

const buildRateEntry = (
  id: KaratPurity,
  label: string,
  banglaLabel: string,
  purityDesc: string,
  purityRatio: number,
  perGram: number
): MetalRateEntry => ({
  id,
  label,
  banglaLabel,
  purityDesc,
  purityRatio,
  perGram,
  perVori: Math.round(perGram * GRAMS_PER_VORI),
});

/**
 * Official BAJUS Bangladesh Market Rates (verified fallback baseline: 28-Nov-2026)
 * Automatically refreshed via GitHub Actions & runtime JSON fetch.
 */
export const DEFAULT_BD_METAL_MARKET: BdMetalMarketData = {
  source: 'BAJUS Official',
  sourceUrl: 'https://www.bajus.org/gold-price',
  effectiveDate: '28-Nov-2026',
  updatedAt: '2026-11-28T12:00:00Z',
  gold: {
    '22k': buildRateEntry('22k', '22K Gold', '২২ ক্যারেট স্বর্ণ', '91.6% pure', 0.916, 17280),
    '21k': buildRateEntry('21k', '21K Gold', '২১ ক্যারেট স্বর্ণ', '87.5% pure', 0.875, 16505),
    '18k': buildRateEntry('18k', '18K Gold', '১৮ ক্যারেট স্বর্ণ', '75.0% pure', 0.75, 14175),
    traditional: buildRateEntry(
      'traditional',
      'Traditional',
      'সনাতন পদ্ধতি',
      'Old/Traditional',
      0.6,
      11555
    ),
  },
  silver: {
    '22k': buildRateEntry('22k', '22K Silver', '২২ ক্যারেট রুপা', '91.6% pure', 0.916, 260),
    '21k': buildRateEntry('21k', '21K Silver', '২১ ক্যারেট রুপা', '87.5% pure', 0.875, 250),
    '18k': buildRateEntry('18k', '18K Silver', '১৮ ক্যারেট রুপা', '75.0% pure', 0.75, 215),
    traditional: buildRateEntry(
      'traditional',
      'Traditional',
      'সনাতন পদ্ধতি',
      'Old/Traditional',
      0.6,
      165
    ),
  },
};

/**
 * Fetches latest synced BAJUS Bangladesh rates from static JSON feed (updated via CI cron).
 */
export const fetchBdMarketRates = async (): Promise<BdMetalMarketData> => {
  const baseUrl =
    (import.meta as unknown as { env?: { BASE_URL?: string } }).env?.BASE_URL || './';
  const normalizedBase = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
  const res = await fetch(`${normalizedBase}data/bd-metal-prices.json?t=${Date.now()}`, {
    cache: 'no-store',
  });
  if (!res.ok) {
    throw new Error(`Failed to load BAJUS rates (${res.status})`);
  }
  const data = (await res.json()) as BdMetalMarketData;
  if (!data?.gold?.['22k']?.perVori || !data?.silver?.['22k']?.perVori) {
    throw new Error('Invalid BAJUS market data payload');
  }
  return data;
};

/**
 * Fetches live international XAU/XAG spot prices (USD/oz) and live USD->BDT exchange rate.
 * Uses free, keyless, CORS-enabled public APIs directly from the browser.
 */
export const fetchLiveInternationalSpot = async (): Promise<LiveSpotRates> => {
  const [xauRes, xagRes, fxRes] = await Promise.all([
    fetch('https://api.gold-api.com/price/XAU'),
    fetch('https://api.gold-api.com/price/XAG'),
    fetch('https://open.er-api.com/v6/latest/USD'),
  ]);

  if (!xauRes.ok || !xagRes.ok || !fxRes.ok) {
    throw new Error('Live international metal API unavailable');
  }

  const [xauData, xagData, fxData] = await Promise.all([
    xauRes.json() as Promise<{ price: number; updatedAt?: string }>,
    xagRes.json() as Promise<{ price: number; updatedAt?: string }>,
    fxRes.json() as Promise<{ rates?: { BDT?: number } }>,
  ]);

  const xauUsdPerOz = Number(xauData.price);
  const xagUsdPerOz = Number(xagData.price);
  const usdToBdt = Number(fxData?.rates?.BDT);

  if (!xauUsdPerOz || !xagUsdPerOz || !usdToBdt) {
    throw new Error('Incomplete spot rate payload');
  }

  const gold24kBdtPerGram = Math.round((xauUsdPerOz * usdToBdt) / GRAMS_PER_TROY_OZ);
  const silver24kBdtPerGram = Math.round((xagUsdPerOz * usdToBdt) / GRAMS_PER_TROY_OZ);

  const gold22kBdtPerVoriSpot = Math.round(gold24kBdtPerGram * 0.916 * GRAMS_PER_VORI);
  const silver22kBdtPerVoriSpot = Math.round(silver24kBdtPerGram * 0.916 * GRAMS_PER_VORI);

  return {
    xauUsdPerOz: Math.round(xauUsdPerOz * 100) / 100,
    xagUsdPerOz: Math.round(xagUsdPerOz * 100) / 100,
    usdToBdt: Math.round(usdToBdt * 100) / 100,
    gold24kBdtPerGram,
    gold22kBdtPerVoriSpot,
    silver24kBdtPerGram,
    silver22kBdtPerVoriSpot,
    updatedAt: xauData.updatedAt || new Date().toISOString(),
  };
};

/**
 * Converts Vori, Ana, Roti into decimal Vori
 */
export const toTotalVori = (input: WeightInput): number => {
  if (input.grams !== undefined && input.grams > 0) {
    return input.grams / GRAMS_PER_VORI;
  }
  const vori = input.vori || 0;
  const ana = input.ana || 0;
  const roti = input.roti || 0;

  return vori + ana / ANA_PER_VORI + roti / ROTI_PER_VORI;
};

export const fromTotalVori = (
  totalVori: number
): { vori: number; ana: number; roti: number; grams: number } => {
  const safeVori = Math.max(0, totalVori);
  const vori = Math.floor(safeVori);

  const remainingAfterVori = (safeVori - vori) * ANA_PER_VORI;
  const ana = Math.floor(remainingAfterVori);

  const remainingAfterAna = (remainingAfterVori - ana) * ROTI_PER_ANA;
  const roti = Math.round(remainingAfterAna * 10) / 10;

  const grams = Math.round(safeVori * GRAMS_PER_VORI * 1000) / 1000;

  return { vori, ana, roti, grams };
};

/**
 * Calculates total metal price based on rate per Vori, making charge, and VAT.
 */
export const calculateGoldPrice = (
  weight: WeightInput,
  pricePerVori: number,
  makingChargePerVori = 3500,
  vatRatePct = 5
): GoldBreakdown => {
  const totalVori = toTotalVori(weight);
  const { vori, ana, roti, grams: totalGrams } = fromTotalVori(totalVori);

  const goldPrice = Math.round(totalVori * pricePerVori);
  const makingCharge = Math.round(totalVori * makingChargePerVori);
  const subtotal = goldPrice + makingCharge;
  const vatAmount = Math.round((subtotal * vatRatePct) / 100);
  const totalPrice = subtotal + vatAmount;

  return {
    totalVori: Math.round(totalVori * 1000) / 1000,
    totalGrams,
    vori,
    ana,
    roti,
    goldPrice,
    makingCharge,
    subtotal,
    vatAmount,
    totalPrice,
  };
};
