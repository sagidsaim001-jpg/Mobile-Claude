import Icon from "../icons.jsx";
import { useThreads } from "../bridge.js";

const DESTINATIONS = [
  { id: "projects", label: "Projects", icon: "Projects" },
  { id: "code", label: "Code", icon: "Code" },
  { id: "artifacts", label: "Artifacts", icon: "Artifacts" },
  { id: "scheduled", label: "Scheduled tasks", icon: "Clock" },
];

export default function Drawer({ open, onClose, activeId, onPick, onCode, onNew, onSettings }) {
  const threads = useThreads();
  return (
    <>
      <div className="scrim" data-open={open} onClick={onClose} aria-hidden={!open} tabIndex={-1} />
      <aside className="drawer" data-open={open} aria-label="Navigation sidebar">
        <div className="drawer-bar">
          <button className="drawer-brand" onClick={onNew}>Claude</button>
          <button className="drawer-search" aria-label="Search"><Icon name="Search" /></button>
        </div>
        <div className="drawer-list">
          {DESTINATIONS.map((d) => (
            <button key={d.id} className="drawer-row" onClick={d.id === "code" ? onCode : undefined}>
              <span className="drawer-glyph"><Icon name={d.icon} /></span>
              <span className="drawer-row-title">{d.label}</span>
            </button>
          ))}
          <button className="drawer-row" onClick={onSettings}>
            <span className="drawer-glyph"><Icon name="Settings" /></span>
            <span className="drawer-row-title">AI Provider settings</span>
          </button>
          <div className="drawer-label">Recent</div>
          {threads.map((t) => (
            <button key={t.id} className="drawer-row" aria-current={t.id === activeId} onClick={() => onPick(t)}>
              <span className="drawer-glyph"><Icon name={t.kind === "chat" ? "Comment" : "Code"} /></span>
              <span className="drawer-row-title">{t.title}</span>
              {t.unread && <span className="drawer-row-dot" aria-label="Unread" />}
            </button>
          ))}
        </div>
        <div className="drawer-foot">
          <button className="drawer-viewall">View all<Icon name="CaretRight" /></button>
          <div className="drawer-base">
            <span className="drawer-avatar">MC</span>
            <button className="drawer-new" onClick={onNew}><Icon name="Add" /><span>New session</span></button>
          </div>
        </div>
      </aside>
    </>
  );
}
