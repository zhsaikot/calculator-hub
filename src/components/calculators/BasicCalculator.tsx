import React, { useEffect, useRef, useState } from 'react';
import { CalculatorWrapper } from '../common/CalculatorWrapper';
import { CalculatorSEO } from '../common/CalculatorSEO';
import { CalculatorLiveHistory } from '../common/CalculatorLiveHistory';
import { useHistory } from '../../context/HistoryContext';
import {
  BasicCalcState,
  BasicOperator,
  applyBasicAction,
  applyBasicDigit,
  applyBasicOperator,
  createInitialBasicState,
} from '../../lib/calculators/basic';

interface BasicCalculatorProps {
  onBack: () => void;
  onShare: () => void;
}

const STORAGE_KEY = 'calchub_basic_state';

export const BasicCalculator: React.FC<BasicCalculatorProps> = ({ onBack, onShare }) => {
  const { history, addHistory } = useHistory();

  const [calcState, setCalcState] = useState<BasicCalcState>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as BasicCalcState;
        if (parsed && typeof parsed.current === 'string') {
          return { ...createInitialBasicState(), ...parsed };
        }
      }
    } catch {
      // Ignore storage errors
    }
    return createInitialBasicState();
  });

  // Always keep a ref to latest state so keyboard listener & async calls never see stale closures
  const stateRef = useRef<BasicCalcState>(calcState);
  stateRef.current = calcState;

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(calcState));
    } catch {
      // Ignore storage errors
    }
  }, [calcState]);

  const latestBasicResult = history.find(h => h.calculatorId === 'basic')?.result;

  const commitTransition = (
    nextState: BasicCalcState,
    recordedItem?: { summary: string; result: string }
  ) => {
    stateRef.current = nextState;
    setCalcState(nextState);
    if (recordedItem) {
      addHistory({
        calculatorId: 'basic',
        calculatorTitle: 'Basic Calculator',
        summary: recordedItem.summary,
        result: recordedItem.result,
      });
    }
  };

  const handleDigit = (val: string, e?: React.MouseEvent<HTMLButtonElement>) => {
    e?.currentTarget.blur();
    const next = applyBasicDigit(stateRef.current, val);
    commitTransition(next);
  };

  const handleOperator = (nextOp: BasicOperator, e?: React.MouseEvent<HTMLButtonElement>) => {
    e?.currentTarget.blur();
    const { nextState, recordedItem } = applyBasicOperator(stateRef.current, nextOp);
    commitTransition(nextState, recordedItem);
  };

  const handleAction = (
    action: 'AC' | '+/-' | '%' | '=' | 'BACKSPACE',
    e?: React.MouseEvent<HTMLButtonElement>
  ) => {
    e?.currentTarget.blur();
    const { nextState, recordedItem } = applyBasicAction(stateRef.current, action);
    commitTransition(nextState, recordedItem);
  };

  const handleLoadValue = (rawVal: string) => {
    const cleanVal = rawVal.replace(/,/g, '').trim();
    const s = stateRef.current;
    if (s.op && s.newNum) {
      // User already pressed an operator (e.g. "100 +") -> insert as second operand
      commitTransition({
        ...s,
        current: cleanVal,
        newNum: false,
      });
    } else {
      // Start fresh calculation with this value as the base operand
      commitTransition({
        ...createInitialBasicState(),
        current: cleanVal,
        newNum: true,
      });
    }
  };

  // Keyboard support (ignore inputs/selects; preventDefault so Enter never triggers focused buttons)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      if ('0123456789.'.includes(e.key)) {
        e.preventDefault();
        const next = applyBasicDigit(stateRef.current, e.key);
        commitTransition(next);
      } else if (['+', '-', '*', '/'].includes(e.key)) {
        e.preventDefault();
        const { nextState, recordedItem } = applyBasicOperator(
          stateRef.current,
          e.key as BasicOperator
        );
        commitTransition(nextState, recordedItem);
      } else if (e.key === 'Enter' || e.key === '=') {
        e.preventDefault();
        const { nextState, recordedItem } = applyBasicAction(stateRef.current, '=');
        commitTransition(nextState, recordedItem);
      } else if (e.key === 'Escape' || e.key === 'Delete') {
        e.preventDefault();
        const { nextState } = applyBasicAction(stateRef.current, 'AC');
        commitTransition(nextState);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        const { nextState } = applyBasicAction(stateRef.current, 'BACKSPACE');
        commitTransition(nextState);
      } else if (e.key === '%') {
        e.preventDefault();
        const { nextState } = applyBasicAction(stateRef.current, '%');
        commitTransition(nextState);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <CalculatorWrapper
      title="Basic Calculator"
      subtitle="Standard arithmetic calculations with precision float formatting"
      onBack={onBack}
      onShare={onShare}
    >
      {/* Side-by-Side Container: Keypad on Left, Live History on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start max-w-4xl mx-auto">
        {/* Left Column: Calculator Keypad & Display */}
        <div className="lg:col-span-6 w-full max-w-xs sm:max-w-sm mx-auto lg:mx-0 lg:ml-auto">
          {/* Display */}
          <div className="p-4 rounded-2xl bg-slate-100 dark:bg-zinc-850 border border-slate-200 dark:border-zinc-800 text-right mb-4 min-h-[96px] flex flex-col justify-between shadow-xs">
            <div className="flex items-center justify-between gap-2 min-h-[20px]">
              {latestBasicResult && calcState.current !== latestBasicResult ? (
                <button
                  type="button"
                  onClick={e => {
                    e.currentTarget.blur();
                    handleLoadValue(latestBasicResult);
                  }}
                  className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 border border-blue-200/80 dark:border-blue-900/50 hover:bg-blue-100 dark:hover:bg-blue-900/50 transition-colors whitespace-nowrap"
                  title="Continue calculating from last answer"
                >
                  Ans: {latestBasicResult}
                </button>
              ) : (
                <span />
              )}
              <div className="text-xs text-slate-400 font-mono truncate">{calcState.expr}</div>
            </div>

            <div
              key={calcState.expr.endsWith('=') ? `res-${calcState.expr}-${calcState.current}` : 'live'}
              className={`text-3xl font-display font-extrabold tracking-tight text-slate-900 dark:text-zinc-100 overflow-x-auto tabular-nums mt-1 ${
                calcState.expr.endsWith('=') && calcState.newNum ? 'animate-pop-in' : ''
              }`}
            >
              {calcState.current}
            </div>
          </div>

          {/* Keypad */}
          <div className="grid grid-cols-4 gap-2.5">
            <button type="button" onClick={e => handleAction('AC', e)} className="btn-calc btn-calc-action">AC</button>
            <button type="button" onClick={e => handleAction('+/-', e)} className="btn-calc btn-calc-action">+/−</button>
            <button type="button" onClick={e => handleAction('%', e)} className="btn-calc btn-calc-action">%</button>
            <button type="button" onClick={e => handleOperator('/', e)} className="btn-calc btn-calc-op">÷</button>

            <button type="button" onClick={e => handleDigit('7', e)} className="btn-calc">7</button>
            <button type="button" onClick={e => handleDigit('8', e)} className="btn-calc">8</button>
            <button type="button" onClick={e => handleDigit('9', e)} className="btn-calc">9</button>
            <button type="button" onClick={e => handleOperator('*', e)} className="btn-calc btn-calc-op">×</button>

            <button type="button" onClick={e => handleDigit('4', e)} className="btn-calc">4</button>
            <button type="button" onClick={e => handleDigit('5', e)} className="btn-calc">5</button>
            <button type="button" onClick={e => handleDigit('6', e)} className="btn-calc">6</button>
            <button type="button" onClick={e => handleOperator('-', e)} className="btn-calc btn-calc-op">−</button>

            <button type="button" onClick={e => handleDigit('1', e)} className="btn-calc">1</button>
            <button type="button" onClick={e => handleDigit('2', e)} className="btn-calc">2</button>
            <button type="button" onClick={e => handleDigit('3', e)} className="btn-calc">3</button>
            <button type="button" onClick={e => handleOperator('+', e)} className="btn-calc btn-calc-op">+</button>

            <button type="button" onClick={e => handleDigit('0', e)} className="btn-calc col-span-2">0</button>
            <button type="button" onClick={e => handleDigit('.', e)} className="btn-calc">.</button>
            <button type="button" onClick={e => handleAction('=', e)} className="btn-calc btn-calc-eq">=</button>
          </div>
        </div>

        {/* Right Column: Live History & Tape Panel */}
        <div className="lg:col-span-6 w-full max-w-xs sm:max-w-sm mx-auto lg:mx-0 lg:mr-auto">
          <CalculatorLiveHistory
            calculatorId="basic"
            calculatorTitle="Basic Calculator"
            onSelectResult={val => handleLoadValue(val)}
            onHistoryEdited={(latestSummary, latestResult) => {
              commitTransition({
                ...createInitialBasicState(),
                current: latestResult,
                expr: latestSummary,
                newNum: true,
              });
            }}
          />
        </div>
      </div>

      <CalculatorSEO
        formulaTitle="Basic Math & Precision Arithmetic"
        formulaDesc="CalcHub uses strict IEEE 754 precision correction to prevent standard JavaScript floating-point errors (e.g. 0.1 + 0.2 = 0.3)."
        howItWorks={[
          'Input the initial operand using the keypad or your physical keyboard.',
          'Select an arithmetic operator (+, −, ×, ÷) and continue chaining operations seamlessly.',
          'Press equals (=) or Enter to evaluate, or press = again to repeat the last operation.',
        ]}
        faqs={[
          {
            question: 'Can I continue calculating from the previous result?',
            answer: 'Yes! Right after pressing =, simply press +, −, ×, or ÷ to continue calculating on the result, or click the Ans pill or Reuse button in Live History.',
          },
          {
            question: 'Can I use keyboard shortcuts?',
            answer: 'Yes! You can use normal number keys, +, -, *, /, Enter to calculate, Escape to Clear (AC), and Backspace to edit numbers.',
          },
        ]}
      />
    </CalculatorWrapper>
  );
};
