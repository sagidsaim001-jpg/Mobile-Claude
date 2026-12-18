import Icon from "../icons.jsx";
import { useThreads } from "../bridge.js";

/* Left drawer, 320 wide on #101010.
     bar     "Claude" serif 24 at x=20, search disc 44 at x=256
     rows    48 tall from y=118, glyph 20 at x=27, label 15pt later
     footer  "View all" 44 tall, then avatar 44 at x=30 and the solid
             "New session" pill 131×44 at x=156                                    */

const DESTINATIONS = [
  { id: "projects", label: "Projects", icon: "Projects" },
  { id: "code", label: "Code", icon: "Code" },
  { id: "artifacts", label: "Artifacts", icon: "Artifacts" },
  { id: "scheduled", label: "Scheduled tasks", icon: "Clock" },
];

export default function Drawer({ open, onClose, activeId, onPick, onCode, onNew }) {
  const threads = useThreads();

  return (
    <>
      <div className="scrim" data-open={open} onClick={onClose} aria-hidden={!open} tabIndex={-1} />

      <aside className="drawer" data-open={open} aria-label="Navigation sidebar">
        <div className="drawer-bar">
          <button className="drawer-brand" onClick={onNew}>
            Claude
          </button>
          <button className="drawer-search" aria-label="Search">
            <Icon name="Search" />
          </button>
        </div>

        <div className="drawer-list">
          {DESTINATIONS.map((d) => (
            <button
              key={d.id}
              className="drawer-row"
              onClick={d.id === "code" ? onCode : undefined}
            >
              <span className="drawer-glyph">
                <Icon name={d.icon} />
              </span>
              <span className="drawer-row-title">{d.label}</span>
            </button>
          ))}

          <div className="drawer-label">Recent</div>

          {threads.map((t) => (
            <button
              key={t.id}
              className="drawer-row"
              aria-current={t.id === activeId}
              onClick={() => onPick(t)}
            >
              <span className="drawer-glyph">
                <Icon name={t.kind === "chat" ? "Comment" : "Code"} />
              </span>
              <span className="drawer-row-title">{t.title}</span>
              {t.unread && <span className="drawer-row-dot" aria-label="Unread" />}
            </button>
          ))}
        </div>

        <div className="drawer-foot">
          <button className="drawer-viewall">
            View all
            <Icon name="CaretRight" />
          </button>

          <div className="drawer-base">
            <span className="drawer-avatar">OY</span>
            <button className="drawer-new" onClick={onNew}>
              <Icon name="Add" />
              <span>New session</span>
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
