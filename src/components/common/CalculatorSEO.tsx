import React, { useState } from 'react';
import { GlassCard } from './GlassCard';
import { HelpCircle, BookOpen, ChevronDown, Copy, Check } from 'lucide-react';

interface FaqItem {
  question: string;
  answer: string;
}

interface CalculatorSEOProps {
  formulaTitle: string;
  formulaDesc: string;
  formulaMath?: string;
  howItWorks: string[];
  faqs?: FaqItem[];
}

export const CalculatorSEO: React.FC<CalculatorSEOProps> = ({
  formulaTitle,
  formulaDesc,
  formulaMath,
  howItWorks,
  faqs,
}) => {
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const [copiedFormula, setCopiedFormula] = useState(false);

  const handleCopyFormula = async () => {
    if (!formulaMath) return;
    try {
      await navigator.clipboard.writeText(formulaMath);
      setCopiedFormula(true);
      setTimeout(() => setCopiedFormula(false), 1800);
    } catch {
      // Ignore clipboard fallback
    }
  };

  return (
    <div className="mt-8 space-y-6">
      {/* Formula & Explanation */}
      <GlassCard className="p-4 sm:p-6 md:p-8">
        <div className="flex items-center gap-2 mb-3">
          <div className="p-1.5 rounded-lg bg-blue-500/10 text-blue-500">
            <BookOpen className="w-4 h-4" />
          </div>
          <h2 className="font-display font-semibold text-lg text-slate-900 dark:text-zinc-100">
            {formulaTitle}
          </h2>
        </div>

        <p className="text-xs sm:text-sm leading-relaxed text-slate-600 dark:text-zinc-400 mb-4">
          {formulaDesc}
        </p>

        {formulaMath && (
          <div className="group relative p-3.5 my-3 rounded-xl bg-slate-100/90 dark:bg-zinc-800/60 border border-slate-200 dark:border-zinc-800 hover:border-blue-400/50 dark:hover:border-blue-700/50 transition-colors font-mono text-xs sm:text-sm text-slate-800 dark:text-zinc-200 overflow-x-auto text-center font-medium">
            <span>{formulaMath}</span>
            <button
              type="button"
              onClick={handleCopyFormula}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg bg-white/90 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 text-slate-500 hover:text-blue-600 dark:hover:text-blue-400 opacity-0 group-hover:opacity-100 transition-all shadow-2xs"
              title="Copy formula"
              aria-label="Copy formula"
            >
              {copiedFormula ? (
                <Check className="w-3.5 h-3.5 text-emerald-500" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
            </button>
          </div>
        )}

        <div className="mt-4">
          <h3 className="font-semibold text-xs uppercase tracking-wider text-slate-500 dark:text-zinc-500 mb-2.5">
            How It Works
          </h3>
          <ul className="space-y-2">
            {howItWorks.map((step, idx) => (
              <li
                key={idx}
                className="group flex items-start gap-2.5 text-xs sm:text-sm text-slate-700 dark:text-zinc-300 p-1.5 -mx-1.5 rounded-lg hover:bg-slate-50 dark:hover:bg-zinc-800/40 transition-colors"
              >
                <span className="flex-shrink-0 w-5 h-5 rounded-full bg-slate-200/80 dark:bg-zinc-800 group-hover:bg-blue-600 group-hover:text-white text-slate-700 dark:text-zinc-300 text-[10px] font-bold flex items-center justify-center mt-0.5 transition-colors">
                  {idx + 1}
                </span>
                <span className="leading-relaxed">{step}</span>
              </li>
            ))}
          </ul>
        </div>
      </GlassCard>

      {/* Interactive Accordion Frequently Asked Questions */}
      {faqs && faqs.length > 0 && (
        <GlassCard className="p-4 sm:p-6 md:p-8">
          <div className="flex items-center gap-2 mb-4">
            <div className="p-1.5 rounded-lg bg-blue-500/10 text-blue-500">
              <HelpCircle className="w-4 h-4" />
            </div>
            <h2 className="font-display font-semibold text-lg text-slate-900 dark:text-zinc-100">
              Frequently Asked Questions
            </h2>
          </div>

          <div className="divide-y divide-slate-200 dark:divide-zinc-800">
            {faqs.map((faq, i) => {
              const isOpen = openFaqIndex === i;
              return (
                <div key={i} className="py-1 first:pt-0 last:pb-0">
                  <button
                    type="button"
                    onClick={() => setOpenFaqIndex(isOpen ? null : i)}
                    className="w-full py-2.5 flex items-center justify-between gap-3 text-left group"
                    aria-expanded={isOpen}
                  >
                    <h3 className="font-semibold text-xs sm:text-sm text-slate-900 dark:text-zinc-100 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                      {faq.question}
                    </h3>
                    <ChevronDown
                      className={`w-4 h-4 flex-shrink-0 text-slate-400 group-hover:text-blue-500 transition-transform duration-200 ${
                        isOpen ? 'rotate-180 text-blue-500' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <p className="pb-3 text-xs sm:text-sm leading-relaxed text-slate-600 dark:text-zinc-400 animate-fade-up">
                      {faq.answer}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </GlassCard>
      )}
    </div>
  );
};
