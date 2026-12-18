import { useEffect, useState, useCallback } from "react";

/** Requests are routed to the packaged Android allow-list. */
export async function call(action, params = {}) {
  const nativeBridge = globalThis.MobileClaudeAndroid;
  if (!nativeBridge || typeof nativeBridge.call !== "function") {
    throw new Error("Android native bridge is unavailable. Open this app inside the installed Android application.");
  }
  let result;
  try {
    result = JSON.parse(nativeBridge.call(action, JSON.stringify(params)));
  } catch (error) {
    throw new Error(error?.message || "Invalid response from Android bridge.");
  }
  if (!result || result.ok !== true) {
    throw new Error(result?.error?.message || result?.error || "Android action failed.");
  }
  return result.data ?? result;
}

function useActionList(action, params = {}) {
  const [items, setItems] = useState([]);
  const [error, setError] = useState(null);
  useEffect(() => {
    let active = true;
    const load = () => call(action, params)
      .then((result) => {
        if (active) setItems(Array.isArray(result) ? result : (Array.isArray(result?.items) ? result.items : []));
      })
      .catch((reason) => { if (active) setError(reason.message || String(reason)); });
    load();
    window.addEventListener("mobile:sessions-updated", load);
    return () => {
      active = false;
      window.removeEventListener("mobile:sessions-updated", load);
    };
  }, [action, JSON.stringify(params)]);
  return { items, error };
}

export function useThreads() {
  return useActionList("sessions.list").items;
}

export function useTasks(kind) {
  return useActionList("tasks.list", kind ? { kind } : {}).items;
}

export function useMessages(id) {
  const [items, setItems] = useState([]);
  const refresh = useCallback(async () => {
    if (!id) { setItems([]); return []; }
    const result = await call("messages.list", { sessionId: id });
    const next = Array.isArray(result?.items) ? result.items : [];
    setItems(next);
    return next;
  }, [id]);
  useEffect(() => {
    let active = true;
    if (!id) { setItems([]); return () => { active = false; }; }
    call("messages.list", { sessionId: id })
      .then((result) => { if (active) setItems(Array.isArray(result?.items) ? result.items : []); })
      .catch(() => { if (active) setItems([]); });
    return () => { active = false; };
  }, [id]);
  return { items, refresh };
}

export function useComposer(initial = "") {
  const [value, setValue] = useState(initial);
  const onChange = useCallback((event) => setValue(event.target.value), []);
  const reset = useCallback(() => setValue(""), []);
  return { value, setValue, onChange, reset };
}

export default { call, useThreads, useTasks, useMessages, useComposer };
