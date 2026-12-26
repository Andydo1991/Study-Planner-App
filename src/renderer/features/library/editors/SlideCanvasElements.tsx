import type { CellAlign, SlideElement } from '../../../../shared/types/library';

export function alignItemsForElement(el: SlideElement): 'flex-start' | 'center' | 'flex-end' {
  if (el.valign === 'bottom') return 'flex-end';
  if (el.valign === 'middle') return 'center';
  if (el.valign === 'top') return 'flex-start';
  return el.type === 'rect' || el.type === 'roundRect' || el.type === 'circle' || el.type === 'triangle'
    ? 'center'
    : 'flex-start';
}

export function justifyForAlign(align: CellAlign | undefined): 'flex-start' | 'center' | 'flex-end' {
  if (align === 'center') return 'center';
  if (align === 'right') return 'flex-end';
  return 'flex-start';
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
                return (
                  <td
                    key={cIdx}
                    style={{
                      border: `1px solid ${borderCol}`,
                      padding: `${Math.max(1, 3 * scale)}px ${Math.max(2, 5 * scale)}px`,
                      background: isHead ? headerBg : 'rgba(255,255,255,0.85)',
                      fontWeight: isHead ? 700 : 400,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      verticalAlign: 'middle',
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

  if (el.paragraphs && el.paragraphs.length > 0) {
    return (
      <div style={{ width: '100%', overflow: 'hidden' }}>
        {el.paragraphs.map((p, pIdx) => {
          const padLeft = (p.level ?? 0) * 14 * scale;
          return (
            <div
              key={pIdx}
              style={{
                textAlign: p.align ?? el.align ?? 'left',
                paddingLeft: padLeft > 0 ? `${padLeft}px` : undefined,
                minHeight: '1em',
                wordBreak: 'break-word',
              }}
            >
              {p.bullet ? <span style={{ marginRight: `${Math.max(2, 4 * scale)}px` }}>{p.bullet}</span> : null}
              {p.runs.map((run, rIdx) => {
                const runSize = run.fontSize ? Math.max(4, run.fontSize * scale) : undefined;
                return (
                  <span
                    key={rIdx}
                    style={{
                      ...(runSize ? { fontSize: `${runSize}px` } : {}),
                      ...(run.fontFamily ? { fontFamily: run.fontFamily } : {}),
                      ...(run.bold !== undefined ? { fontWeight: run.bold ? 700 : 400 } : {}),
                      ...(run.italic !== undefined ? { fontStyle: run.italic ? 'italic' : 'normal' } : {}),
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
    <div style={{ width: '100%', whiteSpace: 'pre-wrap', wordBreak: 'break-word', overflow: 'hidden' }}>
      {el.text}
    </div>
  );
}

export function StaticSlideElement({ el, scale }: { el: SlideElement; scale: number }): JSX.Element {
  const fontSizePx = Math.max(4, (el.fontSize ?? 18) * scale);
  const padY = Math.max(1, Math.round(4 * scale));
  const padX = Math.max(2, Math.round(8 * scale));
  const isNoPad = el.type === 'image' || el.type === 'table' || el.type === 'line';
  const radius =
    el.type === 'circle'
      ? '9999px'
      : el.type === 'roundRect'
        ? `${Math.max(4, 14 * scale)}px`
        : '4px';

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
        background: el.type === 'line' || el.type === 'triangle' ? 'transparent' : (el.bg ?? 'transparent'),
        borderRadius: radius,
        clipPath: el.type === 'triangle' ? 'polygon(50% 0%, 0% 100%, 100% 100%)' : undefined,
        ...(el.type === 'triangle' && el.bg ? { background: el.bg } : {}),
        border:
          el.type !== 'line' && el.type !== 'triangle' && el.borderColor
            ? `${Math.max(1, (el.borderWidth ?? 1) * scale)}px solid ${el.borderColor}`
            : undefined,
        color: el.color ?? '#1E1B16',
        fontSize: `${fontSizePx}px`,
        fontFamily: el.fontFamily,
        lineHeight: 1.25,
        fontWeight: el.bold ? 700 : 400,
        fontStyle: el.italic ? 'italic' : 'normal',
        textDecoration: el.underline ? 'underline' : undefined,
        textAlign: el.align ?? 'left',
        padding: isNoPad ? 0 : `${padY}px ${padX}px`,
        opacity: el.opacity ?? 1,
        transform: el.rotation ? `rotate(${el.rotation}deg)` : undefined,
        overflow: 'hidden',
        boxSizing: 'border-box',
      }}
    >
      {renderRichElementBody(el, scale)}
    </div>
  );
}
