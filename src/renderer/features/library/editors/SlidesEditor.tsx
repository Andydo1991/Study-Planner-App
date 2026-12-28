import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { SlideElement, SlideModel, SlidesDeckModel } from '../../../../shared/types/library';
import { Button, Icon, Popover, Select } from '../../../ui';
import {
  alignItemsForElement,
  justifyForAlign,
  paddingForElement,
  renderRichElementBody,
  StaticSlideElement,
  transformForElement,
} from './SlideCanvasElements';
import { SlideInspectorPanel } from './SlideInspectorPanel';

interface SlidesEditorProps {
  deck: SlidesDeckModel;
  onChange: (next: SlidesDeckModel) => void;
}

const DEFAULT_SLIDE_W = 960;
const DEFAULT_SLIDE_H = 540;
const SNAP_THRESHOLD = 1.6;

type HandleDir = 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w';
const HANDLES: HandleDir[] = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'];

function fitCanvasBox(
  availW: number,
  availH: number,
  slideW: number,
  slideH: number,
): { w: number; h: number } {
  const safeW = Math.max(240, availW);
  const safeH = Math.max(160, availH);
  const ratio = slideW / slideH;
  let w = safeW;
  let h = w / ratio;
  if (h > safeH) {
    h = safeH;
    w = h * ratio;
  }
  return { w: Math.floor(w), h: Math.floor(h) };
}

