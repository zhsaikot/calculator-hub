import { CalculationHistoryItem } from './types';

/**
 * Precision arithmetic helper to prevent IEEE 754 float precision errors (e.g. 0.1 + 0.2 = 0.30000000000000004)
 */
export function formatFloat(val: number, maxDecimals: number = 10): number {
  if (!isFinite(val) || isNaN(val)) return NaN;
  const factor = Math.pow(10, maxDecimals);
  return Math.round(val * factor) / factor;
}

export type BasicOperator = '+' | '-' | '*' | '/';

export interface BasicCalcState {
  current: string;
  prev: string;
  op: BasicOperator | null;
  newNum: boolean;
  expr: string;
}

export function createInitialBasicState(): BasicCalcState {
  return {
    current: '0',
    prev: '',
    op: null,
    newNum: true,
    expr: '',
  };
}

export function executeBasicOperation(a: number, b: number, op: BasicOperator): number {
  switch (op) {
    case '+': return a + b;
    case '-': return a - b;
    case '*': return a * b;
    case '/': return b === 0 ? NaN : a / b;
  }
}

export const OP_SYMBOL_MAP: Record<BasicOperator, string> = {
  '+': '+',
  '-': '−',
  '*': '×',
  '/': '÷',
};

export interface ParsedBinaryExpression {
  left: number;
  right: number;
  op: BasicOperator;
  opSymbol: string;
  hasTrailingEquals: boolean;
}

const normalizeNumString = (raw: string): string => raw.replace(/,/g, '').trim();

const normalizeOperator = (symbol: string): BasicOperator | null => {
  switch (symbol.trim()) {
    case '+':
      return '+';
    case '-':
    case '−':
    case '–':
      return '-';
    case '*':
    case '×':
    case 'x':
    case 'X':
      return '*';
    case '/':
    case '÷':
      return '/';
    default:
      return null;
  }
};

/**
 * Parses binary expressions like "840 + 60 =", "-50 × 2", "1,200 ÷ 4 ="
 */
export function parseBinaryExpression(summary: string): ParsedBinaryExpression | null {
  const trimmed = summary.trim();
  const hasTrailingEquals = trimmed.endsWith('=');
  const body = hasTrailingEquals ? trimmed.slice(0, -1).trim() : trimmed;

  const match = body.match(
    /^([+-]?[\d,]+(?:\.\d+)?)\s*([+\-−–*×xX/÷])\s*([+-]?[\d,]+(?:\.\d+)?)$/
  );
  if (!match) return null;

  const left = parseFloat(normalizeNumString(match[1]));
  const op = normalizeOperator(match[2]);
  const right = parseFloat(normalizeNumString(match[3]));

  if (!isFinite(left) || !isFinite(right) || !op) return null;

  return {
    left,
    right,
    op,
    opSymbol: OP_SYMBOL_MAP[op],
    hasTrailingEquals,
  };
}

/**
 * Safe recursive-descent arithmetic evaluator (no eval/Function).
 * Supports +, -, −, *, ×, /, ÷, %, parentheses, and commas in numbers.
 */
