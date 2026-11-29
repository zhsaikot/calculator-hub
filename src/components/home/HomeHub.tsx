import React, { useState } from 'react';
import { CALCULATORS_REGISTRY } from '../../lib/calculators/registry';
import { CalculatorId } from '../../lib/calculators/types';
import { GlassCard } from '../common/GlassCard';
import { BdFlagIcon } from '../common/BdFlagIcon';
import {
  Calculator,
  Atom,
  Cake,
  Activity,
  Receipt,
  TrendingUp,
  Landmark,
  Coins,
  Tag,
  Percent,
  ArrowLeftRight,
  ArrowRight,
  Search,
  Globe,
  GraduationCap,
  Briefcase,
  Smartphone,
  MapPin,
  FileSpreadsheet,
  ShieldCheck,
  Sparkles,
  X,
  LucideIcon,
} from 'lucide-react';

const ICON_MAP: Record<string, LucideIcon> = {
  Calculator,
  Atom,
  Cake,
  Activity,
  Receipt,
  TrendingUp,
  Landmark,
  Coins,
  Tag,
  Percent,
  ArrowLeftRight,
  GraduationCap,
  Briefcase,
  Smartphone,
  MapPin,
  FileSpreadsheet,
  ShieldCheck,
  Sparkles,
};

interface HomeHubProps {
  onSelectCalculator: (id: CalculatorId) => void;
}

