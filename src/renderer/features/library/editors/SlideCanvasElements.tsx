import { useLayoutEffect, useRef, useState } from 'react';
import type { CellAlign, SlideElement } from '../../../../shared/types/library';

export function alignItemsForElement(el: SlideElement): 'flex-start' | 'center' | 'flex-end' {
  if (el.valign === 'bottom') return 'flex-end';
  if (el.valign === 'middle') return 'center';
  if (el.valign === 'top') return 'flex-start';
  return el.type === 'circle' || el.type === 'triangle' ? 'center' : 'flex-start';
}

export function justifyForAlign(align: CellAlign | undefined): 'flex-start' | 'center' | 'flex-end' {
  if (align === 'center') return 'center';
  if (align === 'right') return 'flex-end';
  return 'flex-start';
}

export function transformForElement(el: SlideElement): string | undefined {
  const parts: string[] = [];
  if (el.rotation) parts.push(`rotate(${el.rotation}deg)`);
  if (el.flipH) parts.push('scaleX(-1)');
  if (el.flipV) parts.push('scaleY(-1)');
  return parts.length > 0 ? parts.join(' ') : undefined;
}

export function paddingForElement(el: SlideElement, scale: number): string | number {
  if (el.type === 'image' || el.type === 'table' || el.type === 'line') return 0;
  const px = el.padX !== undefined ? Math.max(0, el.padX * scale) : Math.max(2, Math.round(7 * scale));
  const py = el.padY !== undefined ? Math.max(0, el.padY * scale) : Math.max(1, Math.round(3.5 * scale));
  return `${py}px ${px}px`;
}

