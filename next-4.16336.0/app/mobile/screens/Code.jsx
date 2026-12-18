import { useTasks } from "../bridge.js";
import Icon from "../icons.jsx";

/* Code destination on surface-0 (#0b0b0b).
     nav: drawer disc 44 @20 · title centred · trailing capsule 110×44 @309.7
          holding the clock and the 36pt clay avatar
     body: "Devices" 19 tall @140.5 · Add device 135.3×44 @24
           "Sessions" 52 tall @228 · flat 72-tall rows, glyph 20 @26,
           title 16/21.3 @64, sub 15/19 @64, 8pt unread dot at x=408        */

const statusText = (s) => (s === "running" ? "In progress" : s === "done" ? "Completed" : "Waiting");

export default function Code({ onMenu, onOpen }) {
  const tasks = useTasks("code");

  return (
    <>
      <header className="nav">
        <button className="nav-btn" id="drawer-toggle" onClick={onMenu} aria-label="Open navigation">
          <Icon name="Menu" />
        </button>

        <div className="nav-title">Code</div>

        <div className="nav-capsule">
          <button className="nav-capsule__clock" aria-label="Scheduled tasks">
            <Icon name="Clock" />
          </button>
          <button className="nav-capsule__avatar" aria-label="Account">
            OY
          </button>
        </div>
      </header>

      <div className="scroll">
        <div className="code-section">
          <div className="code-label">Devices</div>
          <button className="code-adddev">
            <Icon name="Add" />
            <span>Add device</span>
          </button>
        </div>

        <div className="code-sessions-label">Sessions</div>

        <div className="code-rows">
          {tasks.length === 0 ? (
            <div className="code-empty" role="status">
              No coding sessions are available yet. Connect an agent before starting a real task.
            </div>
          ) : tasks.map((t) => (
            <button key={t.id} className="code-row" onClick={() => onOpen?.(t)}>
              <span className="code-row-glyph" data-tone={t.status}>
                {t.status === "running" ? <Icon name="ArrowClockwise" /> : <i className="code-row-circle" />}
              </span>

              <span className="code-row-body">
                <span className="code-row-title">{t.title}</span>
                <span className="code-row-sub">
                  <span>
                    {statusText(t.status)} · {t.repo}
                  </span>
                  <Icon name="Laptop" />
                </span>
              </span>

              {t.unread && <span className="code-row-dot" aria-label="Unread" />}
            </button>
          ))}
        </div>
      </div>

      <div className="code-float">
        <button className="code-search" aria-label="Search">
          <Icon name="Search" />
        </button>
        <button className="code-new" onClick={() => onOpen?.(null)}>
          <Icon name="Add" />
          <span>New session</span>
        </button>
      </div>
    </>
  );
}
