import React from 'react';
import { useTheme } from '../../context/ThemeContext';
import { useHistory } from '../../context/HistoryContext';
import { useCurrency, CurrencyCode } from '../../context/CurrencyContext';
import { Calculator, Sun, Moon, Search, History, Menu, Coins } from 'lucide-react';

interface HeaderProps {
  onOpenSearch: () => void;
  onOpenHistory: () => void;
  onNavigateHome: () => void;
  onToggleMobileMenu: () => void;
  isSidebarCollapsed?: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  onOpenSearch,
  onOpenHistory,
  onNavigateHome,
  onToggleMobileMenu,
  isSidebarCollapsed = false,
}) => {
  const { theme, toggleTheme } = useTheme();
  const { history } = useHistory();
  const { currency, currencies, setCurrencyCode } = useCurrency();

  return (
    <header className="sticky top-0 z-40 w-full bg-white/95 dark:bg-zinc-950/90 backdrop-blur-md border-b border-slate-200 dark:border-zinc-800 transition-colors">
      <div className="w-full h-14 sm:h-16 flex items-center justify-between">
        {/* Left: Brand Logo (Aligned pixel-perfectly with Sidebar) */}
        <div
          className={`flex items-center h-full ${
            isSidebarCollapsed ? 'lg:w-16' : 'lg:w-80'
          } lg:border-r border-slate-200 dark:border-zinc-800/80 transition-[width] duration-200 px-2 sm:px-4 lg:px-4 flex-shrink-0`}
        >
          {/* Mobile Menu Button */}
          <button
            onClick={onToggleMobileMenu}
            className="lg:hidden p-1.5 sm:p-2 -ml-0.5 mr-0.5 sm:mr-1 rounded-lg text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100 hover:bg-slate-100 dark:hover:bg-zinc-800 active:scale-95 transition-all"
            aria-label="Open menu"
          >
            <Menu className="w-5 h-5" />
          </button>

          {/* Logo Button */}
          <button
            onClick={onNavigateHome}
            className={`group flex items-center gap-2 sm:gap-2.5 font-display text-base sm:text-lg font-bold tracking-tight text-slate-900 dark:text-zinc-100 focus:outline-none transition-all active:scale-95 ${
              isSidebarCollapsed
                ? 'lg:mx-auto'
                : 'px-1.5 sm:px-3 py-1 sm:py-1.5 rounded-xl hover:bg-slate-100/70 dark:hover:bg-zinc-850/70'
            }`}
            title="CalcHub Home"
          >
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-blue-600 flex items-center justify-center text-white shadow-sm shadow-blue-600/25 flex-shrink-0 group-hover:scale-105 group-hover:rotate-6 transition-transform duration-200">
              <Calculator className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </div>
            <span className={`${isSidebarCollapsed ? 'lg:hidden' : ''} truncate`}>
              CalcHub
            </span>
          </button>
        </div>

        {/* Center & Right Navigation Container */}
        <div className="min-w-0 flex-1 flex items-center justify-between gap-2 sm:gap-4 px-2 sm:px-6 lg:px-8 h-full">
          {/* Center: Search Bar (Desktop) */}
          <button
            onClick={onOpenSearch}
            className="group hidden sm:flex items-center gap-3 px-3.5 py-1.5 rounded-xl bg-slate-100/90 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-200 hover:border-blue-400/60 dark:hover:border-blue-600/50 hover:bg-white dark:hover:bg-zinc-850 hover:shadow-xs active:scale-[0.98] transition-all w-64 text-xs"
          >
            <Search className="w-3.5 h-3.5 text-slate-400 dark:text-zinc-400 group-hover:text-blue-500 transition-colors" />
            <span className="flex-1 text-left">Search calculators...</span>
            <kbd className="px-1.5 py-0.5 text-[10px] rounded bg-white dark:bg-zinc-800 border border-slate-200/80 dark:border-zinc-700 font-mono text-slate-500 dark:text-zinc-400 group-hover:border-blue-300 dark:group-hover:border-blue-800 transition-colors">
              Ctrl+K
            </kbd>
          </button>

          {/* Right: Actions */}
          <div className="flex items-center gap-1 sm:gap-2 ml-auto min-w-0">
            {/* Global Currency Selector */}
            <div className="relative flex items-center flex-shrink-0">
              <Coins className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-blue-600 dark:text-blue-400 absolute left-2 sm:left-2.5 pointer-events-none" />
              <select
                value={currency.code}
                onChange={e => setCurrencyCode(e.target.value as CurrencyCode)}
                aria-label="Global Currency"
                title="Select global currency for all calculators"
                className="pl-6 sm:pl-7 pr-1 sm:pr-2 py-1 sm:py-1.5 rounded-xl bg-slate-100/90 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 hover:border-blue-400/60 dark:hover:border-blue-600/50 text-[11px] sm:text-xs font-semibold text-slate-700 dark:text-zinc-200 cursor-pointer outline-none transition-all max-w-[84px] sm:max-w-none"
              >
                {currencies.map(c => (
                  <option key={c.code} value={c.code}>
                    {c.symbol} {c.code}
                  </option>
                ))}
              </select>
            </div>

            <button
              onClick={onOpenSearch}
              className="sm:hidden p-1.5 rounded-lg text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100 hover:bg-slate-100 dark:hover:bg-zinc-800 active:scale-95 transition-all flex-shrink-0"
              title="Search"
            >
              <Search className="w-4 h-4" />
            </button>

            <button
              onClick={onOpenHistory}
              className="group flex items-center gap-1 sm:gap-1.5 px-1.5 sm:px-2.5 py-1.5 rounded-xl text-xs font-medium text-slate-700 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800 active:scale-95 transition-all flex-shrink-0"
              title="History"
            >
              <History className="w-4 h-4 text-slate-500 dark:text-zinc-400 group-hover:-rotate-12 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-transform" />
              <span className="hidden md:inline">History</span>
              {history.length > 0 && (
                <span className="px-1.5 py-0.2 text-[10px] font-bold rounded-full bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 border border-blue-200/70 dark:border-blue-900/50 tabular-nums">
                  {history.length}
                </span>
              )}
            </button>

            <button
              onClick={toggleTheme}
              className="group p-1.5 sm:p-2 rounded-xl text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100 hover:bg-slate-100 dark:hover:bg-zinc-800 active:scale-90 transition-all flex-shrink-0"
              title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} mode`}
              aria-label={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} mode`}
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4 text-amber-400 group-hover:rotate-45 transition-transform duration-300" />
              ) : (
                <Moon className="w-4 h-4 text-blue-600 group-hover:-rotate-12 transition-transform duration-300" />
              )}
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};
