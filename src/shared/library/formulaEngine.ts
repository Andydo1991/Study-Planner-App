import type { SpreadsheetSheetModel } from '../../shared/types/library';

export function colIndexToLetter(index: number): string {
  let n = index + 1;
  let out = '';
  while (n > 0) {
    const rem = (n - 1) % 26;
    out = String.fromCharCode(65 + rem) + out;
    n = Math.floor((n - 1) / 26);
  }
  return out;
}

export function letterToColIndex(letters: string): number {
  let idx = 0;
  const upper = letters.toUpperCase();
  for (let i = 0; i < upper.length; i++) {
    const code = upper.charCodeAt(i);
    if (code < 65 || code > 90) return -1;
    idx = idx * 26 + (code - 64);
  }
  return idx - 1;
}

export function cellKey(row: number, col: number): string {
  return `${colIndexToLetter(col)}${row + 1}`;
}

export function parseCellRef(ref: string): { row: number; col: number } | null {
  const m = /^\$?([A-Za-z]{1,3})\$?(\d{1,4})$/.exec(ref.trim());
  if (!m) return null;
  const col = letterToColIndex(m[1]!);
  const row = Number(m[2]!) - 1;
  if (col < 0 || row < 0) return null;
  return { row, col };
}

type Token =
  | { type: 'num'; value: number }
  | { type: 'str'; value: string }
  | { type: 'ident'; value: string }
  | { type: 'op'; value: string }
  | { type: 'lparen' }
  | { type: 'rparen' }
  | { type: 'comma' }
  | { type: 'colon' };

type Scalar = number | string | boolean;

class FormulaError extends Error {
  constructor(public readonly code: '#DIV/0!' | '#CYCLE!' | '#ERROR!' | '#N/A') {
    super(code);
  }
}

function tokenize(expr: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  while (i < expr.length) {
    const ch = expr[i]!;
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    if (ch === '(') {
      tokens.push({ type: 'lparen' });
      i++;
      continue;
    }
    if (ch === ')') {
      tokens.push({ type: 'rparen' });
      i++;
      continue;
    }
    if (ch === ',') {
      tokens.push({ type: 'comma' });
      i++;
      continue;
    }
    if (ch === ':') {
      tokens.push({ type: 'colon' });
      i++;
      continue;
    }
    if (ch === '"') {
      i++;
      let str = '';
      while (i < expr.length) {
        if (expr[i] === '"') {
          if (expr[i + 1] === '"') {
            str += '"';
            i += 2;
            continue;
          }
          break;
        }
        str += expr[i]!;
        i++;
      }
      if (i >= expr.length) throw new FormulaError('#ERROR!');
      i++;
      tokens.push({ type: 'str', value: str });
      continue;
    }
    const two = expr.slice(i, i + 2);
    if (two === '<=' || two === '>=' || two === '<>' || two === '!=') {
      tokens.push({ type: 'op', value: two });
      i += 2;
      continue;
    }
    if ('+-*/^=<>%&'.includes(ch)) {
      tokens.push({ type: 'op', value: ch });
      i++;
      continue;
    }
    if (/[0-9.]/.test(ch)) {
      let numStr = '';
      while (i < expr.length && /[0-9.]/.test(expr[i]!)) {
        numStr += expr[i]!;
        i++;
      }
      const num = Number(numStr);
      if (Number.isNaN(num)) throw new FormulaError('#ERROR!');
      tokens.push({ type: 'num', value: num });
      continue;
    }
    if (/[A-Za-z_$]/.test(ch)) {
      let ident = '';
      while (i < expr.length && /[A-Za-z0-9_$]/.test(expr[i]!)) {
        ident += expr[i]!;
        i++;
      }
      tokens.push({ type: 'ident', value: ident });
      continue;
    }
    throw new FormulaError('#ERROR!');
  }
  return tokens;
}

function toNumber(v: Scalar): number {
  if (typeof v === 'number') return v;
  if (typeof v === 'boolean') return v ? 1 : 0;
  const trimmed = v.trim();
  if (!trimmed) return 0;
  const n = Number(trimmed);
  if (Number.isNaN(n)) throw new FormulaError('#ERROR!');
  return n;
}

function toBoolean(v: Scalar): boolean {
  if (typeof v === 'boolean') return v;
  if (typeof v === 'number') return v !== 0;
  const up = v.trim().toUpperCase();
  if (up === 'TRUE') return true;
  if (up === 'FALSE' || up === '') return false;
  return true;
}

function toStr(v: Scalar): string {
  if (typeof v === 'boolean') return v ? 'TRUE' : 'FALSE';
  return String(v);
}

