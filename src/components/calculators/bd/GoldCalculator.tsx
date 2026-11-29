import React, { useEffect, useState } from 'react';
import { CalculatorWrapper } from '../../common/CalculatorWrapper';
import { CalculatorSEO } from '../../common/CalculatorSEO';
import { useHistory } from '../../../context/HistoryContext';
import {
  BdMetalMarketData,
  DEFAULT_BD_METAL_MARKET,
  GRAMS_PER_VORI,
  KaratPurity,
  LiveSpotRates,
  MetalType,
  calculateGoldPrice,
  fetchBdMarketRates,
  fetchLiveInternationalSpot,
} from '../../../lib/calculators/bd/goldCalculator';
import { RefreshCw, ExternalLink, RotateCcw, Globe, Sparkles, Edit3 } from 'lucide-react';

interface GoldCalculatorProps {
  onBack: () => void;
  onShare: () => void;
}

const PURITY_ORDER: KaratPurity[] = ['22k', '21k', '18k', 'traditional'];

export const GoldCalculator: React.FC<GoldCalculatorProps> = ({ onBack, onShare }) => {
  const { addHistory } = useHistory();

  // Metal & input modes
  const [metalType, setMetalType] = useState<MetalType>('gold');
  const [selectedPurity, setSelectedPurity] = useState<KaratPurity>('22k');
  const [inputMode, setInputMode] = useState<'vori' | 'grams'>('vori');

  // Live Bangladesh BAJUS + International spot data
  const [marketData, setMarketData] = useState<BdMetalMarketData>(DEFAULT_BD_METAL_MARKET);
  const [spotRates, setSpotRates] = useState<LiveSpotRates | null>(null);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [rateSourceMode, setRateSourceMode] = useState<'bajus' | 'spot' | 'custom'>('bajus');

  // Vori-Ana-Roti inputs
  const [vori, setVori] = useState<number>(1);
  const [ana, setAna] = useState<number>(0);
  const [roti, setRoti] = useState<number>(0);

  // Grams input
  const [grams, setGrams] = useState<number>(11.664);

  // Price parameters (initialized with verified BAJUS 22K Gold rate)
  const [pricePerVori, setPricePerVori] = useState<number>(
    DEFAULT_BD_METAL_MARKET.gold['22k'].perVori
  );
  const [makingCharge, setMakingCharge] = useState<number>(3500);
  const [vatPct, setVatPct] = useState<number>(5);

  const loadLiveMarketPrices = async () => {
    setIsRefreshing(true);
    try {
      const [bdRes, spotRes] = await Promise.allSettled([
        fetchBdMarketRates(),
        fetchLiveInternationalSpot(),
      ]);

      if (bdRes.status === 'fulfilled') {
        setMarketData(bdRes.value);
        // Update active price only if user hasn't entered a custom override
        if (rateSourceMode === 'bajus') {
          setPricePerVori(bdRes.value[metalType][selectedPurity].perVori);
        }
      }

      if (spotRes.status === 'fulfilled') {
        setSpotRates(spotRes.value);
      }
    } finally {
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    loadLiveMarketPrices();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const currentMetalRates = marketData[metalType];
  const activeBajusEntry = currentMetalRates[selectedPurity];
  const sixPercentMaking = Math.round(pricePerVori * 0.06);

  const handleSelectMetal = (nextMetal: MetalType) => {
    setMetalType(nextMetal);
    const nextRate = marketData[nextMetal][selectedPurity].perVori;
    setPricePerVori(nextRate);
    setRateSourceMode('bajus');
    setMakingCharge(nextMetal === 'gold' ? 3500 : 300);
  };

  const handleSelectPurity = (purity: KaratPurity) => {
    setSelectedPurity(purity);
    setPricePerVori(marketData[metalType][purity].perVori);
    setRateSourceMode('bajus');
  };

  const handleCustomPriceChange = (val: number) => {
    setPricePerVori(val);
    if (val === activeBajusEntry.perVori) {
      setRateSourceMode('bajus');
    } else {
      setRateSourceMode('custom');
    }
  };

  const handleApplySpotRate = () => {
    if (!spotRates) return;
    const base24kPerGram =
      metalType === 'gold' ? spotRates.gold24kBdtPerGram : spotRates.silver24kBdtPerGram;
    const ratio = activeBajusEntry.purityRatio;
    const spotPerVori = Math.round(base24kPerGram * ratio * GRAMS_PER_VORI);
    setPricePerVori(spotPerVori);
    setRateSourceMode('spot');
  };

  const handleResetToBajus = () => {
    setPricePerVori(activeBajusEntry.perVori);
    setRateSourceMode('bajus');
  };

  const result = calculateGoldPrice(
    inputMode === 'vori' ? { vori, ana, roti } : { grams },
    pricePerVori,
    makingCharge,
    vatPct
  );

  const perGramCalculated = Math.round(pricePerVori / GRAMS_PER_VORI);

  const handleSaveCalculation = () => {
    const metalLabel = metalType === 'gold' ? 'Gold (স্বর্ণ)' : 'Silver (রুপা)';
    const purityLabel = rateSourceMode === 'custom' ? 'Custom Rate' : activeBajusEntry.label;
    addHistory({
      calculatorId: 'bd-gold',
      calculatorTitle: `${metalLabel} Price Calculator`,
      summary: `${purityLabel}: ${result.vori} ভরি ${result.ana} আনা ${result.roti} রতি (${result.totalGrams}g) @ ৳${pricePerVori.toLocaleString()}/ভরি`,
      result: `Total: ৳${result.totalPrice.toLocaleString()} (Metal: ৳${result.goldPrice.toLocaleString()} + Making: ৳${result.makingCharge.toLocaleString()} + VAT: ৳${result.vatAmount.toLocaleString()})`,
    });
  };

  const isGold = metalType === 'gold';

  return (
    <CalculatorWrapper
      title="Gold & Silver Price Calculator (স্বর্ণ ও রুপার দাম)"
      subtitle="বাংলাদেশের লাইভ বাজুস (BAJUS) বাজারদর, আন্তর্জাতিক স্পট রেট এবং কাস্টম দর বসিয়ে ভরি-আনা-রতি হিসাব"
      onBack={onBack}
      onShare={onShare}
    >
      <div className="space-y-6">
        {/* Live Bangladesh Market Rate Board */}
        <div className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="relative flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
                </span>
                <h3 className="font-display font-bold text-sm text-slate-900 dark:text-zinc-100">
                  Bangladesh Live Market Price ({isGold ? 'স্বর্ণ' : 'রুপা'})
                </h3>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-900/50">
                  {marketData.source}
                </span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-zinc-400 mt-1">
                কার্যকর তারিখ: <strong className="text-slate-700 dark:text-zinc-300">{marketData.effectiveDate}</strong> • কার্ডে ক্লিক করে সরাসরি রেট সেট করুন অথবা নিচে কাস্টম দাম লিখুন
              </p>
            </div>

            <div className="flex items-center gap-2 self-start sm:self-auto">
              <button
                type="button"
                onClick={loadLiveMarketPrices}
                disabled={isRefreshing}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-zinc-800 hover:bg-slate-200 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-300 transition-colors disabled:opacity-60"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
                <span>{isRefreshing ? 'Syncing...' : 'Refresh Live'}</span>
              </button>
              <a
                href={marketData.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40 transition-colors"
                title="Verify on official BAJUS website"
              >
                <span>BAJUS</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>

          {/* Metal Switcher Tabs (Gold vs Silver) */}
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div className="inline-flex rounded-xl bg-slate-100 dark:bg-zinc-800 p-1">
              <button
                type="button"
                onClick={() => handleSelectMetal('gold')}
                className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                  isGold
                    ? 'bg-amber-500 text-white shadow-sm'
                    : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-200'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Gold (স্বর্ণ)</span>
              </button>
              <button
                type="button"
                onClick={() => handleSelectMetal('silver')}
                className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                  !isGold
                    ? 'bg-slate-700 dark:bg-zinc-600 text-white shadow-sm'
                    : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-200'
                }`}
              >
                <span>Silver (রুপা)</span>
              </button>
            </div>
          </div>

          {/* 4 Official BAJUS Purity Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {PURITY_ORDER.map(purityKey => {
              const entry = currentMetalRates[purityKey];
              const isSelected = selectedPurity === purityKey && rateSourceMode === 'bajus';

              return (
                <button
                  key={purityKey}
                  type="button"
                  onClick={() => handleSelectPurity(purityKey)}
                  className={`p-3.5 rounded-xl border text-left transition-all flex flex-col justify-between ${
                    isSelected
                      ? isGold
                        ? 'bg-amber-50/80 dark:bg-amber-950/30 border-amber-400 dark:border-amber-600 ring-1 ring-amber-400/50'
                        : 'bg-slate-100 dark:bg-zinc-800 border-slate-500 dark:border-zinc-500 ring-1 ring-slate-400/40'
                      : 'bg-slate-50/70 dark:bg-zinc-850/60 border-slate-200 dark:border-zinc-800 hover:border-slate-300 dark:hover:border-zinc-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 mb-1.5">
                    <span className="text-xs font-bold text-slate-900 dark:text-zinc-100">
                      {entry.label}
                    </span>
                    <span className="text-[10px] font-medium text-slate-500 dark:text-zinc-400">
                      {entry.purityDesc}
                    </span>
                  </div>
                  <div className="font-display font-extrabold text-base sm:text-lg text-slate-900 dark:text-zinc-100">
                    ৳{entry.perVori.toLocaleString()}
                    <span className="text-[10px] font-normal text-slate-500 dark:text-zinc-400">/ভরি</span>
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-zinc-400 mt-0.5">
                    ৳{entry.perGram.toLocaleString()}/গ্রাম • {entry.banglaLabel}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Live Global Spot Reference Strip */}
          {spotRates && (
            <div className="pt-3 border-t border-slate-100 dark:border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] text-slate-600 dark:text-zinc-400">
              <div className="flex items-center flex-wrap gap-x-3 gap-y-1">
                <span className="inline-flex items-center gap-1 font-semibold text-slate-700 dark:text-zinc-300">
                  <Globe className="w-3.5 h-3.5 text-blue-500" />
                  Live Global Spot:
                </span>
                <span>
                  Gold <strong>${spotRates.xauUsdPerOz.toLocaleString()}/oz</strong>
                </span>
                <span>•</span>
                <span>
                  Silver <strong>${spotRates.xagUsdPerOz.toLocaleString()}/oz</strong>
                </span>
                <span>•</span>
                <span>
                  USD/BDT <strong>৳{spotRates.usdToBdt}</strong>
                </span>
                <span>•</span>
                <span>
                  Spot {activeBajusEntry.label.split(' ')[0]} Eqv:{' '}
                  <strong>
                    ৳
                    {Math.round(
                      (isGold ? spotRates.gold24kBdtPerGram : spotRates.silver24kBdtPerGram) *
                        activeBajusEntry.purityRatio *
                        GRAMS_PER_VORI
                    ).toLocaleString()}
                    /ভরি
                  </strong>
                </span>
              </div>

              <button
                type="button"
                onClick={handleApplySpotRate}
                className="text-blue-600 dark:text-blue-400 font-semibold hover:underline self-start sm:self-auto whitespace-nowrap"
              >
                Use Global Spot Rate
              </button>
            </div>
          )}
        </div>

        {/* Weight & Custom Price Controls Card */}
        <div className="p-6 rounded-2xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 shadow-sm space-y-5">
          {/* Mode Switcher */}
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex rounded-xl bg-slate-100 dark:bg-zinc-800 p-1">
              <button
                type="button"
                onClick={() => setInputMode('vori')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  inputMode === 'vori'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-600 dark:text-zinc-400'
                }`}
              >
                ভরি - আনা - রতি
              </button>
              <button
                type="button"
                onClick={() => setInputMode('grams')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  inputMode === 'grams'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-600 dark:text-zinc-400'
                }`}
              >
                গ্রামে পরিমাপ (Grams)
              </button>
            </div>

            <button
              type="button"
              onClick={handleSaveCalculation}
              className="px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 hover:bg-slate-200 dark:hover:bg-zinc-700 transition-colors"
            >
              Save Calculation
            </button>
          </div>

          {/* Weight Inputs */}
          {inputMode === 'vori' ? (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="flex flex-col">
                <label className="min-h-[2.5rem] flex flex-col justify-end mb-2">
                  <span className="text-xs font-bold text-slate-800 dark:text-zinc-200 uppercase tracking-wider">
                    Vori (তোলা)
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-zinc-400 font-normal">
                    ভরি (১ ভরি = ১৬ আনা)
                  </span>
                </label>
                <input
                  type="number"
                  min="0"
                  value={vori}
                  onChange={e => setVori(parseFloat(e.target.value) || 0)}
                  className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-sm font-bold text-slate-900 dark:text-zinc-100 outline-none focus:border-blue-600 focus:bg-white dark:focus:bg-zinc-850 transition-colors"
                />
              </div>

              <div className="flex flex-col">
                <label className="min-h-[2.5rem] flex flex-col justify-end mb-2">
                  <span className="text-xs font-bold text-slate-800 dark:text-zinc-200 uppercase tracking-wider">
                    Ana (আনা)
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-zinc-400 font-normal">
                    ১/১৬ ভরি (০–১৫)
                  </span>
                </label>
                <input
                  type="number"
                  min="0"
                  max="15"
                  value={ana}
                  onChange={e => setAna(parseFloat(e.target.value) || 0)}
                  className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-sm font-bold text-slate-900 dark:text-zinc-100 outline-none focus:border-blue-600 focus:bg-white dark:focus:bg-zinc-850 transition-colors"
                />
              </div>

              <div className="flex flex-col">
                <label className="min-h-[2.5rem] flex flex-col justify-end mb-2">
                  <span className="text-xs font-bold text-slate-800 dark:text-zinc-200 uppercase tracking-wider">
                    Roti (রতি)
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-zinc-400 font-normal">
                    ১/৬ আনা (০–৫)
                  </span>
                </label>
                <input
                  type="number"
                  min="0"
                  max="5"
                  value={roti}
                  onChange={e => setRoti(parseFloat(e.target.value) || 0)}
                  className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-sm font-bold text-slate-900 dark:text-zinc-100 outline-none focus:border-blue-600 focus:bg-white dark:focus:bg-zinc-850 transition-colors"
                />
              </div>
            </div>
          ) : (
            <div className="flex flex-col">
              <label className="min-h-[2.5rem] flex flex-col justify-end mb-2">
                <span className="text-xs font-bold text-slate-800 dark:text-zinc-200 uppercase tracking-wider">
                  Weight in Grams
                </span>
                <span className="text-[11px] text-slate-500 dark:text-zinc-400 font-normal">
                  গ্রামে মোট {isGold ? 'স্বর্ণের' : 'রুপার'} ওজন (১ ভরি = ১১.৬৬৪ গ্রাম)
                </span>
              </label>
              <div className="relative">
                <input
                  type="number"
                  min="0"
                  step="0.001"
                  value={grams}
                  onChange={e => setGrams(parseFloat(e.target.value) || 0)}
                  className="w-full h-11 px-4 pr-10 rounded-xl bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-base font-bold text-slate-900 dark:text-zinc-100 outline-none focus:border-blue-600 focus:bg-white dark:focus:bg-zinc-850 transition-colors"
                />
                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                  g
                </span>
              </div>
            </div>
          )}

          {/* Pricing Parameters (Supports BAJUS Live OR Custom User Price) */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 border-t border-slate-100 dark:border-zinc-800">
            <div className="flex flex-col">
              <div className="min-h-[2.5rem] flex flex-col justify-end mb-2">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-bold text-slate-800 dark:text-zinc-200 uppercase tracking-wider">
                    {isGold ? 'Gold' : 'Silver'} Rate / Vori
                  </span>
                  {rateSourceMode === 'custom' ? (
                    <button
                      type="button"
                      onClick={handleResetToBajus}
                      className="inline-flex items-center gap-1 text-[10px] font-semibold text-blue-600 dark:text-blue-400 hover:underline"
                      title="Reset to official BAJUS rate"
                    >
                      <RotateCcw className="w-2.5 h-2.5" />
                      BAJUS Rate
                    </button>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                      <Edit3 className="w-2.5 h-2.5" />
                      Editable
                    </span>
                  )}
                </div>
                <span className="text-[11px] text-slate-500 dark:text-zinc-400 font-normal">
                  প্রতি ভরি দর (৳{perGramCalculated.toLocaleString()}/গ্রাম)
                </span>
              </div>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-sm">
                  ৳
                </span>
                <input
                  type="number"
                  min="0"
                  value={pricePerVori}
                  onChange={e => handleCustomPriceChange(parseFloat(e.target.value) || 0)}
                  className="w-full h-11 pl-8 pr-20 rounded-xl bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-sm font-bold text-slate-900 dark:text-zinc-100 outline-none focus:border-blue-600 focus:bg-white dark:focus:bg-zinc-850 transition-colors"
                />
                <span
                  className={`absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] font-bold px-2 py-0.5 rounded-md ${
                    rateSourceMode === 'bajus'
                      ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400'
                      : rateSourceMode === 'spot'
                      ? 'bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-400'
                      : 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300'
                  }`}
                >
                  {rateSourceMode === 'bajus'
                    ? activeBajusEntry.label.split(' ')[0]
                    : rateSourceMode === 'spot'
                    ? 'Spot'
                    : 'Custom'}
                </span>
              </div>
            </div>

            <div className="flex flex-col">
              <div className="min-h-[2.5rem] flex flex-col justify-end mb-2">
                <span className="text-xs font-bold text-slate-800 dark:text-zinc-200 uppercase tracking-wider">
                  Making Charge / Vori
                </span>
                <span className="text-[11px] text-slate-500 dark:text-zinc-400 font-normal">
                  মজুরি — প্রতি ভরি (টাকা)
                </span>
              </div>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-sm">
                  ৳
                </span>
                <input
                  type="number"
                  min="0"
                  value={makingCharge}
                  onChange={e => setMakingCharge(parseFloat(e.target.value) || 0)}
                  className="w-full h-11 pl-8 pr-4 rounded-xl bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-sm font-semibold text-slate-900 dark:text-zinc-100 outline-none focus:border-blue-600 focus:bg-white dark:focus:bg-zinc-850 transition-colors"
                />
              </div>
              <div className="flex gap-1.5 mt-1.5 flex-wrap">
                <button
                  type="button"
                  onClick={() => setMakingCharge(0)}
                  className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-400 hover:bg-slate-200 dark:hover:bg-zinc-700"
                >
                  ৳0
                </button>
                <button
                  type="button"
                  onClick={() => setMakingCharge(isGold ? 3500 : 300)}
                  className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-400 hover:bg-slate-200 dark:hover:bg-zinc-700"
                >
                  ৳{isGold ? '3,500' : '300'}
                </button>
                <button
                  type="button"
                  onClick={() => setMakingCharge(sixPercentMaking)}
                  className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-400 hover:bg-slate-200 dark:hover:bg-zinc-700"
                  title="BAJUS minimum 6% making charge rule"
                >
                  6% (৳{sixPercentMaking.toLocaleString()})
                </button>
              </div>
            </div>

            <div className="flex flex-col">
              <div className="min-h-[2.5rem] flex flex-col justify-end mb-2">
                <span className="text-xs font-bold text-slate-800 dark:text-zinc-200 uppercase tracking-wider">
                  Government VAT
                </span>
                <span className="text-[11px] text-slate-500 dark:text-zinc-400 font-normal">
                  সরকারি ভ্যাট হার (%)
                </span>
              </div>
              <div className="relative">
                <input
                  type="number"
                  min="0"
                  value={vatPct}
                  onChange={e => setVatPct(parseFloat(e.target.value) || 0)}
                  className="w-full h-11 px-3.5 pr-9 rounded-xl bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-sm font-semibold text-slate-900 dark:text-zinc-100 outline-none focus:border-blue-600 focus:bg-white dark:focus:bg-zinc-850 transition-colors"
                />
                <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-xs">
                  %
                </span>
              </div>
              <div className="flex gap-1.5 mt-1.5">
                <button
                  type="button"
                  onClick={() => setVatPct(0)}
                  className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-400 hover:bg-slate-200 dark:hover:bg-zinc-700"
                >
                  0% (No VAT)
                </button>
                <button
                  type="button"
                  onClick={() => setVatPct(5)}
                  className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-400 hover:bg-slate-200 dark:hover:bg-zinc-700"
                >
                  5% (BD Standard)
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Results Banner */}
        <div
          className={`p-6 rounded-2xl border shadow-xs ${
            isGold
              ? 'bg-amber-50/60 dark:bg-amber-950/30 border-amber-300 dark:border-amber-800/60'
              : 'bg-slate-100/80 dark:bg-zinc-900 border-slate-300 dark:border-zinc-700'
          }`}
        >
          <div className="flex items-center justify-between flex-wrap gap-2">
            <span
              className={`text-xs font-bold uppercase tracking-wider ${
                isGold ? 'text-amber-800 dark:text-amber-400' : 'text-slate-700 dark:text-zinc-300'
              }`}
            >
              Total {isGold ? 'Gold' : 'Silver'} Buying Price (সর্বমোট ক্রয়মূল্য — ভ্যাট ও মজুরি সহ)
            </span>
            <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-white/80 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 border border-slate-200/80 dark:border-zinc-700">
              {rateSourceMode === 'bajus'
                ? `${activeBajusEntry.banglaLabel} (${marketData.effectiveDate})`
                : rateSourceMode === 'spot'
                ? 'Live Global Spot Rate'
                : 'Custom Price (নিজস্ব দর)'}
            </span>
          </div>

          <div className="mt-2 font-display font-extrabold text-3xl sm:text-4xl text-slate-900 dark:text-zinc-100">
            ৳{result.totalPrice.toLocaleString()}
          </div>
          <span className="text-xs text-slate-600 dark:text-zinc-400">
            মোট ওজন: {result.totalVori} ভরি ({result.vori} ভরি {result.ana} আনা {result.roti} রতি) ={' '}
            {result.totalGrams} গ্রাম
          </span>

          <div
            className={`mt-4 pt-4 border-t grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs ${
              isGold
                ? 'border-amber-200 dark:border-amber-900/50'
                : 'border-slate-200 dark:border-zinc-800'
            }`}
          >
            <div>
              <span className="text-slate-500">
                {isGold ? 'Gold Value (স্বর্ণের মূল্য):' : 'Silver Value (রুপার মূল্য):'}
              </span>
              <div className="font-bold text-slate-900 dark:text-zinc-100">
                ৳{result.goldPrice.toLocaleString()}
              </div>
            </div>
            <div>
              <span className="text-slate-500">Making Charge (মজুরি):</span>
              <div className="font-bold text-slate-900 dark:text-zinc-100">
                ৳{result.makingCharge.toLocaleString()}
              </div>
            </div>
            <div>
              <span className="text-slate-500">Govt VAT ({vatPct}%):</span>
              <div className="font-bold text-rose-600 dark:text-rose-400">
                ৳{result.vatAmount.toLocaleString()}
              </div>
            </div>
          </div>
        </div>
      </div>

      <CalculatorSEO
        formulaTitle="বাংলাদেশে প্রচলিত স্বর্ণ ও রুপার পরিমাপ এবং বাজুস (BAJUS) নির্দেশিকা"
        formulaDesc="বাংলাদেশ জুয়েলার্স অ্যাসোসিয়েশন (BAJUS) নির্ধারিত লাইভ বাজারদর অনুযায়ী ২২, ২১, ১৮ ক্যারেট ও সনাতন পদ্ধতির স্বর্ণ ও রুপার ভরি-আনা-রতি হিসাব।"
        howItWorks={[
          '১ ভরি (তোলা) = ১৬ আনা = ৯৬ রতি = ১১.৬৬৪ গ্রাম।',
          '১ আনা = ৬ রতি = ০.৭২৯ গ্রাম এবং ১ রতি = ০.১২১৫ গ্রাম।',
          'বাজুস লাইভ রেট: উপরের যেকোনো ক্যারেট কার্ডে ক্লিক করলে স্বয়ংক্রিয়ভাবে বাজুস নির্ধারিত প্রতি ভরি ও প্রতি গ্রাম দর সেট হয়ে যায়।',
          'কাস্টম দর: আপনি চাইলে "Rate / Vori" ঘরে নিজের পছন্দের যেকোনো দাম বসিয়ে সরাসরি হিসাব করতে পারেন।',
          'ফাইনাল বিল: মোট বিল = (স্বর্ণ/রুপার মূল্য + মেকিং চার্জ) + ৫% সরকারি ভ্যাট।',
        ]}
      />
    </CalculatorWrapper>
  );
};
