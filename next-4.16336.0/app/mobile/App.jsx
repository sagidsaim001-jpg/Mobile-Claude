import { useState, useCallback } from "react";
import Chat from "./screens/Chat.jsx";
import Code from "./screens/Code.jsx";
import Drawer from "./components/Drawer.jsx";
import ProviderSettings from "./screens/ProviderSettings.jsx";

const params = new URLSearchParams(typeof location === "undefined" ? "" : location.search);

export default function App() {
  const [drawerOpen, setDrawerOpen] = useState(params.has("drawer"));
  const [view, setView] = useState(params.get("screen") === "code" ? "code" : "chat");
  const [thread, setThread] = useState(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const openDrawer = useCallback(() => setDrawerOpen(true), []);
  const closeDrawer = useCallback(() => setDrawerOpen(false), []);
  const pickThread = useCallback((t) => { setThread(t); setView("chat"); setDrawerOpen(false); }, []);
  const openCode = useCallback(() => { setView("code"); setDrawerOpen(false); }, []);
  const newChat = useCallback(() => { setThread(null); setView("chat"); setDrawerOpen(false); }, []);
  const openSettings = useCallback(() => { setSettingsOpen(true); setDrawerOpen(false); }, []);

  return (
    <div className="app" data-screen={view === "code" ? "code" : "chat"}>
      {view === "chat" ? <Chat thread={thread} onMenu={openDrawer} onSessionCreated={setThread} /> : <Code onMenu={openDrawer} onOpen={pickThread} />}
      <Drawer open={drawerOpen} onClose={closeDrawer} activeId={thread?.id} onPick={pickThread} onCode={openCode} onNew={newChat} onSettings={openSettings} />
      {settingsOpen ? <ProviderSettings onClose={() => setSettingsOpen(false)} /> : null}
    </div>
  );
}
