interface WindowTitleBarProps {
  title: string;
  offlineLabel: string;
  platform?: NodeJS.Platform | undefined;
}

export function WindowTitleBar({
  title,
  offlineLabel,
  platform,
}: WindowTitleBarProps): JSX.Element {
  return (
    <div className="sp-titlebar" data-platform={platform ?? 'win32'}>
      <img src="./icon.png" alt="" className="sp-titlebar-icon" draggable={false} />
      <span className="sp-titlebar-name">{title}</span>
      <span className="sp-titlebar-badge">{offlineLabel}</span>
    </div>
  );
}
