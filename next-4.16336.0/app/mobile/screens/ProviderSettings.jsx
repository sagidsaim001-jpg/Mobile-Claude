import { useEffect, useState } from "react";
import { call } from "../bridge.js";

export default function ProviderSettings({ onClose }) {
  const [apiKey, setApiKey] = useState("");
  const [model, setModel] = useState("claude-sonnet-4-5-20250929");
  const [configured, setConfigured] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    call("provider.status").then((status) => {
      if (!active) return;
      setConfigured(Boolean(status.configured));
      if (status.model) setModel(status.model);
    }).catch((reason) => { if (active) setError(reason.message); });
    return () => { active = false; };
  }, []);

  const save = async () => {
    if (apiKey.trim().length < 20) {
      setError("Enter a valid Anthropic API key.");
      return;
    }
    setBusy(true); setError(""); setNotice("");
    try {
      const status = await call("provider.configure", { apiKey: apiKey.trim(), model: model.trim() });
      setConfigured(Boolean(status.configured));
      setApiKey("");
      setNotice("API key saved securely on this device.");
    } catch (reason) {
      setError(reason.message || "Could not save provider settings.");
    } finally { setBusy(false); }
  };

  const clear = async () => {
    setBusy(true); setError(""); setNotice("");
    try {
      await call("provider.clear");
      setConfigured(false); setApiKey("");
      setNotice("Saved API key removed from this device.");
    } catch (reason) { setError(reason.message || "Could not remove API key."); }
    finally { setBusy(false); }
  };

  return (
    <div className="settings-scrim" role="presentation" onClick={onClose}>
      <section className="provider-panel" role="dialog" aria-modal="true" aria-labelledby="provider-title" onClick={(event) => event.stopPropagation()}>
        <div className="provider-head">
          <div><div className="provider-kicker">SETTINGS</div><h2 id="provider-title">AI Provider</h2></div>
          <button className="provider-close" onClick={onClose} aria-label="Close settings">×</button>
        </div>
        <p className="provider-copy">Connect your Anthropic API account. Your key is encrypted with Android Keystore and is not stored in browser storage.</p>
        <label className="provider-label" htmlFor="provider-model">Model ID</label>
        <input id="provider-model" className="provider-input" value={model} onChange={(event) => setModel(event.target.value)} placeholder="claude-sonnet-4-5-20250929" />
        <label className="provider-label" htmlFor="provider-key">Anthropic API key</label>
        <input id="provider-key" className="provider-input" type="password" autoComplete="off" value={apiKey} onChange={(event) => setApiKey(event.target.value)} placeholder={configured ? "Saved key is hidden. Enter to replace." : "Paste your API key"} />
        {configured ? <p className="provider-state">Provider connected. Saved key is never displayed.</p> : <p className="provider-state">Not connected</p>}
        {notice ? <p className="provider-notice" role="status">{notice}</p> : null}
        {error ? <p className="provider-error" role="alert">{error}</p> : null}
        <button className="provider-save" disabled={busy || apiKey.trim().length < 20} onClick={save}>{busy ? "Saving…" : "Save and connect"}</button>
        {configured ? <button className="provider-remove" disabled={busy} onClick={clear}>Remove saved API key</button> : null}
        <p className="provider-footnote">API usage may be billed by Anthropic. This app does not include free API credits.</p>
      </section>
    </div>
  );
}