function matchesCriterion(val: Scalar, criterion: Scalar): boolean {
  if (typeof criterion === 'string') {
    const trimmed = criterion.trim();
    const m = /^(<=|>=|<>|!=|<|>|=)(.*)$/.exec(trimmed);
    if (m) {
      const op = m[1]!;
      const rhsRaw = m[2]!.trim();
      const rhsNum = Number(rhsRaw);
      const valNum = typeof val === 'number' ? val : Number(String(val).trim());
      if (rhsRaw !== '' && !Number.isNaN(rhsNum) && String(val).trim() !== '' && !Number.isNaN(valNum)) {
        if (op === '<=') return valNum <= rhsNum;
        if (op === '>=') return valNum >= rhsNum;
        if (op === '<>' || op === '!=') return valNum !== rhsNum;
        if (op === '<') return valNum < rhsNum;
        if (op === '>') return valNum > rhsNum;
        return valNum === rhsNum;
      }
      const sVal = toStr(val).toLowerCase();
      const sRhs = rhsRaw.toLowerCase();
      if (op === '<>' || op === '!=') return sVal !== sRhs;
      return sVal === sRhs;
    }
    if (trimmed !== '' && !Number.isNaN(Number(trimmed)) && typeof val === 'number') {
      return val === Number(trimmed);
    }
    return toStr(val).toLowerCase() === trimmed.toLowerCase();
  }
  if (typeof criterion === 'number') {
    const n = typeof val === 'number' ? val : Number(String(val).trim());
    return String(val).trim() !== '' && !Number.isNaN(n) && n === criterion;
  }
  return toBoolean(val) === criterion;
}

function expandRangeRefs(startRef: string, endRef: string): { keys: string[]; rows: number; cols: number } {
  const a = parseCellRef(startRef);
  const b = parseCellRef(endRef);
  if (!a || !b) throw new FormulaError('#ERROR!');
  const r0 = Math.min(a.row, b.row);
  const r1 = Math.max(a.row, b.row);
  const c0 = Math.min(a.col, b.col);
  const c1 = Math.max(a.col, b.col);
  const rows = r1 - r0 + 1;
  const cols = c1 - c0 + 1;
  if (rows * cols > 10_000) throw new FormulaError('#ERROR!');
  const keys: string[] = [];
  for (let r = r0; r <= r1; r++) {
    for (let c = c0; c <= c1; c++) {
      keys.push(cellKey(r, c));
    }
  }
  return { keys, rows, cols };
}

function formatNumberResult(n: number): string {
  if (!Number.isFinite(n)) throw new FormulaError('#DIV/0!');
  const rounded = Math.round(n * 1_000_000_000) / 1_000_000_000;
  return String(rounded);
}

function numericValues(list: Scalar[]): number[] {
  return list
    .filter((v) => v !== '' && typeof v !== 'boolean')
    .map((v) => (typeof v === 'number' ? v : Number(String(v).trim())))
    .filter((n) => Number.isFinite(n));
}

