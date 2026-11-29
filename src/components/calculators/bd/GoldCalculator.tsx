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
import { AnimatedTaka, BullionVisual3D } from './BullionVisual3D';
import { RefreshCw, ExternalLink, RotateCcw, Globe, Sparkles, Edit3, Check } from 'lucide-react';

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
  const [lastSyncedTime, setLastSyncedTime] = useState<string>('Just now');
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
        if (rateSourceMode === 'bajus') {
          setPricePerVori(bdRes.value[metalType][selectedPurity].perVori);
        }
      }

      if (spotRes.status === 'fulfilled') {
        setSpotRates(spotRes.value);
      }

      setLastSyncedTime(
        new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      );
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
      <div className="space-y-5 sm:space-y-6">
        {/* Live Bangladesh Market Rate Board (Mobile-First + 3D Animated) */}
        <div
          className={`relative overflow-hidden p-3.5 sm:p-6 rounded-2xl border shadow-sm space-y-4 transition-colors ${
            isGold
              ? 'bg-gradient-to-br from-amber-50/50 via-white to-white dark:from-amber-950/20 dark:via-zinc-900 dark:to-zinc-900 border-amber-200/80 dark:border-amber-900/40'
              : 'bg-gradient-to-br from-slate-100/70 via-white to-white dark:from-zinc-800/40 dark:via-zinc-900 dark:to-zinc-900 border-slate-200 dark:border-zinc-800'
          }`}
        >
          {/* Board Header with 3D Bullion Icon + Live Pulse */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start sm:items-center gap-3 min-w-0">
              <BullionVisual3D metal={metalType} className="w-11 h-11 sm:w-12 sm:h-12" />

              <div className="min-w-0 flex-1">
                <div className="flex items-center flex-wrap gap-1.5 sm:gap-2">
                  <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-extrabold tracking-wider uppercase bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/25 whitespace-nowrap shrink-0">
                    <span className="relative flex h-2 w-2">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                    </span>
                    LIVE
                  </span>

                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 border border-slate-200 dark:border-zinc-700 whitespace-nowrap shrink-0">
                    {marketData.source}
                  </span>
                </div>

                <h3 className="font-display font-bold text-sm sm:text-base text-slate-900 dark:text-zinc-100 mt-1 leading-snug">
                  Bangladesh Market Price ({isGold ? 'স্বর্ণের লাইভ দর' : 'রুপার লাইভ দর'})
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-zinc-400 mt-0.5">
                  কার্যকর: <strong className="text-slate-700 dark:text-zinc-300">{marketData.effectiveDate}</strong> • সিঙ্ক: {lastSyncedTime}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={loadLiveMarketPrices}
                disabled={isRefreshing}
                className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-white dark:bg-zinc-800 hover:bg-slate-50 dark:hover:bg-zinc-750 border border-slate-200 dark:border-zinc-700 text-slate-700 dark:text-zinc-300 transition-colors shadow-2xs disabled:opacity-60 whitespace-nowrap"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
                <span>{isRefreshing ? 'Syncing...' : 'Refresh Live'}</span>
              </button>
              <a
                href={marketData.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold text-blue-600 dark:text-blue-400 bg-blue-50/70 dark:bg-blue-950/30 hover:bg-blue-100 dark:hover:bg-blue-950/50 border border-blue-200/70 dark:border-blue-900/40 transition-colors whitespace-nowrap shrink-0"
                title="Verify on official BAJUS website"
              >
                <span>BAJUS</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>

          {/* Single-Line Metal Switcher Tabs (Gold vs Silver) */}
          <div className="grid grid-cols-2 sm:inline-flex rounded-xl bg-slate-100 dark:bg-zinc-800/90 p-1 border border-slate-200/60 dark:border-zinc-700/60">
            <button
              type="button"
              onClick={() => handleSelectMetal('gold')}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 whitespace-nowrap ${
                isGold
                  ? 'bg-amber-500 text-white shadow-sm'
                  : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-200'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span>Gold (স্বর্ণ)</span>
            </button>
            <button
              type="button"
              onClick={() => handleSelectMetal('silver')}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 whitespace-nowrap ${
                !isGold
                  ? 'bg-slate-700 dark:bg-zinc-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-200'
              }`}
            >
              <span>Silver (রুপা)</span>
            </button>
          </div>

          {/* 3D Animated Purity Cards (1-Col Horizontal on Mobile, 2-Col Tablet, 4-Col Desktop) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3 perspective-stage">
            {PURITY_ORDER.map(purityKey => {
              const entry = currentMetalRates[purityKey];
              const isSelected = selectedPurity === purityKey && rateSourceMode === 'bajus';

              return (
                <button
                  key={purityKey}
                  type="button"
                  onClick={() => handleSelectPurity(purityKey)}
                  className={`bullion-card-3d relative overflow-hidden p-3.5 rounded-xl border text-left flex items-center justify-between sm:flex-col sm:items-stretch sm:justify-between gap-2 ${
                    isSelected
                      ? isGold
                        ? 'gold-card-active-3d bg-gradient-to-br from-amber-50 via-amber-50/70 to-white dark:from-amber-950/50 dark:via-amber-950/25 dark:to-zinc-900 border-amber-400 dark:border-amber-500'
                        : 'silver-card-active-3d bg-gradient-to-br from-slate-100 via-slate-50 to-white dark:from-zinc-800 dark:via-zinc-850 dark:to-zinc-900 border-slate-400 dark:border-zinc-500'
                      : 'bg-white/90 dark:bg-zinc-850/70 border-slate-200 dark:border-zinc-800 hover:border-slate-300 dark:hover:border-zinc-700'
                  }`}
                >
                  {/* Animated Diagonal Metallic Shimmer Sweep on Active Card */}
                  {isSelected && (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/45 dark:via-white/10 to-transparent animate-sheen"
                    />
                  )}

                  {/* Left on Mobile / Top on Desktop: Karat & Purity */}
                  <div className="min-w-0 relative z-10">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-zinc-100 truncate">
                        {entry.label}
                      </span>
                      {isSelected && (
                        <span
                          className={`inline-flex items-center justify-center w-4 h-4 rounded-full text-white shrink-0 ${
                            isGold ? 'bg-amber-500' : 'bg-slate-600 dark:bg-zinc-500'
                          }`}
                        >
                          <Check className="w-2.5 h-2.5 stroke-[3]" />
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-zinc-400 mt-0.5 truncate">
                      {entry.purityDesc} • {entry.banglaLabel}
                    </div>
                  </div>

                  {/* Right on Mobile / Bottom on Desktop: Price per Vori & Gram */}
                  <div className="text-right sm:text-left sm:mt-2 flex-shrink-0 relative z-10">
                    <div className="flex items-baseline justify-end sm:justify-start gap-1 whitespace-nowrap">
                      <AnimatedTaka
                        value={entry.perVori}
                        className="font-display font-extrabold text-base sm:text-lg text-slate-900 dark:text-zinc-100"
                      />
                      <span className="text-[10px] font-medium text-slate-500 dark:text-zinc-400">
                        /ভরি
                      </span>
                    </div>
                    <div className="text-[11px] font-medium text-slate-500 dark:text-zinc-400 whitespace-nowrap">
                      ৳{entry.perGram.toLocaleString()}/গ্রাম
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Clean Live Global Spot Mini-Dashboard */}
          {spotRates && (
            <div className="pt-3 border-t border-slate-200/70 dark:border-zinc-800 space-y-2.5">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-700 dark:text-zinc-300">
                  <Globe className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                  Live Global Spot Feed
                </span>

                <button
                  type="button"
                  onClick={handleApplySpotRate}
                  className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 hover:bg-blue-100 dark:hover:bg-blue-900/40 border border-blue-200/70 dark:border-blue-900/50 transition-colors whitespace-nowrap"
                >
                  Use Spot Eqv (৳
                  {Math.round(
                    (isGold ? spotRates.gold24kBdtPerGram : spotRates.silver24kBdtPerGram) *
                      activeBajusEntry.purityRatio *
                      GRAMS_PER_VORI
                  ).toLocaleString()}
                  /ভরি)
                </button>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div className="px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-zinc-850/80 border border-slate-200/70 dark:border-zinc-800">
                  <div className="text-[10px] text-slate-500 dark:text-zinc-400 font-medium truncate">
                    Gold (XAU)
                  </div>
                  <div className="text-xs font-bold text-slate-900 dark:text-zinc-100 tabular-nums truncate">
                    ${spotRates.xauUsdPerOz.toLocaleString()}/oz
                  </div>
                </div>
                <div className="px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-zinc-850/80 border border-slate-200/70 dark:border-zinc-800">
                  <div className="text-[10px] text-slate-500 dark:text-zinc-400 font-medium truncate">
                    Silver (XAG)
                  </div>
                  <div className="text-xs font-bold text-slate-900 dark:text-zinc-100 tabular-nums truncate">
                    ${spotRates.xagUsdPerOz.toLocaleString()}/oz
                  </div>
                </div>
                <div className="px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-zinc-850/80 border border-slate-200/70 dark:border-zinc-800">
                  <div className="text-[10px] text-slate-500 dark:text-zinc-400 font-medium truncate">
                    USD → BDT
                  </div>
                  <div className="text-xs font-bold text-slate-900 dark:text-zinc-100 tabular-nums truncate">
                    ৳{spotRates.usdToBdt}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Weight & Custom Price Controls Card */}
        <div className="p-4 sm:p-6 rounded-2xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 shadow-sm space-y-5">
          {/* Mode Switcher */}
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex rounded-xl bg-slate-100 dark:bg-zinc-800 p-1">
              <button
                type="button"
                onClick={() => setInputMode('vori')}
                className={`px-3 sm:px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap ${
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
                className={`px-3 sm:px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap ${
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
              className="px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 hover:bg-slate-200 dark:hover:bg-zinc-700 transition-colors whitespace-nowrap"
            >
              Save Calculation
            </button>
          </div>

          {/* Weight Inputs */}
          {inputMode === 'vori' ? (
            <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
              <div className="flex flex-col">
                <label className="min-h-[2.5rem] flex flex-col justify-end mb-2">
                  <span className="text-xs font-bold text-slate-800 dark:text-zinc-200 uppercase tracking-wider">
                    Vori (ভরি)
                  </span>
                  <span className="text-[10px] sm:text-[11px] text-slate-500 dark:text-zinc-400 font-normal truncate">
                    ১ ভরি = ১৬ আনা
                  </span>
                </label>
                <input
                  type="number"
                  min="0"
                  value={vori}
                  onChange={e => setVori(parseFloat(e.target.value) || 0)}
                  className="w-full h-11 px-3 rounded-xl bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-sm font-bold text-slate-900 dark:text-zinc-100 outline-none focus:border-blue-600 focus:bg-white dark:focus:bg-zinc-850 transition-colors"
                />
              </div>

              <div className="flex flex-col">
                <label className="min-h-[2.5rem] flex flex-col justify-end mb-2">
                  <span className="text-xs font-bold text-slate-800 dark:text-zinc-200 uppercase tracking-wider">
                    Ana (আনা)
                  </span>
                  <span className="text-[10px] sm:text-[11px] text-slate-500 dark:text-zinc-400 font-normal truncate">
                    ১/১৬ ভরি (০–১৫)
                  </span>
                </label>
                <input
                  type="number"
                  min="0"
                  max="15"
                  value={ana}
                  onChange={e => setAna(parseFloat(e.target.value) || 0)}
                  className="w-full h-11 px-3 rounded-xl bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-sm font-bold text-slate-900 dark:text-zinc-100 outline-none focus:border-blue-600 focus:bg-white dark:focus:bg-zinc-850 transition-colors"
                />
              </div>

              <div className="flex flex-col">
                <label className="min-h-[2.5rem] flex flex-col justify-end mb-2">
                  <span className="text-xs font-bold text-slate-800 dark:text-zinc-200 uppercase tracking-wider">
                    Roti (রতি)
                  </span>
                  <span className="text-[10px] sm:text-[11px] text-slate-500 dark:text-zinc-400 font-normal truncate">
                    ১/৬ আনা (০–৫)
                  </span>
                </label>
                <input
                  type="number"
                  min="0"
                  max="5"
                  value={roti}
                  onChange={e => setRoti(parseFloat(e.target.value) || 0)}
                  className="w-full h-11 px-3 rounded-xl bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-sm font-bold text-slate-900 dark:text-zinc-100 outline-none focus:border-blue-600 focus:bg-white dark:focus:bg-zinc-850 transition-colors"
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
                      className="inline-flex items-center gap-1 text-[10px] font-semibold text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap"
                      title="Reset to official BAJUS rate"
                    >
                      <RotateCcw className="w-2.5 h-2.5" />
                      BAJUS Rate
                    </button>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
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
                  className={`absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] font-bold px-2 py-0.5 rounded-md whitespace-nowrap ${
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

        {/* 3D Metallic Animated Results Banner */}
        <div
          className={`relative overflow-hidden p-5 sm:p-6 rounded-2xl border shadow-sm ${
            isGold
              ? 'gold-card-active-3d bg-gradient-to-br from-amber-50/90 via-amber-50/40 to-white dark:from-amber-950/40 dark:via-amber-950/20 dark:to-zinc-900 border-amber-300 dark:border-amber-800/60'
              : 'silver-card-active-3d bg-gradient-to-br from-slate-100 via-slate-50 to-white dark:from-zinc-800/70 dark:via-zinc-900 dark:to-zinc-900 border-slate-300 dark:border-zinc-700'
          }`}
        >
          <div className="flex items-center justify-between flex-wrap gap-2">
            <span
              className={`text-xs font-bold uppercase tracking-wider ${
                isGold ? 'text-amber-800 dark:text-amber-400' : 'text-slate-700 dark:text-zinc-300'
              }`}
            >
              Total {isGold ? 'Gold' : 'Silver'} Buying Price (সর্বমোট মূল্য)
            </span>
            <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-white/90 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 border border-slate-200/80 dark:border-zinc-700 whitespace-nowrap">
              {rateSourceMode === 'bajus'
                ? `${activeBajusEntry.banglaLabel} (${marketData.effectiveDate})`
                : rateSourceMode === 'spot'
                ? 'Live Global Spot Rate'
                : 'Custom Price (নিজস্ব দর)'}
            </span>
          </div>

          <div className="mt-2.5 font-display font-extrabold text-3xl sm:text-4xl text-slate-900 dark:text-zinc-100">
            <AnimatedTaka value={result.totalPrice} />
          </div>
          <span className="text-xs text-slate-600 dark:text-zinc-400 block mt-1">
            মোট ওজন: {result.totalVori} ভরি ({result.vori} ভরি {result.ana} আনা {result.roti} রতি) ={' '}
            {result.totalGrams} গ্রাম
          </span>

          <div
            className={`mt-4 pt-4 border-t grid grid-cols-3 gap-2 sm:gap-3 text-xs ${
              isGold
                ? 'border-amber-200/80 dark:border-amber-900/50'
                : 'border-slate-200 dark:border-zinc-800'
            }`}
          >
            <div>
              <span className="text-[11px] text-slate-500 block">
                {isGold ? 'স্বর্ণের মূল্য' : 'রুপার মূল্য'}
              </span>
              <AnimatedTaka
                value={result.goldPrice}
                className="font-bold text-sm sm:text-base text-slate-900 dark:text-zinc-100"
              />
            </div>
            <div>
              <span className="text-[11px] text-slate-500 block">মজুরি (Making)</span>
              <AnimatedTaka
                value={result.makingCharge}
                className="font-bold text-sm sm:text-base text-slate-900 dark:text-zinc-100"
              />
            </div>
            <div>
              <span className="text-[11px] text-slate-500 block">ভ্যাট ({vatPct}%)</span>
              <AnimatedTaka
                value={result.vatAmount}
                className="font-bold text-sm sm:text-base text-rose-600 dark:text-rose-400"
              />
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
