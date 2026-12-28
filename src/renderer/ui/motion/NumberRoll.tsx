import { motion } from 'motion/react';
import { SPRING_ODOMETER } from './motionTokens';
import { useMotion } from './useMotion';

export interface NumberRollProps {
  value: number | string;
  suffix?: string | undefined;
  className?: string | undefined;
}

const DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'] as const;
const DIGIT_HEIGHT_EM = 1.1;

/**
 * Mechanical odometer digit roller (inspired by Family / NumberFlow).
 * Each numeric digit slides smoothly inside its clipped column while
 * separators (`:`, `.`, `/`, `%`, spaces) stay crisp and stationary.
 */
export function NumberRoll({
  value,
  suffix = '',
  className = '',
}: NumberRollProps): JSX.Element {
  const level = useMotion();
  const text = `${value}${suffix}`;

  if (level !== 'full') {
    return <span className={`num ${className}`.trim()}>{text}</span>;
  }

  const chars = Array.from(text);

  return (
    <span className={`sp-odometer num ${className}`.trim()} aria-label={text}>
      {chars.map((ch, idx) => {
        const isDigit = ch >= '0' && ch <= '9';
        // Key by position from right so tens/ones columns stay aligned when digit count changes
        const colKey = `pos-${chars.length - idx}`;
        if (!isDigit) {
          return (
            <span key={`${colKey}-sep`} className="sp-odometer-sep" aria-hidden="true">
              {ch}
            </span>
          );
        }
        const digit = Number(ch);
        return (
          <span key={colKey} className="sp-odometer-slot" aria-hidden="true">
            <motion.span
              className="sp-odometer-col"
              initial={false}
              animate={{ y: `${-digit * DIGIT_HEIGHT_EM}em` }}
              transition={SPRING_ODOMETER}
            >
              {DIGITS.map((d) => (
                <span key={d} className="sp-odometer-digit">
                  {d}
                </span>
              ))}
            </motion.span>
          </span>
        );
      })}
    </span>
  );
}
