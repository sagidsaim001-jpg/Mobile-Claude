import { useEffect, useState, useCallback } from "react";

/**
 * Production mobile transport.
 *
 * Android owns an explicit action allow-list exposed as MobileClaudeAndroid.
 * No sample sessions, mock task arrays, or successful fake send responses are
 * provided here. An action that Android has not implemented fails visibly.
 */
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
    call(action, params)
      .then((result) => {
        if (active) setItems(Array.isArray(result) ? result : []);
      })
      .catch((reason) => {
        if (active) setError(reason.message || String(reason));
      });
    return () => { active = false; };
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
  useEffect(() => {
    let active = true;
    if (!id) {
      setItems([]);
      return () => { active = false; };
    }
    call("messages.list", { sessionId: id })
      .then((result) => { if (active) setItems(Array.isArray(result) ? result : []); })
      .catch(() => { if (active) setItems([]); });
    return () => { active = false; };
  }, [id]);
  return items;
}

export function useComposer(initial = "") {
  const [value, setValue] = useState(initial);
  const onChange = useCallback((event) => setValue(event.target.value), []);
  const reset = useCallback(() => setValue(""), []);
  return { value, setValue, onChange, reset };
}

export default { call, useThreads, useTasks, useMessages, useComposer };
