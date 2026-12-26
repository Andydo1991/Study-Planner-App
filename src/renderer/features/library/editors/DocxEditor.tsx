import Color from '@tiptap/extension-color';
import FontFamily from '@tiptap/extension-font-family';
import Highlight from '@tiptap/extension-highlight';
import Image from '@tiptap/extension-image';
import Link from '@tiptap/extension-link';
import Subscript from '@tiptap/extension-subscript';
import Superscript from '@tiptap/extension-superscript';
import Table from '@tiptap/extension-table';
import TableCell from '@tiptap/extension-table-cell';
import TableHeader from '@tiptap/extension-table-header';
import TableRow from '@tiptap/extension-table-row';
import TaskItem from '@tiptap/extension-task-item';
import TaskList from '@tiptap/extension-task-list';
import TextAlign from '@tiptap/extension-text-align';
import TextStyle from '@tiptap/extension-text-style';
import Underline from '@tiptap/extension-underline';
import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { DocxDocumentModel } from '../../../../shared/types/library';
import {
  FontSizeExtension,
  IndentExtension,
  LineHeightExtension,
  PageBreakNode,
} from './docxExtensions';

interface DocxEditorProps {
  doc: DocxDocumentModel;
  onChange: (next: DocxDocumentModel) => void;
}

const FONT_FAMILIES = [
  { value: '', label: 'Default' },
  { value: 'Inter', label: 'Inter' },
  { value: 'Arial', label: 'Arial' },
  { value: 'Georgia', label: 'Georgia' },
  { value: 'Times New Roman', label: 'Times New Roman' },
  { value: 'Calibri', label: 'Calibri' },
  { value: 'Courier New', label: 'Courier New' },
];

const FONT_SIZES = ['9pt', '10pt', '11pt', '12pt', '14pt', '16pt', '18pt', '20pt', '24pt', '28pt', '36pt', '48pt'];
const LINE_HEIGHTS = ['1', '1.15', '1.5', '1.75', '2'];

const TEXT_COLORS = ['#1E1B16', '#374151', '#DC2626', '#D97706', '#059669', '#2563EB', '#4F46E5', '#7C3AED'];
const HIGHLIGHT_COLORS = ['', '#FEF08A', '#BBF7D0', '#BFDBFE', '#F5D0FE', '#FECACA', '#FED7AA'];

interface OutlineHeading {
  id: string;
  level: number;
  text: string;
  pos: number;
}