export function evaluateExpressionString(expression: string): number {
  const clean = expression
    .replace(/=/g, '')
    .replace(/,/g, '')
    .replace(/[−–]/g, '-')
    .replace(/[×xX]/g, '*')
    .replace(/÷/g, '/')
    .trim();

  if (!clean) return NaN;

  // Tokenize numbers, operators, and parentheses
  const tokens: string[] = [];
  let i = 0;
  while (i < clean.length) {
    const ch = clean[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    if ('+-*/()%'.includes(ch)) {
      tokens.push(ch);
      i++;
      continue;
    }
    if (/[\d.]/.test(ch)) {
      let numStr = '';
      while (i < clean.length && /[\d.]/.test(clean[i])) {
        numStr += clean[i];
        i++;
      }
      tokens.push(numStr);
      continue;
    }
    return NaN; // Invalid character
  }

  let pos = 0;

  const parseExpr = (): number => {
    let val = parseTerm();
    while (pos < tokens.length && (tokens[pos] === '+' || tokens[pos] === '-')) {
      const op = tokens[pos++];
      const right = parseTerm();
      val = op === '+' ? val + right : val - right;
    }
    return val;
  };

  const parseTerm = (): number => {
    let val = parseFactor();
    while (pos < tokens.length && (tokens[pos] === '*' || tokens[pos] === '/')) {
      const op = tokens[pos++];
      const right = parseFactor();
      if (op === '*') {
        val = val * right;
      } else {
        if (right === 0) return NaN;
        val = val / right;
      }
    }
    return val;
  };

  const parseFactor = (): number => {
    if (pos >= tokens.length) return NaN;
    const tok = tokens[pos];

    if (tok === '+' || tok === '-') {
      pos++;
      const inner = parseFactor();
      return tok === '-' ? -inner : inner;
    }

    let val: number;
    if (tok === '(') {
      pos++;
      val = parseExpr();
      if (tokens[pos] !== ')') return NaN;
      pos++;
    } else {
      pos++;
      val = Number(tok);
      if (!isFinite(val)) return NaN;
    }

    while (pos < tokens.length && tokens[pos] === '%') {
      pos++;
      val = val / 100;
    }

    return val;
  };

  const result = parseExpr();
  if (pos !== tokens.length || !isFinite(result)) return NaN;
  return formatFloat(result);
}

/**
 * Recalculates an edited basic history item and automatically cascades changes
 * forward chronologically through any subsequent chained history items whose
 * left operand matches the previous item's prior result.
 *
 * Note: `items` is ordered newest-first (`items[0]` is newest).
 */
export function recalculateChainedBasicHistory(
  items: CalculationHistoryItem[],
  updatedId: string,
  newSummary: string,
  explicitResult?: string,
  newNote?: string
): CalculationHistoryItem[] {
  const updatedIdx = items.findIndex(item => item.id === updatedId);
  if (updatedIdx === -1) return items;

  const nextItems = [...items];
  const target = nextItems[updatedIdx];
  const oldResultStr = target.result;

  const trimmedSummary = newSummary.trim();
  const evaluated = evaluateExpressionString(trimmedSummary);
  const computedResult = !isNaN(evaluated)
    ? String(evaluated)
    : explicitResult !== undefined
    ? explicitResult.trim()
    : target.result;

  nextItems[updatedIdx] = {
    ...target,
    summary: trimmedSummary,
    result: computedResult,
    note: newNote !== undefined ? newNote.trim() || undefined : target.note,
  };

  // Only cascade across basic calculator items if numeric result actually changed
  let prevOldVal = parseFloat(normalizeNumString(oldResultStr));
  let prevNewVal = parseFloat(normalizeNumString(computedResult));

  if (!isFinite(prevOldVal) || !isFinite(prevNewVal) || prevOldVal === prevNewVal) {
    return nextItems;
  }

  // Walk chronologically forward (indices < updatedIdx, going down to 0)
  for (let i = updatedIdx - 1; i >= 0; i--) {
    const curr = nextItems[i];
    if (curr.calculatorId !== target.calculatorId) continue;

    const parsed = parseBinaryExpression(curr.summary);
    if (!parsed) break;

    // Check if this item's left operand was chained from the previous item's old result
    if (formatFloat(parsed.left) !== formatFloat(prevOldVal)) {
      break;
    }

    const cascadedSummary = `${prevNewVal} ${parsed.opSymbol} ${parsed.right}${
      parsed.hasTrailingEquals ? ' =' : ''
    }`;
    const rawResult = executeBasicOperation(prevNewVal, parsed.right, parsed.op);
    const cascadedResultStr = isNaN(rawResult) ? 'Error' : String(formatFloat(rawResult));

    const currOldVal = parseFloat(normalizeNumString(curr.result));
    const currNewVal = parseFloat(normalizeNumString(cascadedResultStr));

    nextItems[i] = {
      ...curr,
      summary: cascadedSummary,
      result: cascadedResultStr,
    };

    if (!isFinite(currOldVal) || !isFinite(currNewVal)) {
      break;
    }

    prevOldVal = currOldVal;
    prevNewVal = currNewVal;
  }

  return nextItems;
}