export const HomeHub: React.FC<HomeHubProps> = ({ onSelectCalculator }) => {
  const [activeCategory, setActiveCategory] = useState<'All' | 'Basic' | 'International' | 'Bangladesh'>('All');
  const [searchFilter, setSearchFilter] = useState('');

  const filtered = CALCULATORS_REGISTRY.filter(calc => {
    const matchesCat = activeCategory === 'All' || calc.category === activeCategory;
    const q = searchFilter.toLowerCase().trim();
    const matchesQuery =
      !q ||
      calc.title.toLowerCase().includes(q) ||
      calc.shortDesc.toLowerCase().includes(q) ||
      (calc.keywords && calc.keywords.some(k => k.toLowerCase().includes(q)));
    return matchesCat && matchesQuery;
  });

  const categoryCounts = {
    All: CALCULATORS_REGISTRY.length,
    Basic: CALCULATORS_REGISTRY.filter(c => c.category === 'Basic').length,
    International: CALCULATORS_REGISTRY.filter(c => c.category === 'International').length,
    Bangladesh: CALCULATORS_REGISTRY.filter(c => c.category === 'Bangladesh').length,
  };

  const categories: {
    id: 'All' | 'Basic' | 'International' | 'Bangladesh';
    label: string;
    icon?: React.ReactNode;
  }[] = [
    { id: 'All', label: 'All Tools (সকল টুল)' },
    {
      id: 'Basic',
      label: 'Basic Calculators',
      icon: <Calculator className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />,
    },
    {
      id: 'International',
      label: 'International Tools',
      icon: <Globe className="w-3.5 h-3.5 text-indigo-500 dark:text-indigo-400" />,
    },
    {
      id: 'Bangladesh',
      label: 'Bangladeshi Tools',
      icon: <BdFlagIcon className="w-4 h-2.5" />,
    },
  ];

  return (
    <div className="space-y-8 sm:space-y-10">
      {/* Interactive Hero Section */}
      <section className="text-center py-5 sm:py-10 px-2 sm:px-4 max-w-3xl mx-auto">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-100/90 dark:bg-zinc-800/80 border border-slate-200 dark:border-zinc-700/60 text-xs font-medium text-slate-700 dark:text-zinc-300 mb-4 shadow-2xs">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
          </span>
          <span>18 Precision Online Calculators • 100% Private</span>
        </div>

        <h1 className="font-display font-extrabold text-3xl sm:text-4xl md:text-5xl tracking-tight text-slate-900 dark:text-zinc-100 leading-tight">
          Fast, Accurate Tools for Everyday Math & Finance
        </h1>

        <p className="mt-3.5 text-sm sm:text-base text-slate-600 dark:text-zinc-400 max-w-xl mx-auto leading-relaxed">
          From Bangladeshi Govt Pay Scale, SSC/HSC GPA & MFS comparison to loan schedules, tax breakdowns, and unit conversions. Ad-free, private, and instant.
        </p>

        {/* Interactive Search Input */}
        <div className="mt-6 max-w-md mx-auto relative group">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-zinc-400 group-focus-within:text-blue-600 transition-colors" />
          <input
            type="text"
            placeholder="Search tools, formulas, or বাংলা নাম (e.g. gpa, বিকাশ)..."
            value={searchFilter}
            onChange={e => setSearchFilter(e.target.value)}
            className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-sm text-slate-900 dark:text-zinc-100 outline-none shadow-sm hover:border-slate-300 dark:hover:border-zinc-700 transition-all"
          />
          {searchFilter && (
            <button
              type="button"
              onClick={() => setSearchFilter('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-zinc-200 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors"
              aria-label="Clear search"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </section>

      {/* Interactive Category Filter Tabs */}
      <div className="flex items-center justify-center gap-2 flex-wrap">
        {categories.map(cat => {
          const isActive = activeCategory === cat.id;
          return (
            <button
              key={cat.id}
              onClick={() => setActiveCategory(cat.id)}
              className={`group inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-medium transition-all active:scale-95 ${
                isActive
                  ? 'bg-slate-900 text-white dark:bg-zinc-800 dark:text-zinc-100 font-semibold shadow-sm border border-slate-900 dark:border-zinc-700'
                  : 'bg-white/60 dark:bg-zinc-900/60 border border-slate-200/80 dark:border-zinc-800 text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100 hover:border-slate-300 dark:hover:border-zinc-700 hover:bg-white dark:hover:bg-zinc-850'
              }`}
            >
              {cat.icon && (
                <span className="group-hover:scale-110 transition-transform duration-150">
                  {cat.icon}
                </span>
              )}
              <span>{cat.label}</span>
              <span
                className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono tabular-nums ${
                  isActive
                    ? 'bg-white/15 text-white dark:bg-zinc-700 dark:text-zinc-200'
                    : 'bg-slate-100 dark:bg-zinc-800 text-slate-500 dark:text-zinc-400'
                }`}
              >
                {categoryCounts[cat.id]}
              </span>
            </button>
          );
        })}
      </div>

      {/* Interactive Calculator Grid */}
      <section>
        {filtered.length === 0 ? (
          <div className="text-center py-12 px-4 rounded-2xl border border-dashed border-slate-200 dark:border-zinc-800 bg-white/50 dark:bg-zinc-900/40 animate-fade-up">
            <p className="text-sm font-semibold text-slate-700 dark:text-zinc-300">
              No calculators matched "{searchFilter}"
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchFilter('');
                setActiveCategory('All');
              }}
              className="mt-3 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700 transition-colors"
            >
              Show All Tools
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((calc, index) => {
              const Icon = ICON_MAP[calc.icon] || Calculator;

              return (
                <GlassCard
                  key={calc.id}
                  hoverEffect
                  className="p-5 cursor-pointer flex flex-col justify-between group animate-fade-up"
                >
                  <div
                    onClick={() => onSelectCalculator(calc.id)}
                    style={{ animationDelay: `${Math.min(index * 20, 180)}ms` }}
                    className="relative z-10"
                  >
                    <div className="flex items-center justify-between mb-3.5">
                      <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 flex items-center justify-center text-blue-600 dark:text-blue-400 group-hover:bg-blue-600 group-hover:text-white group-hover:border-blue-600 group-hover:scale-110 group-hover:-rotate-3 group-hover:shadow-md group-hover:shadow-blue-500/25 transition-all duration-200">
                        <Icon className="w-4.5 h-4.5" />
                      </div>
                      {calc.badge && (
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-400 border border-slate-200 dark:border-zinc-700 group-hover:border-blue-200 dark:group-hover:border-blue-800 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                          {calc.badge}
                        </span>
                      )}
                    </div>

                    <h3 className="font-display font-semibold text-base text-slate-900 dark:text-zinc-100 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                      {calc.title}
                    </h3>
                    <p className="mt-1.5 text-xs text-slate-600 dark:text-zinc-400 leading-relaxed line-clamp-2">
                      {calc.shortDesc}
                    </p>
                  </div>

                  <div
                    onClick={() => onSelectCalculator(calc.id)}
                    className="relative z-10 mt-4 pt-3 border-t border-slate-100 dark:border-zinc-800/80 flex items-center justify-between text-xs text-slate-500 dark:text-zinc-400 group-hover:text-blue-600 dark:group-hover:text-blue-400 font-semibold transition-colors"
                  >
                    <span>Open tool</span>
                    <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1.5 transition-transform duration-200" />
                  </div>
                </GlassCard>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