export function evaluateSheetDisplayValues(sheet: SpreadsheetSheetModel): Record<string, string> {
  const cache = new Map<string, Scalar>();
  const visiting = new Set<string>();

  const evalCell = (key: string): Scalar => {
    const normKey = key.replace(/\$/g, '').toUpperCase();
    if (cache.has(normKey)) return cache.get(normKey)!;
    if (visiting.has(normKey)) throw new FormulaError('#CYCLE!');

    const cell = sheet.cells[normKey];
    if (!cell || cell.raw === '') {
      cache.set(normKey, '');
      return '';
    }
    const raw = cell.raw;
    if (!raw.startsWith('=')) {
      const trimmed = raw.trim();
      if (trimmed !== '' && !Number.isNaN(Number(trimmed))) {
        const val = Number(trimmed);
        cache.set(normKey, val);
        return val;
      }
      cache.set(normKey, raw);
      return raw;
    }

    visiting.add(normKey);
    try {
      const val = evalFormulaExpr(raw.slice(1));
      cache.set(normKey, val);
      return val;
    } finally {
      visiting.delete(normKey);
    }
  };

  interface ArgGroup {
    values: Scalar[];
    rows: number;
    cols: number;
  }

  const evalFormulaExpr = (expr: string): Scalar => {
    const tokens = tokenize(expr);
    let pos = 0;
    const peek = (): Token | undefined => tokens[pos];
    const consume = (): Token => tokens[pos++]!;

    const skipBalancedExpr = (): void => {
      let depth = 0;
      while (pos < tokens.length) {
        const t = peek()!;
        if (t.type === 'lparen') {
          depth++;
          consume();
        } else if (t.type === 'rparen') {
          if (depth === 0) break;
          depth--;
          consume();
        } else if (t.type === 'comma' && depth === 0) {
          break;
        } else {
          consume();
        }
      }
    };

    const parseRangeOrValues = (): ArgGroup => {
      const first = peek();
      const second = tokens[pos + 1];
      const third = tokens[pos + 2];
      if (first?.type === 'ident' && second?.type === 'colon' && third?.type === 'ident') {
        consume();
        consume();
        consume();
        const expanded = expandRangeRefs(first.value, third.value);
        return {
          values: expanded.keys.map((k) => evalCell(k)),
          rows: expanded.rows,
          cols: expanded.cols,
        };
      }
      return { values: [parseComparison()], rows: 1, cols: 1 };
    };

    const callFunc = (fnName: string, argGroups: ArgGroup[]): Scalar => {
      const name = fnName.toUpperCase();
      const flat = argGroups.flatMap((g) => g.values);
      const nums = numericValues(flat);
      const firstVal = (idx: number, fallback?: Scalar): Scalar => {
        const g = argGroups[idx];
        if (!g || g.values.length === 0) {
          if (fallback !== undefined) return fallback;
          throw new FormulaError('#ERROR!');
        }
        return g.values[0]!;
      };

      // Aggregation & Statistics
      if (name === 'SUM') return nums.reduce((a, b) => a + b, 0);
      if (name === 'AVERAGE' || name === 'AVG') {
        if (nums.length === 0) throw new FormulaError('#DIV/0!');
        return nums.reduce((a, b) => a + b, 0) / nums.length;
      }
      if (name === 'MIN') return nums.length === 0 ? 0 : Math.min(...nums);
      if (name === 'MAX') return nums.length === 0 ? 0 : Math.max(...nums);
      if (name === 'COUNT') return nums.length;
      if (name === 'COUNTA') return flat.filter((v) => v !== '').length;
      if (name === 'MEDIAN') {
        if (nums.length === 0) throw new FormulaError('#DIV/0!');
        const sorted = [...nums].sort((a, b) => a - b);
        const mid = Math.floor(sorted.length / 2);
        return sorted.length % 2 === 1
          ? sorted[mid]!
          : (sorted[mid - 1]! + sorted[mid]!) / 2;
      }
      if (name === 'STDEV' || name === 'STDEV.S') {
        if (nums.length < 2) throw new FormulaError('#DIV/0!');
        const mean = nums.reduce((a, b) => a + b, 0) / nums.length;
        const variance = nums.reduce((s, n) => s + (n - mean) ** 2, 0) / (nums.length - 1);
        return Math.sqrt(variance);
      }
      if (name === 'COUNTIF') {
        if (argGroups.length < 2) throw new FormulaError('#ERROR!');
        const range = argGroups[0]!.values;
        const crit = firstVal(1);
        return range.filter((v) => matchesCriterion(v, crit)).length;
      }
      if (name === 'SUMIF') {
        if (argGroups.length < 2) throw new FormulaError('#ERROR!');
        const critRange = argGroups[0]!.values;
        const crit = firstVal(1);
        const sumRange = argGroups[2]?.values ?? critRange;
        let total = 0;
        for (let i = 0; i < critRange.length; i++) {
          if (matchesCriterion(critRange[i]!, crit)) {
            const rawSum = sumRange[i];
            const n = typeof rawSum === 'number' ? rawSum : Number(String(rawSum ?? '').trim());
            if (rawSum !== '' && rawSum !== undefined && Number.isFinite(n)) total += n;
          }
        }
        return total;
      }

      // Logic
      if (name === 'IF') {
        if (argGroups.length < 2) throw new FormulaError('#ERROR!');
        return toBoolean(firstVal(0, false)) ? firstVal(1, '') : firstVal(2, false);
      }
      if (name === 'AND') {
        if (flat.length === 0) throw new FormulaError('#ERROR!');
        return flat.every((v) => toBoolean(v));
      }
      if (name === 'OR') {
        if (flat.length === 0) throw new FormulaError('#ERROR!');
        return flat.some((v) => toBoolean(v));
      }
      if (name === 'NOT') {
        return !toBoolean(firstVal(0));
      }

      // Math
      if (name === 'ABS') return Math.abs(toNumber(firstVal(0)));
      if (name === 'INT') return Math.floor(toNumber(firstVal(0)));
      if (name === 'SQRT') {
        const n = toNumber(firstVal(0));
        if (n < 0) throw new FormulaError('#ERROR!');
        return Math.sqrt(n);
      }
      if (name === 'POWER') return Math.pow(toNumber(firstVal(0)), toNumber(firstVal(1)));
      if (name === 'MOD') {
        const a = toNumber(firstVal(0));
        const b = toNumber(firstVal(1));
        if (b === 0) throw new FormulaError('#DIV/0!');
        return ((a % b) + b) % b;
      }
      if (name === 'PI') return Math.PI;
      if (name === 'ROUND') {
        const val = toNumber(firstVal(0));
        const digits = Math.trunc(toNumber(firstVal(1, 0)));
        const factor = Math.pow(10, Math.max(-10, Math.min(10, digits)));
        return Math.round(val * factor) / factor;
      }
      if (name === 'FLOOR') {
        const val = toNumber(firstVal(0));
        const sig = argGroups[1] ? toNumber(firstVal(1)) : 1;
        if (sig === 0) throw new FormulaError('#DIV/0!');
        return Math.floor(val / sig) * sig;
      }
      if (name === 'CEILING' || name === 'CEIL') {
        const val = toNumber(firstVal(0));
        const sig = argGroups[1] ? toNumber(firstVal(1)) : 1;
        if (sig === 0) throw new FormulaError('#DIV/0!');
        return Math.ceil(val / sig) * sig;
      }

      // Text
      if (name === 'LEN') return toStr(firstVal(0)).length;
      if (name === 'UPPER') return toStr(firstVal(0)).toUpperCase();
      if (name === 'LOWER') return toStr(firstVal(0)).toLowerCase();
      if (name === 'TRIM') return toStr(firstVal(0)).trim().replace(/\s+/g, ' ');
      if (name === 'CONCAT' || name === 'CONCATENATE') {
        return flat.map((v) => toStr(v)).join('');
      }
      if (name === 'LEFT') {
        const s = toStr(firstVal(0));
        const n = Math.max(0, Math.trunc(toNumber(firstVal(1, 1))));
        return s.slice(0, n);
      }
      if (name === 'RIGHT') {
        const s = toStr(firstVal(0));
        const n = Math.max(0, Math.trunc(toNumber(firstVal(1, 1))));
        return n === 0 ? '' : s.slice(-n);
      }
      if (name === 'MID') {
        const s = toStr(firstVal(0));
        const start = Math.max(1, Math.trunc(toNumber(firstVal(1))));
        const count = Math.max(0, Math.trunc(toNumber(firstVal(2))));
        return s.slice(start - 1, start - 1 + count);
      }

      // Lookup
      if (name === 'VLOOKUP') {
        if (argGroups.length < 3) throw new FormulaError('#ERROR!');
        const needle = firstVal(0);
        const table = argGroups[1]!;
        const colIdx = Math.trunc(toNumber(firstVal(2)));
        const exact = argGroups[3] ? !toBoolean(firstVal(3)) : false;
        if (colIdx < 1 || colIdx > table.cols) throw new FormulaError('#ERROR!');

        for (let r = 0; r < table.rows; r++) {
          const cellVal = table.values[r * table.cols]!;
          const isMatch =
            exact || typeof needle === 'string'
              ? toStr(cellVal).toLowerCase() === toStr(needle).toLowerCase()
              : Number(cellVal) === Number(needle);
          if (isMatch) {
            return table.values[r * table.cols + (colIdx - 1)] ?? '';
          }
        }
        throw new FormulaError('#N/A');
      }

      // Dates
      if (name === 'TODAY') return new Date().toISOString().slice(0, 10);
      if (name === 'NOW') {
        const iso = new Date().toISOString();
        return `${iso.slice(0, 10)} ${iso.slice(11, 16)}`;
      }

      throw new FormulaError('#ERROR!');
    };

    const parsePrimary = (): Scalar => {
      const tok = peek();
      if (!tok) throw new FormulaError('#ERROR!');
      if (tok.type === 'num') {
        consume();
        return tok.value;
      }
      if (tok.type === 'str') {
        consume();
        return tok.value;
      }
      if (tok.type === 'lparen') {
        consume();
        const inner = parseComparison();
        if (peek()?.type !== 'rparen') throw new FormulaError('#ERROR!');
        consume();
        return inner;
      }
      if (tok.type === 'ident') {
        consume();
        if (peek()?.type === 'lparen') {
          consume();
          const upFn = tok.value.toUpperCase();
          if (upFn === 'IFERROR') {
            let value: Scalar;
            let failed = false;
            try {
              value = parseComparison();
            } catch {
              failed = true;
              value = '';
              skipBalancedExpr();
            }
            if (peek()?.type !== 'comma') throw new FormulaError('#ERROR!');
            consume();
            if (failed) {
              const fallback = parseComparison();
              if (peek()?.type !== 'rparen') throw new FormulaError('#ERROR!');
              consume();
              return fallback;
            }
            skipBalancedExpr();
            if (peek()?.type !== 'rparen') throw new FormulaError('#ERROR!');
            consume();
            return value;
          }

          const args: ArgGroup[] = [];
          if (peek()?.type !== 'rparen') {
            args.push(parseRangeOrValues());
            while (peek()?.type === 'comma') {
              consume();
              args.push(parseRangeOrValues());
            }
          }
          if (peek()?.type !== 'rparen') throw new FormulaError('#ERROR!');
          consume();
          return callFunc(tok.value, args);
        }
        const up = tok.value.toUpperCase();
        if (up === 'TRUE') return true;
        if (up === 'FALSE') return false;
        if (parseCellRef(tok.value)) return evalCell(tok.value);
        throw new FormulaError('#ERROR!');
      }
      throw new FormulaError('#ERROR!');
    };

    const parsePostfix = (): Scalar => {
      let val = parsePrimary();
      while (peek()?.type === 'op' && (peek() as { value: string }).value === '%') {
        consume();
        val = toNumber(val) / 100;
      }
      return val;
    };

    const parseUnary = (): Scalar => {
      const tok = peek();
      if (tok?.type === 'op' && (tok.value === '-' || tok.value === '+')) {
        consume();
        const val = toNumber(parseUnary());
        return tok.value === '-' ? -val : val;
      }
      return parsePower();
    };

    const parsePower = (): Scalar => {
      let left = parsePostfix();
      while (peek()?.type === 'op' && (peek() as { value: string }).value === '^') {
        consume();
        const right = parseUnary();
        left = Math.pow(toNumber(left), toNumber(right));
      }
      return left;
    };

    const parseMulDiv = (): Scalar => {
      let left = parseUnary();
      while (
        peek()?.type === 'op' &&
        ((peek() as { value: string }).value === '*' || (peek() as { value: string }).value === '/')
      ) {
        const op = (consume() as { value: string }).value;
        const right = toNumber(parseUnary());
        if (op === '*') left = toNumber(left) * right;
        else {
          if (right === 0) throw new FormulaError('#DIV/0!');
          left = toNumber(left) / right;
        }
      }
      return left;
    };

    const parseAddSub = (): Scalar => {
      let left = parseMulDiv();
      while (
        peek()?.type === 'op' &&
        ((peek() as { value: string }).value === '+' || (peek() as { value: string }).value === '-')
      ) {
        const op = (consume() as { value: string }).value;
        const right = toNumber(parseMulDiv());
        left = op === '+' ? toNumber(left) + right : toNumber(left) - right;
      }
      return left;
    };

    const parseConcat = (): Scalar => {
      let left = parseAddSub();
      while (peek()?.type === 'op' && (peek() as { value: string }).value === '&') {
        consume();
        const right = parseAddSub();
        left = `${toStr(left)}${toStr(right)}`;
      }
      return left;
    };

    const parseComparison = (): Scalar => {
      const left = parseConcat();
      const t = peek();
      if (t?.type === 'op' && ['=', '<>', '!=', '<', '<=', '>', '>='].includes(t.value)) {
        consume();
        const right = parseConcat();
        if (t.value === '=') {
          if (typeof left === 'string' && typeof right === 'string') {
            return left.toLowerCase() === right.toLowerCase();
          }
          return left === right;
        }
        if (t.value === '<>' || t.value === '!=') return left !== right;
        const ln = toNumber(left);
        const rn = toNumber(right);
        if (t.value === '<') return ln < rn;
        if (t.value === '<=') return ln <= rn;
        if (t.value === '>') return ln > rn;
        return ln >= rn;
      }
      return left;
    };

    if (tokens.length === 0) return '';
    const result = parseComparison();
    if (pos !== tokens.length) throw new FormulaError('#ERROR!');
    return result;
  };

  const out: Record<string, string> = {};
  for (const key of Object.keys(sheet.cells)) {
    const cell = sheet.cells[key];
    if (!cell || cell.raw === '') continue;
    if (!cell.raw.startsWith('=')) {
      out[key] = cell.raw;
      continue;
    }
    try {
      const val = evalCell(key);
      if (typeof val === 'number') out[key] = formatNumberResult(val);
      else if (typeof val === 'boolean') out[key] = val ? 'TRUE' : 'FALSE';
      else out[key] = val;
    } catch (error) {
      out[key] = error instanceof FormulaError ? error.code : '#ERROR!';
    }
  }
  return out;
}
