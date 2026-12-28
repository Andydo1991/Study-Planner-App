import { motion } from 'motion/react';
import { useCallback, useEffect, useState, type DragEvent } from 'react';
import { useTranslation } from 'react-i18next';
import type { SubjectDto, SupportedLocale } from '../../../shared/types/dto';
import type {
  LibraryFileDto,
  LibraryFolderDto,
  LibraryListingDto,
} from '../../../shared/types/library';
import { useAppStore } from '../../store/useAppStore';
import {
  Button,
  EASE_OUT_EXPO,
  EmptyState,
  Icon,
  Input,
  SPRING_SMOOTH,
  SkeletonList,
  useMotion,
  type IconName,
} from '../../ui';
import {
  DeleteLibraryItemModal,
  MoveItemModal,
  NewDocumentModal,
  NewFolderModal,
  RenameItemModal,
} from './LibraryModals';
import { DocumentWorkspaceModal } from './editors/DocumentWorkspaceModal';
import './library.css';

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function fileIconName(file: LibraryFileDto): IconName {
  if (file.kind === 'docx' || file.kind === 'doc' || file.kind === 'text' || file.kind === 'pdf') return 'file-text';
  if (file.kind === 'xlsx' || file.kind === 'xls') return 'file-spreadsheet';
  if (file.kind === 'pptx' || file.kind === 'ppt') return 'presentation';
  if (file.kind === 'image') return 'image';
  return 'file';
}

function pillClass(file: LibraryFileDto): string {
  if (file.kind === 'pdf') return 'sp-lib-type-pill sp-lib-type-pdf';
  if (file.kind === 'docx' || file.kind === 'doc') return 'sp-lib-type-pill sp-lib-type-docx';
  if (file.kind === 'xlsx' || file.kind === 'xls') return 'sp-lib-type-pill sp-lib-type-xlsx';
  if (file.kind === 'pptx' || file.kind === 'ppt') return 'sp-lib-type-pill sp-lib-type-pptx';
  if (file.kind === 'image') return 'sp-lib-type-pill sp-lib-type-image';
  return 'sp-lib-type-pill sp-lib-type-text';
}

function arrayBufferToBase64(buf: ArrayBuffer): string {
  const bytes = new Uint8Array(buf);
  let bin = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    bin += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(bin);
}