function makeSlideFromLayout(layout: string, tTitle: string, tBody: string): SlideModel {
  const id = `slide-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  const ts = Date.now();
  if (layout === 'blank') {
    return { id, background: '#FFFFFF', elements: [] };
  }
  if (layout === 'title') {
    return {
      id,
      background: '#FAF8F3',
      elements: [
        { id: `el-${ts}-1`, type: 'text', x: 8, y: 28, w: 84, h: 20, text: tTitle, fontSize: 40, bold: true, color: '#1E1B16', align: 'center', valign: 'bottom' },
        { id: `el-${ts}-2`, type: 'text', x: 16, y: 52, w: 68, h: 14, text: tBody, fontSize: 20, color: '#5C574E', align: 'center', valign: 'top' },
      ],
    };
  }
  if (layout === 'twoCol') {
    return {
      id,
      background: '#FFFFFF',
      elements: [
        { id: `el-${ts}-1`, type: 'text', x: 6, y: 6, w: 88, h: 14, text: tTitle, fontSize: 30, bold: true, color: '#1E1B16', align: 'left', valign: 'middle' },
        { id: `el-${ts}-2`, type: 'rect', x: 6, y: 24, w: 42, h: 64, text: tBody, fontSize: 16, color: '#1E1B16', bg: '#FAF8F3', borderColor: '#E5DFD3', borderWidth: 1, align: 'left', valign: 'top' },
        { id: `el-${ts}-3`, type: 'rect', x: 52, y: 24, w: 42, h: 64, text: tBody, fontSize: 16, color: '#1E1B16', bg: '#FAF8F3', borderColor: '#E5DFD3', borderWidth: 1, align: 'left', valign: 'top' },
      ],
    };
  }
  if (layout === 'section') {
    return {
      id,
      background: '#1E293B',
      elements: [
        { id: `el-${ts}-1`, type: 'text', x: 10, y: 36, w: 80, h: 26, text: tTitle, fontSize: 38, bold: true, color: '#F8FAFC', align: 'center', valign: 'middle' },
      ],
    };
  }
  // titleBody default
  return {
    id,
    background: '#FFFFFF',
    elements: [
      { id: `el-${ts}-1`, type: 'text', x: 6, y: 6, w: 88, h: 14, text: tTitle, fontSize: 30, bold: true, color: '#1E1B16', align: 'left', valign: 'middle' },
      { id: `el-${ts}-2`, type: 'text', x: 6, y: 24, w: 88, h: 64, text: `• ${tBody}`, fontSize: 18, color: '#3B3630', align: 'left', valign: 'top' },
    ],
  };
}

export function SlidesEditor({ deck, onChange }: SlidesEditorProps): JSX.Element {
  const { t } = useTranslation(['modules', 'common']);
  const [activeSlideIdx, setActiveSlideIdx] = useState(0);
  const [selectedElId, setSelectedElId] = useState<string | null>(null);
  const [editingElId, setEditingElId] = useState<string | null>(null);
  const [presenting, setPresenting] = useState(false);
  const [notesOpen, setNotesOpen] = useState(false);
  const [zoomMode, setZoomMode] = useState<'fit' | 50 | 75 | 100 | 125>('fit');
  const [layoutMenuOpen, setLayoutMenuOpen] = useState(false);
  const [clipboardEl, setClipboardEl] = useState<SlideElement | null>(null);
  const [snapGuides, setSnapGuides] = useState<{ v?: number; h?: number }>({});

  const [historyPast, setHistoryPast] = useState<SlidesDeckModel[]>([]);
  const [historyFuture, setHistoryFuture] = useState<SlidesDeckModel[]>([]);

  const stageWrapRef = useRef<HTMLDivElement | null>(null);
  const thumbsRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLDivElement | null>(null);
  const imgInputRef = useRef<HTMLInputElement | null>(null);
  const layoutBtnRef = useRef<HTMLButtonElement | null>(null);
  const [stageSize, setStageSize] = useState<{ w: number; h: number }>({ w: 720, h: 405 });
  const [thumbWidth, setThumbWidth] = useState<number>(136);
  const [presentStageSize, setPresentStageSize] = useState<{ w: number; h: number }>({
    w: 1120,
    h: 630,
  });

  const dragRef = useRef<{
    mode: 'move' | HandleDir;
    elId: string;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    origW: number;
    origH: number;
    snapshot: SlidesDeckModel;
    moved: boolean;
  } | null>(null);

  const slideWidth = deck.slideWidth ?? DEFAULT_SLIDE_W;
  const slideHeight = deck.slideHeight ?? DEFAULT_SLIDE_H;
  const safeIdx = Math.min(activeSlideIdx, Math.max(0, deck.slides.length - 1));
  const currentSlide = deck.slides[safeIdx] ?? { id: 'slide-1', background: '#FFFFFF', elements: [] };
  const selectedEl = currentSlide.elements.find((e) => e.id === selectedElId) ?? null;

  const commitChange = (next: SlidesDeckModel): void => {
    setHistoryPast((p) => [...p.slice(-40), deck]);
    setHistoryFuture([]);
    onChange(next);
  };

  const undo = (): void => {
    if (historyPast.length === 0) return;
    const prev = historyPast[historyPast.length - 1]!;
    setHistoryPast((p) => p.slice(0, -1));
    setHistoryFuture((f) => [deck, ...f.slice(0, 40)]);
    onChange(prev);
  };

  const redo = (): void => {
    if (historyFuture.length === 0) return;
    const next = historyFuture[0]!;
    setHistoryFuture((f) => f.slice(1));
    setHistoryPast((p) => [...p.slice(-40), deck]);
    onChange(next);
  };

  useEffect(() => {
    const wrap = stageWrapRef.current;
    if (!wrap) return;
    const measure = (): void => {
      if (zoomMode === 'fit') {
        setStageSize(fitCanvasBox(wrap.clientWidth - 36, wrap.clientHeight - 36, slideWidth, slideHeight));
      } else {
        const factor = zoomMode / 100;
        setStageSize({ w: Math.round(slideWidth * factor), h: Math.round(slideHeight * factor) });
      }
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(wrap);
    return () => ro.disconnect();
  }, [slideWidth, slideHeight, presenting, zoomMode, notesOpen]);

  useEffect(() => {
    const thumbs = thumbsRef.current;
    if (!thumbs) return;
    const measureThumbs = (): void => {
      // clientWidth excludes the vertical scrollbar; subtract filmstrip padding (20), btn padding+border (16), frame border (2)
      setThumbWidth(Math.max(80, thumbs.clientWidth - 38));
    };
    measureThumbs();
    const ro = new ResizeObserver(measureThumbs);
    ro.observe(thumbs);
    return () => ro.disconnect();
  }, [deck.slides.length, presenting]);

  useEffect(() => {
    if (!presenting) return;
    const updatePresentSize = (): void => {
      setPresentStageSize(fitCanvasBox(window.innerWidth - 72, window.innerHeight - 120, slideWidth, slideHeight));
    };
    updatePresentSize();
    window.addEventListener('resize', updatePresentSize);
    return () => window.removeEventListener('resize', updatePresentSize);
  }, [presenting, slideWidth, slideHeight]);

  // Move & 8-handle resize with smart snap guides
  useEffect(() => {
    const onMove = (ev: MouseEvent): void => {
      const drag = dragRef.current;
      const canvas = canvasRef.current;
      if (!drag || !canvas) return;
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const dxPct = ((ev.clientX - drag.startX) / rect.width) * 100;
      const dyPct = ((ev.clientY - drag.startY) / rect.height) * 100;
      if (!drag.moved && Math.hypot(ev.clientX - drag.startX, ev.clientY - drag.startY) < 4) {
        return;
      }
      drag.moved = true;

      const siblings = currentSlide.elements.filter((e) => e.id !== drag.elId);
      let guideV: number | undefined;
      let guideH: number | undefined;

      onChange({
        ...deck,
        slides: deck.slides.map((s, idx) => {
          if (idx !== safeIdx) return s;
          return {
            ...s,
            elements: s.elements.map((el) => {
              if (el.id !== drag.elId) return el;
              if (drag.mode === 'move') {
                let nx = Math.max(-10, Math.min(100 - el.w + 10, drag.origX + dxPct));
                let ny = Math.max(-10, Math.min(100 - el.h + 10, drag.origY + dyPct));
                const vTargets = [50, ...siblings.map((o) => o.x + o.w / 2)];
                const hTargets = [50, ...siblings.map((o) => o.y + o.h / 2)];
                for (const tv of vTargets) {
                  if (Math.abs(nx + el.w / 2 - tv) < SNAP_THRESHOLD) {
                    nx = tv - el.w / 2;
                    guideV = tv;
                    break;
                  }
                }
                for (const th of hTargets) {
                  if (Math.abs(ny + el.h / 2 - th) < SNAP_THRESHOLD) {
                    ny = th - el.h / 2;
                    guideH = th;
                    break;
                  }
                }
                return {
                  ...el,
                  x: Math.round(nx * 10) / 10,
                  y: Math.round(ny * 10) / 10,
                };
              }

              let { origX: x, origY: y, origW: w, origH: h } = drag;
              if (drag.mode.includes('e')) w = Math.max(2, drag.origW + dxPct);
              if (drag.mode.includes('s')) h = Math.max(1, drag.origH + dyPct);
              if (drag.mode.includes('w')) {
                const nw = Math.max(2, drag.origW - dxPct);
                x = drag.origX + (drag.origW - nw);
                w = nw;
              }
              if (drag.mode.includes('n')) {
                const nh = Math.max(1, drag.origH - dyPct);
                y = drag.origY + (drag.origH - nh);
                h = nh;
              }
              return {
                ...el,
                x: Math.round(x * 10) / 10,
                y: Math.round(y * 10) / 10,
                w: Math.round(w * 10) / 10,
                h: Math.round(h * 10) / 10,
              };
            }),
          };
        }),
      });
      setSnapGuides({
        ...(guideV !== undefined ? { v: guideV } : {}),
        ...(guideH !== undefined ? { h: guideH } : {}),
      });
    };

    const onUp = (): void => {
      const finished = dragRef.current;
      dragRef.current = null;
      if (finished?.moved) {
        const snap = finished.snapshot;
        setHistoryPast((p) => [...p.slice(-40), snap]);
        setHistoryFuture([]);
      }
      setSnapGuides({});
    };

    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
  }, [currentSlide.elements, deck, onChange, safeIdx]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      if (presenting) {
        if (e.key === 'Escape') {
          e.preventDefault();
          e.stopPropagation();
          setPresenting(false);
        } else if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'PageDown') {
          e.preventDefault();
          setActiveSlideIdx((i) => Math.min(deck.slides.length - 1, i + 1));
        } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
          e.preventDefault();
          setActiveSlideIdx((i) => Math.max(0, i - 1));
        }
        return;
      }

      const tag = (document.activeElement as HTMLElement | null)?.tagName;
      if (editingElId || tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        redo();
      } else if (selectedEl && (e.key === 'Delete' || e.key === 'Backspace')) {
        e.preventDefault();
        commitChange({
          ...deck,
          slides: deck.slides.map((s, idx) =>
            idx === safeIdx ? { ...s, elements: s.elements.filter((x) => x.id !== selectedEl.id) } : s,
          ),
        });
        setSelectedElId(null);
      } else if (selectedEl && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'c') {
        setClipboardEl({ ...selectedEl });
      } else if (clipboardEl && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'v') {
        e.preventDefault();
        const clone: SlideElement = {
          ...clipboardEl,
          id: `el-${Date.now()}`,
          x: Math.min(90, clipboardEl.x + 3),
          y: Math.min(90, clipboardEl.y + 3),
        };
        commitChange({
          ...deck,
          slides: deck.slides.map((s, idx) =>
            idx === safeIdx ? { ...s, elements: [...s.elements, clone] } : s,
          ),
        });
        setSelectedElId(clone.id);
      } else if (selectedEl && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        const clone: SlideElement = {
          ...selectedEl,
          id: `el-${Date.now()}`,
          x: Math.min(90, selectedEl.x + 3),
          y: Math.min(90, selectedEl.y + 3),
        };
        commitChange({
          ...deck,
          slides: deck.slides.map((s, idx) =>
            idx === safeIdx ? { ...s, elements: [...s.elements, clone] } : s,
          ),
        });
        setSelectedElId(clone.id);
      } else if (selectedEl && ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
        e.preventDefault();
        const step = e.shiftKey ? 5 : 1;
        const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0;
        const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0;
        onChange({
          ...deck,
          slides: deck.slides.map((s, idx) =>
            idx === safeIdx
              ? {
                  ...s,
                  elements: s.elements.map((el) =>
                    el.id === selectedEl.id ? { ...el, x: el.x + dx, y: el.y + dy } : el,
                  ),
                }
              : s,
          ),
        });
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  });

  const updateSlide = (patch: Partial<SlideModel>): void => {
    commitChange({
      ...deck,
      slides: deck.slides.map((s, idx) => (idx === safeIdx ? { ...s, ...patch } : s)),
    });
  };

  const updateEl = (elId: string, patch: Partial<SlideElement>): void => {
    updateSlide({
      elements: currentSlide.elements.map((el) => {
        if (el.id !== elId) return el;
        // Clear rich paragraphs when user replaces plain text directly
        const next: SlideElement = { ...el, ...patch };
        if ('text' in patch && !('paragraphs' in patch)) {
          delete next.paragraphs;
        }
        return next;
      }),
    });
  };

  const addElement = (el: SlideElement): void => {
    updateSlide({ elements: [...currentSlide.elements, el] });
    setSelectedElId(el.id);
  };

  const addSlideWithLayout = (layout: string): void => {
    const next = makeSlideFromLayout(
      layout,
      t('modules:library.slideTitlePlaceholder'),
      t('modules:library.slideTextPlaceholder'),
    );
    const nextSlides = [...deck.slides];
    nextSlides.splice(safeIdx + 1, 0, next);
    commitChange({ ...deck, slides: nextSlides });
    setActiveSlideIdx(safeIdx + 1);
    setSelectedElId(null);
    setLayoutMenuOpen(false);
  };

  const duplicateSlide = (): void => {
    const clone: SlideModel = {
      id: `slide-${Date.now()}`,
      background: currentSlide.background,
      ...(currentSlide.backgroundImageDataUrl ? { backgroundImageDataUrl: currentSlide.backgroundImageDataUrl } : {}),
      ...(currentSlide.notes ? { notes: currentSlide.notes } : {}),
      elements: currentSlide.elements.map((el, i) => ({ ...el, id: `el-${Date.now()}-${i}` })),
    };
    const nextSlides = [...deck.slides];
    nextSlides.splice(safeIdx + 1, 0, clone);
    commitChange({ ...deck, slides: nextSlides });
    setActiveSlideIdx(safeIdx + 1);
  };

  const deleteSlide = (): void => {
    if (deck.slides.length <= 1) return;
    commitChange({ ...deck, slides: deck.slides.filter((_, idx) => idx !== safeIdx) });
    setActiveSlideIdx(Math.max(0, safeIdx - 1));
    setSelectedElId(null);
  };

  const moveSlide = (delta: -1 | 1): void => {
    const target = safeIdx + delta;
    if (target < 0 || target >= deck.slides.length) return;
    const copy = [...deck.slides];
    const [picked] = copy.splice(safeIdx, 1);
    if (!picked) return;
    copy.splice(target, 0, picked);
    commitChange({ ...deck, slides: copy });
    setActiveSlideIdx(target);
  };

  const arrangeLayer = (elId: string, mode: 'front' | 'forward' | 'backward' | 'back'): void => {
    const list = [...currentSlide.elements];
    const idx = list.findIndex((e) => e.id === elId);
    if (idx < 0) return;
    const [item] = list.splice(idx, 1);
    if (!item) return;
    if (mode === 'front') list.push(item);
    else if (mode === 'back') list.unshift(item);
    else if (mode === 'forward') list.splice(Math.min(list.length, idx + 1), 0, item);
    else list.splice(Math.max(0, idx - 1), 0, item);
    updateSlide({ elements: list });
  };

  const handleInsertImage = (file: File | undefined): void => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        addElement({
          id: `img-${Date.now()}`,
          type: 'image',
          x: 25,
          y: 25,
          w: 40,
          h: 40,
          imageDataUrl: reader.result,
        });
      }
    };
    reader.readAsDataURL(file);
  };

  if (presenting) {
    const presentScale = presentStageSize.w / slideWidth;
    return (
      <div
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 400,
          background: '#0d0c14',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 24,
        }}
      >
        <div
          className="sp-slide-canvas"
          style={{
            width: presentStageSize.w,
            height: presentStageSize.h,
            backgroundColor: currentSlide.background,
            ...(currentSlide.backgroundImageDataUrl
              ? { backgroundImage: `url("${currentSlide.backgroundImageDataUrl}")` }
              : {}),
          }}
          onClick={() => setActiveSlideIdx((i) => (i + 1 < deck.slides.length ? i + 1 : i))}
        >
          {currentSlide.elements.map((el) => (
            <StaticSlideElement key={el.id} el={el} scale={presentScale} />
          ))}
        </div>
        <div className="sp-row" style={{ marginTop: 16 }}>
          <Button size="sm" disabled={safeIdx === 0} onClick={() => setActiveSlideIdx((i) => Math.max(0, i - 1))}>
            ←
          </Button>
          <span style={{ color: '#f2efe8' }} className="num">
            {safeIdx + 1} / {deck.slides.length}
          </span>
          <Button size="sm" disabled={safeIdx >= deck.slides.length - 1} onClick={() => setActiveSlideIdx((i) => Math.min(deck.slides.length - 1, i + 1))}>
            →
          </Button>
          <Button size="sm" variant="primary" onClick={() => setPresenting(false)}>
            {t('common:actions.close')} (Esc)
          </Button>
        </div>
      </div>
    );
  }

  const stageScale = stageSize.w / slideWidth;
  const thumbScale = thumbWidth / slideWidth;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
      <div className="sp-ed-toolbar sp-ed-ribbon-row">
        <button type="button" className="sp-ed-tbtn" disabled={historyPast.length === 0} onClick={undo}>
          ↶
        </button>
        <button type="button" className="sp-ed-tbtn" disabled={historyFuture.length === 0} onClick={redo}>
          ↷
        </button>
        <span className="sp-ed-sep" />

        <button
          ref={layoutBtnRef}
          type="button"
          className={`sp-ed-tbtn ${layoutMenuOpen ? 'is-active' : ''}`}
          aria-haspopup="menu"
          aria-expanded={layoutMenuOpen}
          onClick={() => setLayoutMenuOpen((v) => !v)}
        >
          <span>+ {t('modules:library.slideAdd')}</span>
          <Icon name="chevron-down" size={12} />
        </button>
        <Popover
          open={layoutMenuOpen}
          anchorRef={layoutBtnRef}
          onClose={() => setLayoutMenuOpen(false)}
          minWidth={160}
        >
          <div className="sp-select-menu" role="menu">
            {([
              ['title', 'Title'],
              ['titleBody', 'Title + Body'],
              ['twoCol', 'Two Columns'],
              ['section', 'Section'],
              ['blank', 'Blank'],
            ] as const).map(([key, label]) => (
              <button
                key={key}
                type="button"
                role="menuitem"
                className="sp-select-option"
                onClick={() => addSlideWithLayout(key)}
              >
                <span className="sp-select-option-label">{label}</span>
              </button>
            ))}
          </div>
        </Popover>
        <button type="button" className="sp-ed-tbtn" onClick={duplicateSlide}>
          {t('modules:library.slideDuplicate')}
        </button>
        <span className="sp-ed-sep" />

        <button
          type="button"
          className="sp-ed-tbtn"
          onClick={() =>
            addElement({
              id: `txt-${Date.now()}`,
              type: 'text',
              x: 15,
              y: 25,
              w: 60,
              h: 20,
              text: t('modules:library.slideTextPlaceholder'),
              fontSize: 22,
              color: '#1E1B16',
              align: 'left',
              valign: 'top',
            })
          }
        >
          + {t('modules:library.slideText')}
        </button>
        <button
          type="button"
          className="sp-ed-tbtn"
          onClick={() =>
            addElement({
              id: `rect-${Date.now()}`,
              type: 'rect',
              x: 20,
              y: 30,
              w: 28,
              h: 22,
              text: '',
              bg: '#E0DBFA',
              color: '#1E1B16',
              align: 'center',
              valign: 'middle',
            })
          }
        >
          ▭
        </button>
        <button
          type="button"
          className="sp-ed-tbtn"
          title="Rounded Rect"
          onClick={() =>
            addElement({
              id: `rrect-${Date.now()}`,
              type: 'roundRect',
              x: 22,
              y: 32,
              w: 28,
              h: 22,
              text: '',
              bg: '#D1FAE5',
              color: '#1E1B16',
              align: 'center',
              valign: 'middle',
            })
          }
        >
          ▢
        </button>
        <button
          type="button"
          className="sp-ed-tbtn"
          onClick={() =>
            addElement({
              id: `circle-${Date.now()}`,
              type: 'circle',
              x: 35,
              y: 30,
              w: 22,
              h: 32,
              text: '',
              bg: '#FCE0D8',
              color: '#1E1B16',
              align: 'center',
              valign: 'middle',
            })
          }
        >
          ◯
        </button>
        <button
          type="button"
          className="sp-ed-tbtn"
          title="Triangle"
          onClick={() =>
            addElement({
              id: `tri-${Date.now()}`,
              type: 'triangle',
              x: 36,
              y: 28,
              w: 22,
              h: 28,
              bg: '#FDE68A',
            })
          }
        >
          △
        </button>
        <button
          type="button"
          className="sp-ed-tbtn"
          title="Line"
          onClick={() =>
            addElement({
              id: `line-${Date.now()}`,
              type: 'line',
              x: 15,
              y: 50,
              w: 70,
              h: 2,
              borderColor: '#475569',
              borderWidth: 2,
            })
          }
        >
          ―
        </button>
        <button
          type="button"
          className="sp-ed-tbtn"
          onClick={() =>
            addElement({
              id: `tbl-${Date.now()}`,
              type: 'table',
              x: 18,
              y: 32,
              w: 64,
              h: 34,
              fontSize: 13,
              color: '#1E1B16',
              tableData: {
                headerRow: true,
                borderColor: '#C9C2B6',
                headerBg: '#EEF2FF',
                rows: [
                  ['Col 1', 'Col 2', 'Col 3'],
                  ['', '', ''],
                  ['', '', ''],
                ],
              },
            })
          }
        >
          + {t('modules:library.editorTable')}
        </button>
        <button type="button" className="sp-ed-tbtn" onClick={() => imgInputRef.current?.click()}>
          + {t('modules:library.editorImage')}
        </button>
        <input
          ref={imgInputRef}
          type="file"
          accept="image/png,image/jpeg,image/gif,image/bmp,image/webp"
          style={{ display: 'none' }}
          onChange={(e) => {
            handleInsertImage(e.target.files?.[0]);
            e.target.value = '';
          }}
        />

        <div className="sp-row-nowrap" style={{ marginLeft: 'auto', gap: 6 }}>
          <button
            type="button"
            className={`sp-ed-tbtn ${notesOpen ? 'is-active' : ''}`}
            onClick={() => setNotesOpen((v) => !v)}
          >
            {t('modules:library.speakerNotes')}
          </button>
          <Select
            size="sm"
            triggerStyle={{ width: 76 }}
            popoverMinWidth={96}
            popoverAlign="end"
            value={String(zoomMode)}
            options={[
              { value: 'fit', label: 'Fit' },
              { value: '50', label: '50%' },
              { value: '75', label: '75%' },
              { value: '100', label: '100%' },
              { value: '125', label: '125%' },
            ]}
            onChange={(e) => {
              const v = e.target.value;
              setZoomMode(v === 'fit' ? 'fit' : (Number(v) as 50 | 75 | 100 | 125));
            }}
            aria-label="Zoom"
          />
          <Button size="sm" variant="primary" onClick={() => setPresenting(true)}>
            {t('modules:library.slidePresent')}
          </Button>
        </div>
      </div>

      {/* 3-Pane Studio */}
      <div className="sp-slides-studio">
        {/* Left Filmstrip */}
        <div ref={thumbsRef} className="sp-slides-thumbs">
          {deck.slides.map((sl, idx) => (
            <button
              key={sl.id}
              type="button"
              className={`sp-slide-thumb-btn ${idx === safeIdx ? 'is-active' : ''}`}
              onClick={() => {
                setActiveSlideIdx(idx);
                setSelectedElId(null);
                setEditingElId(null);
              }}
            >
              <span className="sp-caption num">#{idx + 1}</span>
              <div
                className="sp-slide-thumb-frame"
                style={{
                  aspectRatio: `${slideWidth} / ${slideHeight}`,
                  backgroundColor: sl.background,
                  ...(sl.backgroundImageDataUrl ? { backgroundImage: `url("${sl.backgroundImageDataUrl}")` } : {}),
                }}
              >
                <div
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    width: slideWidth,
                    height: slideHeight,
                    transform: `scale(${thumbScale})`,
                    transformOrigin: 'top left',
                    pointerEvents: 'none',
                  }}
                >
                  {sl.elements.map((el) => (
                    <StaticSlideElement key={el.id} el={el} scale={1} />
                  ))}
                </div>
              </div>
            </button>
          ))}
          <div className="sp-row-nowrap" style={{ justifyContent: 'space-between', marginTop: 4 }}>
            <Button size="sm" disabled={safeIdx === 0} onClick={() => moveSlide(-1)}>
              ↑
            </Button>
            <Button size="sm" disabled={safeIdx >= deck.slides.length - 1} onClick={() => moveSlide(1)}>
              ↓
            </Button>
            <Button size="sm" variant="danger-outline" disabled={deck.slides.length <= 1} onClick={deleteSlide}>
              ×
            </Button>
          </div>
        </div>

        {/* Center Stage + Collapsible Speaker Notes */}
        <div className="sp-slides-center">
          <div
            ref={stageWrapRef}
            className="sp-slide-stage-wrap"
            style={{ overflow: zoomMode === 'fit' ? 'hidden' : 'auto' }}
            onClick={(e) => {
              if (e.target === e.currentTarget) {
                setSelectedElId(null);
                setEditingElId(null);
              }
            }}
          >
            <div
              ref={canvasRef}
              className="sp-slide-canvas"
              style={{
                width: stageSize.w,
                height: stageSize.h,
                backgroundColor: currentSlide.background,
                ...(currentSlide.backgroundImageDataUrl
                  ? { backgroundImage: `url("${currentSlide.backgroundImageDataUrl}")` }
                  : {}),
              }}
              onClick={(e) => {
                if (e.target === e.currentTarget) {
                  setSelectedElId(null);
                  setEditingElId(null);
                }
              }}
            >
              {snapGuides.v !== undefined ? (
                <div className="sp-snap-guide-v" style={{ left: `${snapGuides.v}%` }} />
              ) : null}
              {snapGuides.h !== undefined ? (
                <div className="sp-snap-guide-h" style={{ top: `${snapGuides.h}%` }} />
              ) : null}

              {currentSlide.elements.map((el) => {
                const isSelected = el.id === selectedElId;
                const isEditing = el.id === editingElId;
                const fontSizePx = Math.max(6, (el.fontSize ?? 18) * stageScale);
                const radius =
                  el.type === 'circle'
                    ? '9999px'
                    : el.type === 'roundRect'
                      ? `${Math.max(4, 14 * stageScale)}px`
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
                    key={el.id}
                    className={`sp-slide-el ${isSelected ? 'is-selected' : ''}`}
                    style={{
                      left: `${el.x}%`,
                      top: `${el.y}%`,
                      width: `${el.w}%`,
                      height: `${el.h}%`,
                      borderRadius: radius,
                      opacity: el.opacity ?? 1,
                      transform: transformForElement(el),
                      overflow: 'visible',
                    }}
                    onMouseDown={(ev) => {
                      if (isEditing) return;
                      ev.stopPropagation();
                      setSelectedElId(el.id);
                      dragRef.current = {
                        mode: 'move',
                        elId: el.id,
                        startX: ev.clientX,
                        startY: ev.clientY,
                        origX: el.x,
                        origY: el.y,
                        origW: el.w,
                        origH: el.h,
                        snapshot: deck,
                        moved: false,
                      };
                    }}
                    onDoubleClick={(ev) => {
                      ev.stopPropagation();
                      if (el.type !== 'image' && el.type !== 'line' && el.type !== 'table' && el.type !== 'triangle') {
                        setSelectedElId(el.id);
                        setEditingElId(el.id);
                      }
                    }}
                  >
                    <div
                      className="sp-slide-el-clip"
                      style={{
                        background: fillStyle,
                        ...bgImageStyle,
                        borderRadius: radius,
                        clipPath:
                          !isSelected && el.type === 'triangle'
                            ? 'polygon(50% 0%, 0% 100%, 100% 100%)'
                            : undefined,
                        border:
                          el.type !== 'line' && el.type !== 'triangle' && el.borderColor
                            ? `${Math.max(1, (el.borderWidth ?? 1) * stageScale)}px solid ${el.borderColor}`
                            : undefined,
                        color: el.color ?? '#1E1B16',
                        fontSize: `${fontSizePx}px`,
                        fontFamily: el.fontFamily,
                        lineHeight: el.lineHeight ?? 1.22,
                        fontWeight: el.bold ? 700 : 400,
                        fontStyle: el.italic ? 'italic' : 'normal',
                        textDecoration: el.underline ? 'underline' : undefined,
                        textAlign: el.align ?? 'left',
                        alignItems: el.type === 'line' ? 'center' : alignItemsForElement(el),
                        justifyContent: justifyForAlign(el.align),
                        padding: paddingForElement(el, stageScale),
                      }}
                    >
                      {isEditing ? (
                        <textarea
                          autoFocus
                          value={el.text ?? ''}
                          onChange={(e) =>
                            updateEl(el.id, { text: e.target.value, paragraphs: undefined })
                          }
                          onBlur={() => setEditingElId(null)}
                          onKeyDown={(e) => {
                            if (e.key === 'Escape') {
                              e.preventDefault();
                              e.stopPropagation();
                              setEditingElId(null);
                            }
                          }}
                          style={{
                            width: '100%',
                            height: '100%',
                            border: 0,
                            outline: 'none',
                            resize: 'none',
                            background: 'transparent',
                            color: 'inherit',
                            font: 'inherit',
                            lineHeight: el.lineHeight ?? 1.22,
                            textAlign: el.align ?? 'left',
                          }}
                        />
                      ) : (
                        renderRichElementBody(el, stageScale)
                      )}
                    </div>

                    {isSelected && !isEditing
                      ? HANDLES.map((dir) => (
                          <span
                            key={dir}
                            className={`sp-slide-handle sp-h-${dir}`}
                            onMouseDown={(ev) => {
                              ev.stopPropagation();
                              dragRef.current = {
                                mode: dir,
                                elId: el.id,
                                startX: ev.clientX,
                                startY: ev.clientY,
                                origX: el.x,
                                origY: el.y,
                                origW: el.w,
                                origH: el.h,
                                snapshot: deck,
                                moved: false,
                              };
                            }}
                          />
                        ))
                      : null}
                  </div>
                );
              })}
            </div>
          </div>

          {notesOpen ? (
            <div className="sp-slide-notes">
              <textarea
                className="sp-textarea"
                style={{ width: '100%', height: '100%', resize: 'none', border: 0, background: 'transparent' }}
                placeholder={t('modules:library.speakerNotesPlaceholder')}
                value={currentSlide.notes ?? ''}
                onChange={(e) => updateSlide({ notes: e.target.value })}
              />
            </div>
          ) : null}
        </div>

        {/* Right Inspector Panel */}
        <SlideInspectorPanel
          slide={currentSlide}
          selectedEl={selectedEl}
          onUpdateSlide={updateSlide}
          onUpdateEl={updateEl}
          onDeleteEl={(id) => {
            updateSlide({ elements: currentSlide.elements.filter((x) => x.id !== id) });
            setSelectedElId(null);
          }}
          onDuplicateEl={(id) => {
            const orig = currentSlide.elements.find((e) => e.id === id);
            if (!orig) return;
            const clone: SlideElement = {
              ...orig,
              id: `el-${Date.now()}`,
              x: Math.min(90, orig.x + 3),
              y: Math.min(90, orig.y + 3),
            };
            addElement(clone);
          }}
          onArrangeLayer={arrangeLayer}
        />
      </div>
    </div>
  );
}
