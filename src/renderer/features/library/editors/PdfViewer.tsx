import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Icon } from '../../../ui';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

interface PdfViewerProps {
  bytesBase64: string;
}

export function PdfViewer({ bytesBase64 }: PdfViewerProps): JSX.Element {
  const { t } = useTranslation(['modules']);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [pdfDoc, setPdfDoc] = useState<pdfjsLib.PDFDocumentProxy | null>(null);
  const [numPages, setNumPages] = useState(0);
  const [pageNum, setPageNum] = useState(1);
  const [pageInput, setPageInput] = useState('1');
  const [scale, setScale] = useState(1.25);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setPageInput(String(pageNum));
  }, [pageNum]);

  useEffect(() => {
    let cancelled = false;
    let loadedDoc: pdfjsLib.PDFDocumentProxy | null = null;
    let raw: Uint8Array;
    try {
      const bin = atob(bytesBase64);
      raw = Uint8Array.from(bin, (ch) => ch.charCodeAt(0));
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      return;
    }
    const task = pdfjsLib.getDocument({ data: raw });
    void task.promise
      .then(async (doc) => {
        if (cancelled) {
          void doc.cleanup();
          return;
        }
        loadedDoc = doc;
        try {
          const firstPage = await doc.getPage(1);
          if (!cancelled && containerRef.current) {
            const baseVp = firstPage.getViewport({ scale: 1 });
            const avail = Math.max(320, containerRef.current.clientWidth - 64);
            const autoScale = Math.max(
              0.6,
              Math.min(1.8, Math.round((avail / baseVp.width) * 100) / 100),
            );
            setScale(autoScale);
          }
        } catch {
          // Keep default scale if measurement fails
        }
        if (cancelled) return;
        setPdfDoc(doc);
        setNumPages(doc.numPages);
        setPageNum(1);
        setError(null);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : String(err));
        }
      });

    return () => {
      cancelled = true;
      void task.destroy();
      if (loadedDoc) void loadedDoc.cleanup();
    };
  }, [bytesBase64]);

  useEffect(() => {
    if (numPages <= 1) return;
    const onKey = (e: KeyboardEvent): void => {
      const tag = (document.activeElement as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key === 'ArrowRight' || e.key === 'PageDown') {
        e.preventDefault();
        setPageNum((p) => Math.min(numPages, p + 1));
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        setPageNum((p) => Math.max(1, p - 1));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [numPages]);

  useEffect(() => {
    if (!pdfDoc || !canvasRef.current) return;
    let cancelled = false;
    let renderTask: pdfjsLib.RenderTask | null = null;

    void pdfDoc.getPage(pageNum).then((page) => {
      if (cancelled || !canvasRef.current) return;
      const viewport = page.getViewport({ scale });
      const dpr = window.devicePixelRatio || 1;
      const canvas = canvasRef.current;
      canvas.width = Math.floor(viewport.width * dpr);
      canvas.height = Math.floor(viewport.height * dpr);
      canvas.style.width = `${Math.floor(viewport.width)}px`;
      canvas.style.height = `${Math.floor(viewport.height)}px`;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      renderTask = page.render({ canvasContext: ctx, viewport });
      return renderTask.promise;
    }).catch((err: unknown) => {
      if (cancelled) return;
      const name = err && typeof err === 'object' && 'name' in err ? String((err as { name: unknown }).name) : '';
      if (name === 'RenderingCancelledException') return;
      setError(err instanceof Error ? err.message : String(err));
    });

    return () => {
      cancelled = true;
      renderTask?.cancel();
    };
  }, [pdfDoc, pageNum, scale]);

  const handleFitWidth = async (): Promise<void> => {
    if (!pdfDoc || !containerRef.current) return;
    const page = await pdfDoc.getPage(pageNum);
    const baseVp = page.getViewport({ scale: 1 });
    const avail = Math.max(320, containerRef.current.clientWidth - 64);
    const nextScale = Math.max(0.5, Math.min(2.5, Math.round((avail / baseVp.width) * 100) / 100));
    setScale(nextScale);
  };

  const commitPageInput = (): void => {
    const n = Number.parseInt(pageInput, 10);
    if (Number.isFinite(n) && numPages >= 1) {
      const clamped = Math.max(1, Math.min(numPages, n));
      setPageNum(clamped);
      setPageInput(String(clamped));
    } else {
      setPageInput(String(pageNum));
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
      <div className="sp-ed-toolbar">
        <Button
          size="sm"
          disabled={pageNum <= 1}
          onClick={() => setPageNum((p) => Math.max(1, p - 1))}
        >
          <Icon name="chevron-left" size={14} />
        </Button>
        <input
          type="number"
          min={1}
          max={Math.max(1, numPages)}
          className="sp-pdf-page-input"
          value={pageInput}
          onChange={(e) => setPageInput(e.target.value)}
          onBlur={commitPageInput}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              commitPageInput();
            }
          }}
        />
        <span className="sp-caption num">
          {t('modules:library.pdfPage', { page: pageNum, total: Math.max(1, numPages) })}
        </span>
        <Button
          size="sm"
          disabled={pageNum >= numPages}
          onClick={() => setPageNum((p) => Math.min(numPages, p + 1))}
        >
          <Icon name="chevron-right" size={14} />
        </Button>
        <span className="sp-ed-sep" />
        <Button
          size="sm"
          onClick={() => setScale((s) => Math.max(0.5, Math.round((s - 0.15) * 100) / 100))}
        >
          <Icon name="zoom-out" size={14} />
        </Button>
        <span className="sp-caption num">{Math.round(scale * 100)}%</span>
        <Button
          size="sm"
          onClick={() => setScale((s) => Math.min(2.5, Math.round((s + 0.15) * 100) / 100))}
        >
          <Icon name="zoom-in" size={14} />
        </Button>
        <Button size="sm" onClick={() => void handleFitWidth()}>
          <Icon name="expand" size={14} />
          <span>{t('modules:library.fitWidth')}</span>
        </Button>
      </div>
      <div ref={containerRef} className="sp-pdf-scroll">
        <div className="sp-pdf-stage">
          {error ? (
            <p className="sp-error-text">{error}</p>
          ) : (
            <canvas
              ref={canvasRef}
              style={{
                background: '#ffffff',
                boxShadow: 'var(--shadow-md)',
                borderRadius: 'var(--radius-sm)',
                flexShrink: 0,
              }}
            />
          )}
        </div>
      </div>
    </div>
  );
}