export function LibraryView(): JSX.Element {
  const { t, i18n } = useTranslation(['modules', 'common']);
  const dataRevision = useAppStore((s) => s.dataRevision);
  const bumpDataRevision = useAppStore((s) => s.bumpDataRevision);
  const showToast = useAppStore((s) => s.showToast);

  const [listing, setListing] = useState<LibraryListingDto | null>(null);
  const [subjects, setSubjects] = useState<SubjectDto[]>([]);
  const [currentFolderId, setCurrentFolderId] = useState<string | null | undefined>(undefined);
  const [navDir, setNavDir] = useState<1 | -1>(1);
  const motionLevel = useMotion();
  const [search, setSearch] = useState('');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  const [dragOverMain, setDragOverMain] = useState(false);
  const [dropTargetFolderId, setDropTargetFolderId] = useState<string | null>(null);

  const [newFolderOpen, setNewFolderOpen] = useState(false);
  const [newDocKind, setNewDocKind] = useState<'docx' | 'xlsx' | 'pptx' | 'text' | null>(null);
  const [renameTarget, setRenameTarget] = useState<{
    type: 'folder' | 'file';
    id: string;
    currentName: string;
  } | null>(null);
  const [moveTarget, setMoveTarget] = useState<
    | { type: 'folder'; item: LibraryFolderDto }
    | { type: 'file'; item: LibraryFileDto }
    | null
  >(null);
  const [deleteTarget, setDeleteTarget] = useState<
    | { type: 'folder'; item: LibraryFolderDto }
    | { type: 'file'; item: LibraryFileDto }
    | null
  >(null);
  const [activeFileId, setActiveFileId] = useState<string | null>(null);

  const load = useCallback(async () => {
    const [listRes, subjRes] = await Promise.all([
      window.studyPlanner.library.listContents({
        ...(currentFolderId !== undefined ? { folderId: currentFolderId } : {}),
        ...(search.trim() ? { search: search.trim() } : {}),
      }),
      window.studyPlanner.subjects.list({ includeArchived: true }),
    ]);
    if (listRes.ok) {
      setListing(listRes.data);
      if (currentFolderId === undefined && listRes.data.currentFolderId) {
        setCurrentFolderId(listRes.data.currentFolderId);
      }
    }
    if (subjRes.ok) setSubjects(subjRes.data);
  }, [currentFolderId, search]);

  useEffect(() => {
    void load();
  }, [load, dataRevision]);

  const activeFolderId = listing?.currentFolderId ?? listing?.rootFolders[0]?.id ?? null;
  const subjectMap = new Map(subjects.map((s) => [s.id, s]));

  const importDroppedFiles = async (targetFolderId: string, files: FileList): Promise<void> => {
    const items: Array<{ filePath?: string; name?: string; bytesBase64?: string }> = [];
    for (const file of Array.from(files)) {
      const hostPath = window.studyPlanner.library.getPathForFile(file);
      if (hostPath) {
        items.push({ filePath: hostPath, name: file.name });
      } else {
        const buf = await file.arrayBuffer();
        items.push({ name: file.name, bytesBase64: arrayBufferToBase64(buf) });
      }
    }
    if (items.length === 0) return;
    const res = await window.studyPlanner.library.importFiles({ folderId: targetFolderId, items });
    if (res.ok) {
      showToast(t('modules:library.importedCount', { count: res.data.length }), 'success');
      bumpDataRevision();
    } else {
      showToast(t(res.error.messageKey), 'danger');
    }
  };

  const handleDropIntoFolder = async (folderId: string, e: DragEvent): Promise<void> => {
    e.preventDefault();
    e.stopPropagation();
    setDropTargetFolderId(null);
    setDragOverMain(false);

    const draggedFileId = e.dataTransfer.getData('application/x-sp-file-id');
    if (draggedFileId) {
      const res = await window.studyPlanner.library.moveFile({
        id: draggedFileId,
        targetFolderId: folderId,
      });
      if (res.ok) {
        showToast(t('modules:library.movedToast'), 'success');
        bumpDataRevision();
      } else {
        showToast(t(res.error.messageKey), 'danger');
      }
      return;
    }

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      await importDroppedFiles(folderId, e.dataTransfer.files);
    }
  };

  const handleDropMain = async (e: DragEvent): Promise<void> => {
    e.preventDefault();
    setDragOverMain(false);
    setDropTargetFolderId(null);
    if (!activeFolderId) return;
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      await importDroppedFiles(activeFolderId, e.dataTransfer.files);
    }
  };

  const handlePickUpload = async (): Promise<void> => {
    if (!activeFolderId) return;
    const res = await window.studyPlanner.library.pickAndImportFiles({ folderId: activeFolderId });
    if (!res.ok) {
      showToast(t(res.error.messageKey), 'danger');
      return;
    }
    if (res.data.length > 0) {
      showToast(t('modules:library.importedCount', { count: res.data.length }), 'success');
      bumpDataRevision();
    }
  };

  if (!listing) return <SkeletonList count={5} />;

  const locale = (i18n.language as SupportedLocale) || 'en';
  const fmtDate = (iso: string): string =>
    new Intl.DateTimeFormat(locale, { month: 'short', day: 'numeric' }).format(new Date(iso));

  return (
    <div className="sp-stack">
      <div className="sp-row" style={{ justifyContent: 'space-between', gap: 'var(--space-2)' }}>
        <div style={{ flex: '1 1 240px', maxWidth: 340 }}>
          <Input
            placeholder={t('modules:library.searchPlaceholder')}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="sp-row" style={{ gap: 'var(--space-2)' }}>
          <Button
            size="sm"
            variant={viewMode === 'grid' ? 'primary' : 'secondary'}
            iconOnly
            aria-label="Grid"
            onClick={() => setViewMode('grid')}
          >
            <Icon name="grid" size={16} />
          </Button>
          <Button
            size="sm"
            variant={viewMode === 'list' ? 'primary' : 'secondary'}
            iconOnly
            aria-label="List"
            onClick={() => setViewMode('list')}
          >
            <Icon name="list" size={16} />
          </Button>
          <Button size="sm" disabled={!activeFolderId} onClick={() => setNewFolderOpen(true)}>
            <Icon name="folder" size={14} />
            <span>{t('modules:library.newFolder')}</span>
          </Button>
          <Button size="sm" disabled={!activeFolderId} onClick={() => setNewDocKind('docx')}>
            <Icon name="file-text" size={14} />
            <span>+ Docs</span>
          </Button>
          <Button size="sm" disabled={!activeFolderId} onClick={() => setNewDocKind('xlsx')}>
            <Icon name="file-spreadsheet" size={14} />
            <span>+ Sheets</span>
          </Button>
          <Button size="sm" disabled={!activeFolderId} onClick={() => setNewDocKind('pptx')}>
            <Icon name="presentation" size={14} />
            <span>+ Slides</span>
          </Button>
          <Button
            size="sm"
            variant="primary"
            disabled={!activeFolderId}
            onClick={() => void handlePickUpload()}
          >
            <Icon name="upload" size={14} />
            <span>{t('modules:library.uploadFiles')}</span>
          </Button>
        </div>
      </div>

      <div className="sp-lib-layout">
        <aside className="sp-lib-tree">
          <span className="sp-eyebrow" style={{ padding: '4px 8px' }}>
            {t('modules:library.subjectsSection')}
          </span>
          {listing.rootFolders.map((rf) => {
            const subj = rf.subjectId ? subjectMap.get(rf.subjectId) : undefined;
            const isActive =
              activeFolderId === rf.id || listing.breadcrumbs.some((b) => b.id === rf.id);
            return (
              <button
                key={rf.id}
                type="button"
                className={`sp-lib-tree-item sp-lib-tree-item-motion ${isActive ? 'is-active' : ''} ${dropTargetFolderId === rf.id ? 'is-drop' : ''}`.trim()}
                onClick={() => {
                  setSearch('');
                  setNavDir(1);
                  setCurrentFolderId(rf.id);
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDropTargetFolderId(rf.id);
                }}
                onDragLeave={() => setDropTargetFolderId(null)}
                onDrop={(e) => void handleDropIntoFolder(rf.id, e)}
                title={rf.name}
              >
                {isActive ? (
                  <motion.span
                    {...(motionLevel === 'off' ? {} : { layoutId: 'sp-lib-tree-active' })}
                    className="sp-lib-tree-pill"
                    aria-hidden="true"
                    transition={motionLevel === 'full' ? SPRING_SMOOTH : { duration: 0.01 }}
                  />
                ) : null}
                <span
                  className="subject-dot"
                  style={{ position: 'relative', zIndex: 1, background: subj?.color ?? 'var(--text-muted)' }}
                />
                <span className="sp-truncate" dir="auto" style={{ position: 'relative', zIndex: 1 }}>
                  {rf.name}
                </span>
              </button>
            );
          })}
        </aside>

        <section
          className={`sp-lib-dropzone ${dragOverMain ? 'is-dragover' : ''}`.trim()}
          onDragOver={(e) => {
            e.preventDefault();
            if (!dragOverMain) setDragOverMain(true);
          }}
          onDragLeave={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node)) {
              setDragOverMain(false);
            }
          }}
          onDrop={(e) => void handleDropMain(e)}
        >
          <div className="sp-row-nowrap" style={{ justifyContent: 'space-between' }}>
            <div className="sp-lib-crumbs">
              {search.trim() ? (
                <span className="sp-lib-crumb is-current">
                  {t('modules:library.searchResultsFor', { query: search.trim() })}
                </span>
              ) : (
                listing.breadcrumbs.map((crumb, idx) => (
                  <span key={crumb.id} className="sp-row-nowrap" style={{ gap: 2 }}>
                    {idx > 0 ? <span className="sp-caption">/</span> : null}
                    <button
                      type="button"
                      className={`sp-lib-crumb ${idx === listing.breadcrumbs.length - 1 ? 'is-current' : ''}`}
                      onClick={() => {
                        setNavDir(idx < listing.breadcrumbs.length - 1 ? -1 : 1);
                        setCurrentFolderId(crumb.id);
                      }}
                    >
                      {crumb.name}
                    </button>
                  </span>
                ))
              )}
            </div>
            <span className="sp-caption">{t('modules:library.dropHint')}</span>
          </div>

          {listing.folders.length === 0 && listing.files.length === 0 ? (
            <EmptyState
              icon="library"
              title={t('modules:library.emptyFolder')}
              description={t('modules:library.dropHint')}
              action={
                <div className="sp-row">
                  <Button variant="primary" disabled={!activeFolderId} onClick={() => void handlePickUpload()}>
                    <Icon name="upload" size={14} />
                    <span>{t('modules:library.uploadFiles')}</span>
                  </Button>
                  <Button disabled={!activeFolderId} onClick={() => setNewDocKind('docx')}>
                    + Docs
                  </Button>
                </div>
              }
            />
          ) : viewMode === 'grid' ? (
            <motion.div
              key={`grid-${activeFolderId ?? 'root'}-${search}`}
              className="sp-lib-grid"
              initial={motionLevel === 'full' ? { opacity: 0, x: navDir * 18 } : false}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
            >
              {listing.folders.map((folder) => (
                <div
                  key={folder.id}
                  className={`sp-lib-card ${dropTargetFolderId === folder.id ? 'is-drop' : ''}`.trim()}
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setDropTargetFolderId(folder.id);
                  }}
                  onDragLeave={() => setDropTargetFolderId(null)}
                  onDrop={(e) => void handleDropIntoFolder(folder.id, e)}
                >
                  <button
                    type="button"
                    className="sp-lib-card-main"
                    onClick={() => {
                      setSearch('');
                      setNavDir(1);
                      setCurrentFolderId(folder.id);
                    }}
                  >
                    <Icon name="folder" size={20} />
                    <strong className="sp-truncate" dir="auto" title={folder.name}>
                      {folder.name}
                    </strong>
                  </button>
                  <div className="sp-row-nowrap" style={{ justifyContent: 'space-between' }}>
                    <span className="sp-caption">{t('modules:library.folderType')}</span>
                    {!folder.isSystemRoot ? (
                      <div className="sp-row-nowrap" style={{ gap: 2 }}>
                        <Button
                          size="sm"
                          variant="ghost"
                          iconOnly
                          title={t('modules:library.rename')}
                          onClick={() =>
                            setRenameTarget({
                              type: 'folder',
                              id: folder.id,
                              currentName: folder.name,
                            })
                          }
                        >
                          <Icon name="edit" size={14} />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          iconOnly
                          title={t('modules:library.moveAction')}
                          onClick={() => setMoveTarget({ type: 'folder', item: folder })}
                        >
                          <Icon name="arrow-right" size={14} />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          iconOnly
                          title={t('common:actions.delete')}
                          onClick={() => setDeleteTarget({ type: 'folder', item: folder })}
                        >
                          <Icon name="trash" size={14} />
                        </Button>
                      </div>
                    ) : null}
                  </div>
                </div>
              ))}

              {listing.files.map((file) => (
                <div
                  key={file.id}
                  className="sp-lib-card"
                  draggable
                  onDragStart={(e) => {
                    e.dataTransfer.setData('application/x-sp-file-id', file.id);
                    e.dataTransfer.effectAllowed = 'move';
                  }}
                >
                  <button
                    type="button"
                    className="sp-lib-card-main"
                    onClick={() => setActiveFileId(file.id)}
                  >
                    <Icon name={fileIconName(file)} size={20} />
                    <strong className="sp-truncate" dir="auto" title={file.name}>
                      {file.name}
                    </strong>
                  </button>
                  <div className="sp-row-nowrap" style={{ justifyContent: 'space-between' }}>
                    <span className="sp-row-nowrap" style={{ gap: 6, minWidth: 0 }}>
                      <span className={pillClass(file)}>{file.ext.toUpperCase()}</span>
                      <span className="sp-caption num sp-truncate">
                        {formatBytes(file.sizeBytes)}
                      </span>
                    </span>
                    <div className="sp-row-nowrap" style={{ gap: 2 }}>
                      <Button
                        size="sm"
                        variant="ghost"
                        iconOnly
                        title={t('modules:library.openSystemApp')}
                        onClick={() => void window.studyPlanner.library.openExternal({ id: file.id })}
                      >
                        <Icon name="external-link" size={14} />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        iconOnly
                        title={t('modules:library.rename')}
                        onClick={() =>
                          setRenameTarget({
                            type: 'file',
                            id: file.id,
                            currentName: file.name,
                          })
                        }
                      >
                        <Icon name="edit" size={14} />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        iconOnly
                        title={t('modules:library.moveAction')}
                        onClick={() => setMoveTarget({ type: 'file', item: file })}
                      >
                        <Icon name="arrow-right" size={14} />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        iconOnly
                        title={t('common:actions.delete')}
                        onClick={() => setDeleteTarget({ type: 'file', item: file })}
                      >
                        <Icon name="trash" size={14} />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </motion.div>
          ) : (
            <div className="sp-divider-list">
              {listing.folders.map((folder) => (
                <div
                  key={folder.id}
                  className="sp-divider-row"
                  style={{ flexWrap: 'nowrap' }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDropTargetFolderId(folder.id);
                  }}
                  onDragLeave={() => setDropTargetFolderId(null)}
                  onDrop={(e) => void handleDropIntoFolder(folder.id, e)}
                >
                  <button
                    type="button"
                    className="sp-task-trigger"
                    onClick={() => {
                      setSearch('');
                      setNavDir(1);
                      setCurrentFolderId(folder.id);
                    }}
                  >
                    <span className="sp-row-nowrap" style={{ width: '100%' }}>
                      <Icon name="folder" size={18} />
                      <strong className="sp-truncate" dir="auto" title={folder.name}>
                        {folder.name}
                      </strong>
                    </span>
                  </button>
                  <div className="sp-row-nowrap" style={{ flexShrink: 0 }}>
                    <span className="sp-caption">{t('modules:library.folderType')}</span>
                    {!folder.isSystemRoot ? (
                      <>
                        <Button
                          size="sm"
                          variant="ghost"
                          iconOnly
                          onClick={() =>
                            setRenameTarget({
                              type: 'folder',
                              id: folder.id,
                              currentName: folder.name,
                            })
                          }
                        >
                          <Icon name="edit" size={14} />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          iconOnly
                          onClick={() => setDeleteTarget({ type: 'folder', item: folder })}
                        >
                          <Icon name="trash" size={14} />
                        </Button>
                      </>
                    ) : null}
                  </div>
                </div>
              ))}

              {listing.files.map((file) => (
                <div
                  key={file.id}
                  className="sp-divider-row"
                  style={{ flexWrap: 'nowrap' }}
                  draggable
                  onDragStart={(e) => {
                    e.dataTransfer.setData('application/x-sp-file-id', file.id);
                  }}
                >
                  <button
                    type="button"
                    className="sp-task-trigger"
                    onClick={() => setActiveFileId(file.id)}
                  >
                    <span className="sp-row-nowrap" style={{ width: '100%' }}>
                      <span className={pillClass(file)}>{file.ext.toUpperCase()}</span>
                      <strong className="sp-truncate" dir="auto" title={file.name}>
                        {file.name}
                      </strong>
                    </span>
                  </button>
                  <div className="sp-row-nowrap" style={{ flexShrink: 0 }}>
                    <span className="sp-caption num">{formatBytes(file.sizeBytes)}</span>
                    <span className="sp-caption num">{fmtDate(file.updatedAt)}</span>
                    <Button
                      size="sm"
                      variant="ghost"
                      iconOnly
                      title={t('modules:library.openSystemApp')}
                      onClick={() => void window.studyPlanner.library.openExternal({ id: file.id })}
                    >
                      <Icon name="external-link" size={14} />
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      iconOnly
                      onClick={() =>
                        setRenameTarget({
                          type: 'file',
                          id: file.id,
                          currentName: file.name,
                        })
                      }
                    >
                      <Icon name="edit" size={14} />
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      iconOnly
                      onClick={() => setMoveTarget({ type: 'file', item: file })}
                    >
                      <Icon name="arrow-right" size={14} />
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      iconOnly
                      onClick={() => setDeleteTarget({ type: 'file', item: file })}
                    >
                      <Icon name="trash" size={14} />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <NewFolderModal
        open={newFolderOpen}
        onClose={() => setNewFolderOpen(false)}
        onCreate={async (name) => {
          if (!activeFolderId) return;
          const res = await window.studyPlanner.library.createFolder({
            parentId: activeFolderId,
            name,
          });
          if (res.ok) bumpDataRevision();
          else showToast(t(res.error.messageKey), 'danger');
        }}
      />

      {newDocKind ? (
        <NewDocumentModal
          open
          initialKind={newDocKind}
          onClose={() => setNewDocKind(null)}
          onCreate={async (name, kind) => {
            if (!activeFolderId) return;
            const res = await window.studyPlanner.library.createDocument({
              folderId: activeFolderId,
              name,
              kind,
            });
            if (res.ok) {
              bumpDataRevision();
              setActiveFileId(res.data.id);
            } else {
              showToast(t(res.error.messageKey), 'danger');
            }
          }}
        />
      ) : null}

      <RenameItemModal
        target={renameTarget}
        onClose={() => setRenameTarget(null)}
        onRename={async (type, id, name) => {
          const res =
            type === 'folder'
              ? await window.studyPlanner.library.renameFolder({ id, name })
              : await window.studyPlanner.library.renameFile({ id, name });
          if (res.ok) bumpDataRevision();
          else showToast(t(res.error.messageKey), 'danger');
        }}
      />

      <MoveItemModal
        target={moveTarget}
        allFolders={listing.allFolders}
        onClose={() => setMoveTarget(null)}
        onMove={async (destId) => {
          if (!moveTarget) return;
          const res =
            moveTarget.type === 'folder'
              ? await window.studyPlanner.library.moveFolder({
                  id: moveTarget.item.id,
                  targetParentId: destId,
                })
              : await window.studyPlanner.library.moveFile({
                  id: moveTarget.item.id,
                  targetFolderId: destId,
                });
          if (res.ok) {
            showToast(t('modules:library.movedToast'), 'success');
            bumpDataRevision();
          } else {
            showToast(t(res.error.messageKey), 'danger');
          }
        }}
      />

      <DeleteLibraryItemModal
        target={deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (!deleteTarget) return;
          const res =
            deleteTarget.type === 'folder'
              ? await window.studyPlanner.library.deleteFolder({ id: deleteTarget.item.id })
              : await window.studyPlanner.library.deleteFile({ id: deleteTarget.item.id });
          if (res.ok) bumpDataRevision();
          else showToast(t(res.error.messageKey), 'danger');
        }}
      />

      <DocumentWorkspaceModal
        fileId={activeFileId}
        onClose={() => setActiveFileId(null)}
        onSaved={bumpDataRevision}
        onToast={(msg, tone) => showToast(msg, tone)}
      />
    </div>
  );
}