function AutoFitTextBox({
  el,
  scale,
}: {
  el: SlideElement;
  scale: number;
}): JSX.Element {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [fitFactor, setFitFactor] = useState(1);
  const passRef = useRef(0);

  const resetKey = `${el.id}|${el.w}|${el.h}|${el.fontSize ?? 18}|${el.text ?? ''}|${el.paragraphs?.length ?? 0}|${scale.toFixed(3)}`;
  const prevKeyRef = useRef(resetKey);
  if (prevKeyRef.current !== resetKey) {
    prevKeyRef.current = resetKey;
    passRef.current = 0;
  }

  useLayoutEffect(() => {
    setFitFactor(1);
    passRef.current = 0;
  }, [resetKey]);

  useLayoutEffect(() => {
    const node = containerRef.current;
    if (!node || passRef.current >= 2) return;
    const availH = node.parentElement?.clientHeight ?? node.clientHeight;
    if (availH <= 8) return;
    // Measure natural scrollHeight against parent inner height (minus padding handled by flex parent)
    const parent = node.parentElement;
    const style = parent ? window.getComputedStyle(parent) : null;
    const pTop = style ? Number.parseFloat(style.paddingTop) || 0 : 0;
    const pBot = style ? Number.parseFloat(style.paddingBottom) || 0 : 0;
    const maxH = Math.max(6, (parent ? parent.clientHeight : availH) - pTop - pBot);
    const actualH = node.scrollHeight;
    if (actualH > maxH + 1.5 && fitFactor > 0.56) {
      const ratio = Math.max(0.55, Math.min(0.98, (maxH / actualH) * 0.96));
      const next = Math.max(0.55, Math.round(fitFactor * ratio * 100) / 100);
      if (next < fitFactor - 0.01) {
        passRef.current += 1;
        setFitFactor(next);
      }
    }
  }, [fitFactor, resetKey]);

  const effectiveScale = scale * fitFactor;
  const lineHeight = el.lineHeight ?? 1.22;

  if (el.paragraphs && el.paragraphs.length > 0) {
    return (
      <div
        ref={containerRef}
        style={{
          width: '100%',
          lineHeight,
          fontSize: `${Math.max(4, (el.fontSize ?? 18) * effectiveScale)}px`,
        }}
      >
        {el.paragraphs.map((p, pIdx) => {
          const padLeft = (p.level ?? 0) * 14 * effectiveScale;
          return (
            <div
              key={pIdx}
              style={{
                textAlign: p.align ?? el.align ?? 'left',
                paddingLeft: padLeft > 0 ? `${padLeft}px` : undefined,
                minHeight: '0.8em',
                wordBreak: 'break-word',
                whiteSpace: 'pre-wrap',
              }}
            >
              {p.bullet ? (
                <span style={{ marginRight: `${Math.max(2, 4 * effectiveScale)}px` }}>
                  {p.bullet}
                </span>
              ) : null}
              {p.runs.map((run, rIdx) => {
                if (run.text === '\n') return <br key={rIdx} />;
                const runSize = run.fontSize ? Math.max(4, run.fontSize * effectiveScale) : undefined;
                return (
                  <span
                    key={rIdx}
                    style={{
                      ...(runSize ? { fontSize: `${runSize}px` } : {}),
                      ...(run.fontFamily ? { fontFamily: run.fontFamily } : {}),
                      ...(run.bold !== undefined ? { fontWeight: run.bold ? 700 : 400 } : {}),
                      ...(run.italic !== undefined
                        ? { fontStyle: run.italic ? 'italic' : 'normal' }
                        : {}),
                      ...(run.underline ? { textDecoration: 'underline' } : {}),
                      ...(run.color ? { color: run.color } : {}),
                    }}
                  >
                    {run.text}
                  </span>
                );
              })}
            </div>
          );
        })}
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      style={{
        width: '100%',
        whiteSpace: 'pre-wrap',
        wordBreak: 'break-word',
        lineHeight,
        fontSize: `${Math.max(4, (el.fontSize ?? 18) * effectiveScale)}px`,
      }}
    >
      {el.text}
    </div>
  );
}

export function renderRichElementBody(el: SlideElement, scale: number): JSX.Element {
  if (el.type === 'image' && el.imageDataUrl) {
    return (
      <img
        src={el.imageDataUrl}
        alt=""
        style={{ width: '100%', height: '100%', objectFit: 'contain', pointerEvents: 'none' }}
      />
    );
  }

  if (el.type === 'line') {
    return (
      <div
        style={{
          width: '100%',
          height: `${Math.max(1, (el.borderWidth ?? 2) * scale)}px`,
          background: el.borderColor ?? el.color ?? '#1E1B16',
          borderRadius: 999,
        }}
      />
    );
  }

  if (el.type === 'table' && el.tableData?.rows.length) {
    const borderCol = el.tableData.borderColor ?? '#C9C2B6';
    const headerBg = el.tableData.headerBg ?? '#EEF2FF';
    const cellBgs = el.tableData.cellBgs;
    const cellFont = Math.max(4, (el.fontSize ?? 12) * scale);
    return (
      <table
        style={{
          width: '100%',
          height: '100%',
          borderCollapse: 'collapse',
          tableLayout: 'fixed',
          fontSize: `${cellFont}px`,
          color: el.color ?? '#1E1B16',
        }}
      >
        <tbody>
          {el.tableData.rows.map((row, rIdx) => (
            <tr key={rIdx}>
              {row.map((cell, cIdx) => {
                const isHead = Boolean(el.tableData?.headerRow && rIdx === 0);
                const explicitBg = cellBgs?.[`${rIdx}:${cIdx}`];
                return (
                  <td
                    key={cIdx}
                    style={{
                      border: `1px solid ${borderCol}`,
                      padding: `${Math.max(1, 3 * scale)}px ${Math.max(2, 5 * scale)}px`,
                      background: explicitBg ?? (isHead ? headerBg : 'transparent'),
                      fontWeight: isHead ? 700 : 400,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      verticalAlign: 'middle',
                      whiteSpace: 'pre-wrap',
                      wordBreak: 'break-word',
                    }}
                  >
                    {cell}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    );
  }

  return <AutoFitTextBox el={el} scale={scale} />;
}

export function StaticSlideElement({ el, scale }: { el: SlideElement; scale: number }): JSX.Element {
  const fontSizePx = Math.max(4, (el.fontSize ?? 18) * scale);
  const radius =
    el.type === 'circle'
      ? '9999px'
      : el.type === 'roundRect'
        ? `${Math.max(4, 14 * scale)}px`
        : '4px';
  const fillStyle =
    el.type === 'line'
      ? 'transparent'
      : (el.bgGradient ?? el.bg ?? 'transparent');
  const bgImageStyle =
    el.type !== 'image' && el.imageDataUrl
      ? {
          backgroundImage: `url("${el.imageDataUrl}")`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }
      : {};

  return (
    <div
      style={{
        position: 'absolute',
        left: `${el.x}%`,
        top: `${el.y}%`,
        width: `${el.w}%`,
        height: `${el.h}%`,
        display: 'flex',
        alignItems: el.type === 'line' ? 'center' : alignItemsForElement(el),
        justifyContent: justifyForAlign(el.align),
        background: fillStyle,
        ...bgImageStyle,
        borderRadius: radius,
        clipPath: el.type === 'triangle' ? 'polygon(50% 0%, 0% 100%, 100% 100%)' : undefined,
        border:
          el.type !== 'line' && el.type !== 'triangle' && el.borderColor
            ? `${Math.max(1, (el.borderWidth ?? 1) * scale)}px solid ${el.borderColor}`
            : undefined,
        color: el.color ?? '#1E1B16',
        fontSize: `${fontSizePx}px`,
        fontFamily: el.fontFamily,
        lineHeight: el.lineHeight ?? 1.22,
        fontWeight: el.bold ? 700 : 400,
        fontStyle: el.italic ? 'italic' : 'normal',
        textDecoration: el.underline ? 'underline' : undefined,
        textAlign: el.align ?? 'left',
        padding: paddingForElement(el, scale),
        opacity: el.opacity ?? 1,
        transform: transformForElement(el),
        overflow: 'hidden',
        boxSizing: 'border-box',
      }}
    >
      {renderRichElementBody(el, scale)}
    </div>
  );
}
