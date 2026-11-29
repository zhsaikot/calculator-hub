import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { CalculationHistoryItem } from '../lib/calculators/types';
import { recalculateChainedBasicHistory } from '../lib/calculators/basic';
import { CheckCircle2 } from 'lucide-react';

interface HistoryContextType {
  history: CalculationHistoryItem[];
  addHistory: (item: Omit<CalculationHistoryItem, 'id' | 'timestamp'>) => void;
  clearHistory: () => void;
  removeHistoryItem: (id: string) => void;
  updateHistoryItem: (id: string, updates: Partial<CalculationHistoryItem>) => void;
}

const HistoryContext = createContext<HistoryContextType | undefined>(undefined);

export const HistoryProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [history, setHistory] = useState<CalculationHistoryItem[]>(() => {
    try {
      const saved = localStorage.getItem('calchub_history');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem('calchub_history', JSON.stringify(history.slice(0, 50)));
    } catch (e) {
      console.warn('Failed to save calculation history:', e);
    }
  }, [history]);

  const showSaveToast = (label: string) => {
    setToastMessage(label);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMessage(null), 2200);
  };

  const addHistory = (item: Omit<CalculationHistoryItem, 'id' | 'timestamp'>) => {
    const newItem: CalculationHistoryItem = {
      ...item,
      id: Math.random().toString(36).substring(2, 9),
      timestamp: Date.now(),
    };
    setHistory(prev => [newItem, ...prev.filter(h => h.summary !== newItem.summary).slice(0, 49)]);

    // Provide instant confirmation feedback for manual Save actions across tools
    if (item.calculatorId !== 'basic' && item.calculatorId !== 'scientific') {
      showSaveToast(`Saved ${item.calculatorTitle} to History`);
    }
  };

  const clearHistory = () => setHistory([]);

  const removeHistoryItem = (id: string) => {
    setHistory(prev => prev.filter(item => item.id !== id));
  };

  const updateHistoryItem = (id: string, updates: Partial<CalculationHistoryItem>) => {
    setHistory(prev => {
      const target = prev.find(item => item.id === id);
      if (!target) return prev;

      if (target.calculatorId === 'basic' && updates.summary !== undefined) {
        return recalculateChainedBasicHistory(
          prev,
          id,
          updates.summary,
          updates.result,
          updates.note
        );
      }

      return prev.map(item => (item.id === id ? { ...item, ...updates } : item));
    });
  };

  return (
    <HistoryContext.Provider
      value={{ history, addHistory, clearHistory, removeHistoryItem, updateHistoryItem }}
    >
      {children}

      {/* Floating Save Confirmation Toast */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-xs font-semibold shadow-xl border border-slate-700 dark:border-zinc-300 animate-toast-in pointer-events-none"
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-400 dark:text-emerald-600 flex-shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}
    </HistoryContext.Provider>
  );
};

export const useHistory = () => {
  const context = useContext(HistoryContext);
  if (!context) throw new Error('useHistory must be used within HistoryProvider');
  return context;
};
