import { useState } from "react";
import Composer from "../components/Composer.jsx";
import Spark from "../components/Spark.jsx";
import Icon from "../icons.jsx";
import { call, useMessages } from "../bridge.js";

function Block({ block }) {
  if (block.kind === "tool") {
    return (
      <button className="msg-tool" type="button">
        <span className="msg-tool-glyph"><Icon name="CommandLinePrompt" /></span>
        <span className="msg-tool-label">{block.detail || block.name}</span>
        <span className="msg-tool-caret"><Icon name="CaretRight" /></span>
      </button>
    );
  }
  if (block.kind === "code") {
    return <div className="code"><div className="code-lang">{block.lang}</div><pre className="code-body">{block.text}</pre></div>;
  }
  return <p>{block.text}</p>;
}

export default function Chat({ thread, onMenu, onSessionCreated }) {
  const { items: messages, refresh } = useMessages(thread?.id);
  const [draft, setDraft] = useState("");
  const [sendError, setSendError] = useState("");
  const [sending, setSending] = useState(false);
  const empty = messages.length === 0;

  const send = async () => {
    const text = draft.trim();
    if (!text || sending) return;
    setSending(true);
    setSendError("");
    try {
      const result = await call("session.send", { sessionId: thread?.id ?? null, text });
      setDraft("");
      if (!thread?.id && result.sessionId) onSessionCreated?.({ id: result.sessionId, title: text.slice(0, 52) });
      else await refresh();
      window.dispatchEvent(new Event("mobile:sessions-updated"));
    } catch (error) {
      setSendError(error.message || "Message could not be sent.");
    } finally {
      setSending(false);
    }
  };

  const composer = (
    <>
      {sendError ? <div className="composer-error" role="alert">{sendError}</div> : null}
      {sending ? <div className="agent-status" role="status">Claude is working…</div> : null}
      <Composer variant={empty ? "home" : "thread"} value={draft}
        onChange={(event) => setDraft(event.target.value)} onSend={send}
        placeholder="Message your configured AI provider" model="Claude" />
    </>
  );

  if (empty) {
    return (
      <>
        <header className="nav">
          <button className="nav-btn" id="drawer-toggle" onClick={onMenu} aria-label="Open navigation"><Icon name="Menu" /></button>
          <div className="nav-title">Mobile Claude Code</div>
          <button className="nav-btn" style={{ marginInlineStart: "auto" }} aria-label="Session options"><Icon name="DotsHorizontal" /></button>
        </header>
        <div className="empty">
          <div className="empty-mark"><Spark size={36} /></div>
          <h1 className="empty-title">Your coding workspace starts here</h1>
          <p className="empty-subtitle">Connect your Anthropic API key to start a real AI session.</p>
        </div>
        {composer}
      </>
    );
  }

  return (
    <>
      <header className="nav nav--thread">
        <button className="nav-btn" id="drawer-toggle" onClick={onMenu} aria-label="Open navigation"><Icon name="Menu" /></button>
        <div className="nav-thread">
          <span className="nav-thread-title">{thread?.title ?? "Conversation"}</span>
          <span className="nav-thread-sub">Mobile workspace</span>
        </div>
        <div className="nav-capsule nav-capsule--thread">
          <button className="nav-btn nav-btn--usage" aria-label="Usage information"><span className="nav-ring" /></button>
          <button className="nav-btn nav-btn--more" aria-label="More"><Icon name="DotsHorizontal" /></button>
        </div>
      </header>
      <div className="scroll"><div className="thread">
        {messages.map((message, index) => message.role === "user" ? (
          <div key={message.id ?? index} className="msg msg--me">
            <span className="msg-you">You:</span><div className="msg-mine">{message.text}</div>
          </div>
        ) : (
          <div key={message.id ?? index} className="msg">
            <div className="msg-body">{(message.blocks || []).map((block, blockIndex) =>
              <Block key={block.id ?? blockIndex} block={block} />)}</div>
            <div className="msg-actions">
              <button className="msg-action" aria-label="Copy"><Icon name="Copy" /></button>
              <button className="msg-action" aria-label="Read aloud"><Icon name="Speaker" /></button>
            </div>
          </div>
        ))}
      </div></div>
      {composer}
    </>
  );
}