export function DocxEditor({ doc, onChange }: DocxEditorProps): JSX.Element {
  const { t } = useTranslation(['modules', 'common']);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const lastEmittedHtmlRef = useRef<string>(doc.html || '<p></p>');

  const [outlineOpen, setOutlineOpen] = useState(true);
  const [zoom, setZoom] = useState(100);
  const [findOpen, setFindOpen] = useState(false);
  const [findQuery, setFindQuery] = useState('');
  const [replaceText, setReplaceText] = useState('');
  const [tablePickerOpen, setTablePickerOpen] = useState(false);
  const [tableHover, setTableHover] = useState<{ r: number; c: number }>({ r: 3, c: 3 });
  const [linkModalOpen, setLinkModalOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState('');
  const [textColorOpen, setTextColorOpen] = useState(false);
  const [highlightOpen, setHighlightOpen] = useState(false);
  const [stats, setStats] = useState<{ words: number; chars: number; readMin: number }>({
    words: 0,
    chars: 0,
    readMin: 1,
  });
  const [headings, setHeadings] = useState<OutlineHeading[]>([]);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3, 4, 5, 6] },
      }),
      Underline,
      TextStyle,
      Color,
      FontFamily,
      FontSizeExtension,
      LineHeightExtension,
      IndentExtension,
      Highlight.configure({ multicolor: true }),
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
      Subscript,
      Superscript,
      Table.configure({ resizable: true }),
      TableRow,
      TableHeader,
      TableCell,
      TaskList,
      TaskItem.configure({ nested: true }),
      Image.configure({ inline: false, allowBase64: true }),
      Link.configure({ openOnClick: false, autolink: true }),
      PageBreakNode,
    ],
    content: doc.html || '<p></p>',
    editorProps: {
      attributes: {
        class: 'sp-doc-page sp-tiptap-content',
        spellcheck: 'true',
      },
    },
    onUpdate({ editor: ed }) {
      const html = ed.getHTML();
      lastEmittedHtmlRef.current = html;
      onChange({ html, warnings: doc.warnings });
    },
  });

  useEffect(() => {
    if (!editor) return;
    if (doc.html !== lastEmittedHtmlRef.current) {
      lastEmittedHtmlRef.current = doc.html;
      editor.commands.setContent(doc.html || '<p></p>', false);
    }
  }, [editor, doc.html]);

  useEffect(() => {
    if (!editor) return;
    const refreshMeta = (): void => {
      const plain = editor.getText({ blockSeparator: ' ' }).trim();
      const words = plain ? plain.split(/\s+/).length : 0;
      const chars = plain.length;
      setStats({ words, chars, readMin: Math.max(1, Math.ceil(words / 200)) });

      const found: OutlineHeading[] = [];
      editor.state.doc.descendants((node, pos) => {
        if (node.type.name === 'heading') {
          const level = Number(node.attrs['level'] ?? 1);
          if (level <= 3 && node.textContent.trim()) {
            found.push({ id: `h-${pos}`, level, text: node.textContent.trim(), pos });
          }
        }
      });
      setHeadings(found);
    };
    refreshMeta();
    editor.on('update', refreshMeta);
    return () => {
      editor.off('update', refreshMeta);
    };
  }, [editor]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === 'f' || e.key.toLowerCase() === 'h')) {
        e.preventDefault();
        setFindOpen(true);
      } else if (e.key === 'Escape' && (findOpen || tablePickerOpen || linkModalOpen || textColorOpen || highlightOpen)) {
        e.preventDefault();
        e.stopPropagation();
        setFindOpen(false);
        setTablePickerOpen(false);
        setLinkModalOpen(false);
        setTextColorOpen(false);
        setHighlightOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [findOpen, tablePickerOpen, linkModalOpen, textColorOpen, highlightOpen]);

  const currentBlockValue = useMemo(() => {
    if (!editor) return 'p';
    if (editor.isActive('heading', { level: 1 })) return 'h1';
    if (editor.isActive('heading', { level: 2 })) return 'h2';
    if (editor.isActive('heading', { level: 3 })) return 'h3';
    if (editor.isActive('heading', { level: 4 })) return 'h4';
    if (editor.isActive('blockquote')) return 'blockquote';
    if (editor.isActive('codeBlock')) return 'codeBlock';
    return 'p';
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editor, editor?.state.selection]);

  const setBlockStyle = (val: string): void => {
    if (!editor) return;
    if (val === 'p') editor.chain().focus().setParagraph().run();
    else if (val === 'h1') editor.chain().focus().toggleHeading({ level: 1 }).run();
    else if (val === 'h2') editor.chain().focus().toggleHeading({ level: 2 }).run();
    else if (val === 'h3') editor.chain().focus().toggleHeading({ level: 3 }).run();
    else if (val === 'h4') editor.chain().focus().toggleHeading({ level: 4 }).run();
    else if (val === 'blockquote') editor.chain().focus().toggleBlockquote().run();
    else if (val === 'codeBlock') editor.chain().focus().toggleCodeBlock().run();
  };

  const handleInsertImageFile = (file: File | undefined): void => {
    if (!file || !editor) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        editor.chain().focus().setImage({ src: reader.result }).run();
      }
    };
    reader.readAsDataURL(file);
  };

  const findMatchCount = useMemo(() => {
    if (!editor || !findQuery.trim()) return 0;
    const q = findQuery.toLowerCase();
    const text = editor.getText({ blockSeparator: '\n' }).toLowerCase();
    let count = 0;
    let idx = text.indexOf(q);
    while (idx !== -1) {
      count++;
      idx = text.indexOf(q, idx + q.length);
    }
    return count;
  }, [editor, findQuery, stats]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleReplaceAll = (): void => {
    if (!editor || !findQuery) return;
    const currentHtml = editor.getHTML();
    const escaped = findQuery.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(`(?<=>)[^<]*`, 'g');
    const updated = currentHtml.replace(re, (segment) =>
      segment.replace(new RegExp(escaped, 'gi'), replaceText),
    );
    editor.commands.setContent(updated, true);
  };

  const handlePrint = (): void => {
    if (!editor) return;
    const html = editor.getHTML();
    const win = window.open('', '_blank', 'width=860,height=920');
    if (!win) {
      window.print();
      return;
    }
    win.document.write(
      `<!doctype html><html><head><title>Print</title><style>body{font-family:Inter,Arial,sans-serif;padding:36px 48px;color:#1e1b16;line-height:1.6}table{width:100%;border-collapse:collapse}th,td{border:1px solid #cbd5e1;padding:6px 10px}hr[data-page-break="true"]{page-break-after:always;border:0}img{max-width:100%}</style></head><body>${html}</body></html>`,
    );
    win.document.close();
    win.focus();
    setTimeout(() => {
      win.print();
      win.close();
    }, 250);
  };

  if (!editor) return <div className="sp-doc-scroll" />;

  const inTable = editor.isActive('table');
  const activeTextStyle = editor.getAttributes('textStyle') as {
    fontFamily?: string;
    fontSize?: string;
    color?: string;
  };
  const activeLineHeight =
    (editor.getAttributes('paragraph') as { lineHeight?: string }).lineHeight ??
    (editor.getAttributes('heading') as { lineHeight?: string }).lineHeight ??
    '';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
      <div className="sp-ed-toolbar sp-ed-ribbon-row">
        <button
          type="button"
          className={`sp-ed-tbtn ${outlineOpen ? 'is-active' : ''}`}
          title={t('modules:library.outline')}
          onClick={() => setOutlineOpen((v) => !v)}
        >
          ☰
        </button>
        <button
          type="button"
          className="sp-ed-tbtn"
          disabled={!editor.can().undo()}
          title="Undo (Ctrl+Z)"
          onClick={() => editor.chain().focus().undo().run()}
        >
          ↶
        </button>
        <button
          type="button"
          className="sp-ed-tbtn"
          disabled={!editor.can().redo()}
          title="Redo (Ctrl+Y)"
          onClick={() => editor.chain().focus().redo().run()}
        >
          ↷
        </button>
        <button
          type="button"
          className="sp-ed-tbtn"
          title={t('modules:library.printDoc')}
          onClick={handlePrint}
        >
          ⎙
        </button>
        <span className="sp-ed-sep" />

        <select
          className="sp-ed-select"
          value={currentBlockValue}
          onChange={(e) => setBlockStyle(e.target.value)}
          aria-label="Block Style"
        >
          <option value="p">{t('modules:library.styleNormal')}</option>
          <option value="h1">H1</option>
          <option value="h2">H2</option>
          <option value="h3">H3</option>
          <option value="h4">H4</option>
          <option value="blockquote">{t('modules:library.styleQuote')}</option>
          <option value="codeBlock">{t('modules:library.styleCode')}</option>
        </select>

        <select
          className="sp-ed-select"
          style={{ width: 124 }}
          value={activeTextStyle.fontFamily ?? ''}
          onChange={(e) => {
            if (!e.target.value) editor.chain().focus().unsetFontFamily().run();
            else editor.chain().focus().setFontFamily(e.target.value).run();
          }}
          aria-label="Font Family"
        >
          {FONT_FAMILIES.map((f) => (
            <option key={f.label} value={f.value}>
              {f.label}
            </option>
          ))}
        </select>

        <select
          className="sp-ed-select"
          style={{ width: 72 }}
          value={activeTextStyle.fontSize ?? ''}
          onChange={(e) => {
            if (!e.target.value) editor.chain().focus().unsetFontSize().run();
            else editor.chain().focus().setFontSize(e.target.value).run();
          }}
          aria-label="Font Size"
        >
          <option value="">Auto</option>
          {FONT_SIZES.map((sz) => (
            <option key={sz} value={sz}>
              {sz.replace('pt', '')}
            </option>
          ))}
        </select>
        <span className="sp-ed-sep" />

        <button
          type="button"
          className={`sp-ed-tbtn ${editor.isActive('bold') ? 'is-active' : ''}`}
          title="Bold (Ctrl+B)"
          onClick={() => editor.chain().focus().toggleBold().run()}
        >
          <strong>B</strong>
        </button>
        <button
          type="button"
          className={`sp-ed-tbtn ${editor.isActive('italic') ? 'is-active' : ''}`}
          title="Italic (Ctrl+I)"
          onClick={() => editor.chain().focus().toggleItalic().run()}
        >
          <em>I</em>
        </button>
        <button
          type="button"
          className={`sp-ed-tbtn ${editor.isActive('underline') ? 'is-active' : ''}`}
          title="Underline (Ctrl+U)"
          onClick={() => editor.chain().focus().toggleUnderline().run()}
        >
          <u>U</u>
        </button>
        <button
          type="button"
          className={`sp-ed-tbtn ${editor.isActive('strike') ? 'is-active' : ''}`}
          title="Strikethrough"
          onClick={() => editor.chain().focus().toggleStrike().run()}
        >
          <s>S</s>
        </button>
        <button
          type="button"
          className={`sp-ed-tbtn ${editor.isActive('superscript') ? 'is-active' : ''}`}
          title="Superscript"
          onClick={() => editor.chain().focus().toggleSuperscript().run()}
        >
          X²
        </button>
        <button
          type="button"
          className={`sp-ed-tbtn ${editor.isActive('subscript') ? 'is-active' : ''}`}
          title="Subscript"
          onClick={() => editor.chain().focus().toggleSubscript().run()}
        >
          X₂
        </button>
        <button
          type="button"
          className="sp-ed-tbtn"
          title={t('modules:library.clearFormat')}
          onClick={() => editor.chain().focus().unsetAllMarks().clearNodes().run()}
        >
          T×
        </button>
        <span className="sp-ed-sep" />

        <div className="sp-ed-popwrap">
          <button
            type="button"
            className="sp-ed-tbtn"
            title={t('modules:library.textColor')}
            onClick={() => {
              setTextColorOpen((v) => !v);
              setHighlightOpen(false);
              setTablePickerOpen(false);
            }}
          >
            <span style={{ borderBottom: `3px solid ${activeTextStyle.color ?? '#1E1B16'}`, lineHeight: 1 }}>A</span>
          </button>
          {textColorOpen ? (
            <div className="sp-ed-popover sp-swatch-grid">
              {TEXT_COLORS.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  className="sp-swatch-btn"
                  style={{ background: hex }}
                  onClick={() => {
                    editor.chain().focus().setColor(hex).run();
                    setTextColorOpen(false);
                  }}
                />
              ))}
              <input
                type="color"
                value={activeTextStyle.color ?? '#1E1B16'}
                onChange={(e) => editor.chain().focus().setColor(e.target.value).run()}
                style={{ width: 24, height: 24, border: 0, padding: 0, cursor: 'pointer' }}
              />
            </div>
          ) : null}
        </div>

        <div className="sp-ed-popwrap">
          <button
            type="button"
            className={`sp-ed-tbtn ${editor.isActive('highlight') ? 'is-active' : ''}`}
            title={t('modules:library.highlightColor')}
            onClick={() => {
              setHighlightOpen((v) => !v);
              setTextColorOpen(false);
              setTablePickerOpen(false);
            }}
          >
            <span style={{ background: '#FEF08A', color: '#1E1B16', padding: '0 3px', borderRadius: 2 }}>H</span>
          </button>
          {highlightOpen ? (
            <div className="sp-ed-popover sp-swatch-grid">
              {HIGHLIGHT_COLORS.map((hex) => (
                <button
                  key={hex || 'none'}
                  type="button"
                  className="sp-swatch-btn"
                  style={{
                    background: hex || '#FFFFFF',
                    border: hex ? undefined : '1px dashed var(--border-strong)',
                  }}
                  title={hex || 'Clear'}
                  onClick={() => {
                    if (!hex) editor.chain().focus().unsetHighlight().run();
                    else editor.chain().focus().toggleHighlight({ color: hex }).run();
                    setHighlightOpen(false);
                  }}
                >
                  {!hex ? '×' : ''}
                </button>
              ))}
            </div>
          ) : null}
        </div>
      </div>

      <div className="sp-ed-toolbar sp-ed-ribbon-row">
        {(['left', 'center', 'right', 'justify'] as const).map((al) => (
          <button
            key={al}
            type="button"
            className={`sp-ed-tbtn ${editor.isActive({ textAlign: al }) ? 'is-active' : ''}`}
            title={`Align ${al}`}
            onClick={() => editor.chain().focus().setTextAlign(al).run()}
          >
            {al === 'left' ? '⯇' : al === 'center' ? '≡' : al === 'right' ? '⯈' : '≣'}
          </button>
        ))}
        <select
          className="sp-ed-select"
          style={{ width: 68 }}
          title={t('modules:library.lineSpacing')}
          value={activeLineHeight}
          onChange={(e) => {
            if (!e.target.value) editor.chain().focus().unsetLineHeight().run();
            else editor.chain().focus().setLineHeight(e.target.value).run();
          }}
        >
          <option value="">↕</option>
          {LINE_HEIGHTS.map((lh) => (
            <option key={lh} value={lh}>
              {lh}×
            </option>
          ))}
        </select>
        <span className="sp-ed-sep" />

        <button
          type="button"
          className={`sp-ed-tbtn ${editor.isActive('bulletList') ? 'is-active' : ''}`}
          onClick={() => editor.chain().focus().toggleBulletList().run()}
        >
          • {t('modules:library.editorList')}
        </button>
        <button
          type="button"
          className={`sp-ed-tbtn ${editor.isActive('orderedList') ? 'is-active' : ''}`}
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
        >
          1. {t('modules:library.editorNumbered')}
        </button>
        <button
          type="button"
          className={`sp-ed-tbtn ${editor.isActive('taskList') ? 'is-active' : ''}`}
          onClick={() => editor.chain().focus().toggleTaskList().run()}
        >
          ☑ {t('modules:library.editorChecklist')}
        </button>
        <button
          type="button"
          className="sp-ed-tbtn"
          title="Outdent"
          onClick={() => editor.chain().focus().decreaseIndent().run()}
        >
          ⇤
        </button>
        <button
          type="button"
          className="sp-ed-tbtn"
          title="Indent"
          onClick={() => editor.chain().focus().increaseIndent().run()}
        >
          ⇥
        </button>
        <span className="sp-ed-sep" />

        <div className="sp-ed-popwrap">
          <button
            type="button"
            className={`sp-ed-tbtn ${inTable ? 'is-active' : ''}`}
            onClick={() => {
              setTablePickerOpen((v) => !v);
              setTextColorOpen(false);
              setHighlightOpen(false);
            }}
          >
            + {t('modules:library.editorTable')}
          </button>
          {tablePickerOpen ? (
            <div className="sp-ed-popover" style={{ padding: 8 }}>
              <div className="sp-caption num" style={{ marginBottom: 4, textAlign: 'center' }}>
                {tableHover.r} × {tableHover.c}
              </div>
              <div className="sp-table-picker-grid">
                {Array.from({ length: 6 }, (_, r) =>
                  Array.from({ length: 6 }, (_, c) => {
                    const active = r + 1 <= tableHover.r && c + 1 <= tableHover.c;
                    return (
                      <button
                        key={`${r}-${c}`}
                        type="button"
                        className={`sp-table-picker-cell ${active ? 'is-active' : ''}`}
                        onMouseEnter={() => setTableHover({ r: r + 1, c: c + 1 })}
                        onClick={() => {
                          editor
                            .chain()
                            .focus()
                            .insertTable({ rows: r + 1, cols: c + 1, withHeaderRow: true })
                            .run();
                          setTablePickerOpen(false);
                        }}
                      />
                    );
                  }),
                )}
              </div>
            </div>
          ) : null}
        </div>

        <button
          type="button"
          className="sp-ed-tbtn"
          onClick={() => fileInputRef.current?.click()}
        >
          + {t('modules:library.editorImage')}
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/png,image/jpeg,image/gif,image/bmp,image/webp"
          style={{ display: 'none' }}
          onChange={(e) => {
            handleInsertImageFile(e.target.files?.[0]);
            e.target.value = '';
          }}
        />
        <button
          type="button"
          className={`sp-ed-tbtn ${editor.isActive('link') ? 'is-active' : ''}`}
          onClick={() => {
            const prev = (editor.getAttributes('link') as { href?: string }).href ?? '';
            setLinkUrl(prev);
            setLinkModalOpen((v) => !v);
          }}
        >
          {t('modules:library.insertLink')}
        </button>
        <button
          type="button"
          className="sp-ed-tbtn"
          title="Horizontal rule"
          onClick={() => editor.chain().focus().setHorizontalRule().run()}
        >
          ―
        </button>
        <button
          type="button"
          className="sp-ed-tbtn"
          onClick={() => editor.chain().focus().insertPageBreak().run()}
        >
          {t('modules:library.pageBreak')}
        </button>

        <div className="sp-row-nowrap" style={{ marginLeft: 'auto', gap: 6 }}>
          <button
            type="button"
            className={`sp-ed-tbtn ${findOpen ? 'is-active' : ''}`}
            title="Find & Replace (Ctrl+F)"
            onClick={() => setFindOpen((v) => !v)}
          >
            ⌕ {t('modules:library.findReplace')}
          </button>
          <select
            className="sp-ed-select"
            style={{ width: 70 }}
            value={zoom}
            onChange={(e) => setZoom(Number(e.target.value))}
            aria-label="Zoom"
          >
            {[75, 90, 100, 115, 125, 150].map((z) => (
              <option key={z} value={z}>
                {z}%
              </option>
            ))}
          </select>
        </div>
      </div>

      {linkModalOpen ? (
        <div className="sp-ed-subbar">
          <span className="sp-caption">{t('modules:library.insertLink')}:</span>
          <input
            className="sp-input"
            style={{ height: 28, maxWidth: 280 }}
            placeholder="www.example.com"
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                if (!linkUrl.trim()) editor.chain().focus().unsetLink().run();
                else editor.chain().focus().setLink({ href: linkUrl.trim() }).run();
                setLinkModalOpen(false);
              }
            }}
          />
          <button
            type="button"
            className="sp-ed-tbtn is-active"
            onClick={() => {
              if (!linkUrl.trim()) editor.chain().focus().unsetLink().run();
              else editor.chain().focus().setLink({ href: linkUrl.trim() }).run();
              setLinkModalOpen(false);
            }}
          >
            {t('common:actions.save')}
          </button>
          <button
            type="button"
            className="sp-ed-tbtn"
            onClick={() => {
              editor.chain().focus().unsetLink().run();
              setLinkModalOpen(false);
            }}
          >
            ×
          </button>
        </div>
      ) : null}

      {findOpen ? (
        <div className="sp-ed-subbar">
          <input
            autoFocus
            className="sp-input"
            style={{ height: 28, maxWidth: 190 }}
            placeholder={t('modules:library.findPlaceholder')}
            value={findQuery}
            onChange={(e) => setFindQuery(e.target.value)}
          />
          <span className="sp-caption num">{findMatchCount}</span>
          <input
            className="sp-input"
            style={{ height: 28, maxWidth: 190 }}
            placeholder={t('modules:library.replacePlaceholder')}
            value={replaceText}
            onChange={(e) => setReplaceText(e.target.value)}
          />
          <button type="button" className="sp-ed-tbtn" onClick={handleReplaceAll}>
            {t('modules:library.replaceAll')}
          </button>
          <button
            type="button"
            className="sp-ed-tbtn"
            style={{ marginLeft: 'auto' }}
            onClick={() => setFindOpen(false)}
          >
            ×
          </button>
        </div>
      ) : null}

      {inTable ? (
        <div className="sp-ed-subbar">
          <span className="sp-caption" style={{ fontWeight: 600 }}>
            {t('modules:library.editorTable')}:
          </span>
          <button type="button" className="sp-ed-tbtn" onClick={() => editor.chain().focus().addRowBefore().run()}>
            +↑ Row
          </button>
          <button type="button" className="sp-ed-tbtn" onClick={() => editor.chain().focus().addRowAfter().run()}>
            +↓ Row
          </button>
          <button type="button" className="sp-ed-tbtn" onClick={() => editor.chain().focus().deleteRow().run()}>
            − Row
          </button>
          <span className="sp-ed-sep" />
          <button type="button" className="sp-ed-tbtn" onClick={() => editor.chain().focus().addColumnBefore().run()}>
            +← Col
          </button>
          <button type="button" className="sp-ed-tbtn" onClick={() => editor.chain().focus().addColumnAfter().run()}>
            +→ Col
          </button>
          <button type="button" className="sp-ed-tbtn" onClick={() => editor.chain().focus().deleteColumn().run()}>
            − Col
          </button>
          <span className="sp-ed-sep" />
          <button type="button" className="sp-ed-tbtn" onClick={() => editor.chain().focus().mergeOrSplit().run()}>
            Merge/Split
          </button>
          <button type="button" className="sp-ed-tbtn" onClick={() => editor.chain().focus().deleteTable().run()}>
            × {t('modules:library.editorTable')}
          </button>
        </div>
      ) : null}

      <div className="sp-doc-workspace">
        {outlineOpen ? (
          <aside className="sp-doc-outline">
            <div className="sp-eyebrow" style={{ padding: '4px 8px' }}>
              {t('modules:library.outline')}
            </div>
            {headings.length === 0 ? (
              <p className="sp-caption" style={{ padding: '4px 8px', margin: 0 }}>
                {t('modules:library.noOutline')}
              </p>
            ) : (
              headings.map((h) => (
                <button
                  key={h.id}
                  type="button"
                  className="sp-doc-outline-item sp-truncate"
                  style={{ paddingLeft: 8 + (h.level - 1) * 12 }}
                  title={h.text}
                  onClick={() => {
                    editor.chain().focus().setTextSelection(h.pos + 1).scrollIntoView().run();
                  }}
                >
                  {h.text}
                </button>
              ))
            )}
          </aside>
        ) : null}

        <div className="sp-doc-scroll">
          <div
            style={{
              width: '100%',
              display: 'flex',
              justifyContent: 'center',
              zoom: zoom / 100,
            }}
          >
            <EditorContent editor={editor} style={{ width: '100%', maxWidth: 820 }} />
          </div>
        </div>
      </div>

      <footer className="sp-ed-statusbar">
        <span className="sp-caption num">{t('modules:library.wordCount', { count: stats.words })}</span>
        <span className="sp-caption num">{t('modules:library.charCount', { count: stats.chars })}</span>
        <span className="sp-caption num">{t('modules:library.readingTime', { min: stats.readMin })}</span>
        <span className="sp-caption" style={{ marginLeft: 'auto' }}>
          Zoom {zoom}%
        </span>
      </footer>
    </div>
  );
}
