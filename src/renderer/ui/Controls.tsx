import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { EASE_OUT_EXPO, SPRING_SNAPPY, useMotion } from './motion';

export interface AnimatedCheckboxProps {
  checked: boolean;
  onChange: () => void;
  ariaLabel?: string | undefined;
  size?: 'sm' | 'md' | undefined;
  tone?: 'primary' | 'success' | undefined;
  disabled?: boolean | undefined;
  className?: string | undefined;
}

/**
 * Tactile spring checkbox with animated SVG checkmark stroke draw
 * and subtle completion hairline ring (inspired by Things 3 / Linear).
 */
export function AnimatedCheckbox({
  checked,
  onChange,
  ariaLabel,
  size = 'md',
  tone = 'success',
  disabled = false,
  className = '',
}: AnimatedCheckboxProps): JSX.Element {
  const motionLevel = useMotion();
  const prevRef = useRef(checked);
  const [pulseKey, setPulseKey] = useState(0);

  useEffect(() => {
    if (!prevRef.current && checked) {
      setPulseKey((k) => k + 1);
    }
    prevRef.current = checked;
  }, [checked]);

  const dim = size === 'sm' ? 16 : 18;
  const strokeColor = tone === 'primary' ? 'var(--primary)' : 'var(--success)';

  return (
    <motion.button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={ariaLabel}
      disabled={disabled}
      className={`sp-checkbox-wrap ${checked ? 'is-checked' : ''} is-${tone} ${className}`.trim()}
      style={{ width: dim, height: dim }}
      onClick={(e) => {
        e.stopPropagation();
        if (!disabled) onChange();
      }}
      {...(motionLevel === 'full' && !disabled ? { whileTap: { scale: 0.86 } } : {})}
      transition={SPRING_SNAPPY}
    >
      <span className="sp-checkbox-box" aria-hidden="true">
        <svg
          width={dim - 4}
          height={dim - 4}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={3.2}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <motion.path
            d="M4.5 12.5l4.8 4.8L19.5 6.8"
            initial={false}
            animate={{
              pathLength: checked ? 1 : 0,
              opacity: checked ? 1 : 0,
            }}
            transition={
              motionLevel === 'off'
                ? { duration: 0.01 }
                : { duration: 0.2, ease: EASE_OUT_EXPO }
            }
          />
        </svg>
      </span>
      <AnimatePresence>
        {motionLevel === 'full' && pulseKey > 0 ? (
          <motion.span
            key={pulseKey}
            className="sp-checkbox-ring"
            style={{ borderColor: strokeColor }}
            initial={{ scale: 0.85, opacity: 0.7 }}
            animate={{ scale: 1.9, opacity: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.42, ease: EASE_OUT_EXPO }}
          />
        ) : null}
      </AnimatePresence>
    </motion.button>
  );
}

export interface StrikeTextProps {
  checked: boolean;
  children: ReactNode;
  className?: string | undefined;
  title?: string | undefined;
  dir?: string | undefined;
}

/** Smooth left-to-right hairline strikethrough animation for completed items. */
export function StrikeText({
  checked,
  children,
  className = '',
  title,
  dir = 'auto',
}: StrikeTextProps): JSX.Element {
  const motionLevel = useMotion();

  return (
    <span
      className={`sp-strike-wrap ${checked ? 'is-checked' : ''} ${className}`.trim()}
      title={title}
      dir={dir}
    >
      <span className="sp-strike-content">{children}</span>
      <motion.span
        className="sp-strike-line"
        aria-hidden="true"
        initial={false}
        animate={{ scaleX: checked ? 1 : 0 }}
        transition={
          motionLevel === 'off'
            ? { duration: 0.01 }
            : { duration: 0.22, ease: EASE_OUT_EXPO }
        }
      />
    </span>
  );
}

export interface ToggleSwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: ReactNode | undefined;
  disabled?: boolean | undefined;
  ariaLabel?: string | undefined;
  className?: string | undefined;
}

/** Tactile pill toggle switch with thumb spring travel and press width-squish. */
export function ToggleSwitch({
  checked,
  onChange,
  label,
  disabled = false,
  ariaLabel,
  className = '',
}: ToggleSwitchProps): JSX.Element {
  const motionLevel = useMotion();

  const btn = (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      {...(ariaLabel ? { 'aria-label': ariaLabel } : {})}
      disabled={disabled}
      className={`sp-switch ${checked ? 'is-on' : ''} ${className}`.trim()}
      onClick={() => {
        if (!disabled) onChange(!checked);
      }}
    >
      <motion.span
        layout={motionLevel !== 'off'}
        className="sp-switch-thumb"
        aria-hidden="true"
        transition={motionLevel === 'full' ? SPRING_SNAPPY : { duration: 0.01 }}
      />
    </button>
  );

  if (!label) return btn;

  return (
    <label className={`sp-switch-row ${disabled ? 'is-disabled' : ''}`.trim()}>
      {btn}
      <span className="sp-switch-label">{label}</span>
    </label>
  );
}
