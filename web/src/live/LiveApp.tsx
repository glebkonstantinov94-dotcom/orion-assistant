import { useEffect, useState, type ReactNode } from "react";
import { Screen } from "../components/ui";
import { currentRole, getToken, setToken } from "./api";
import { LoginLive } from "./LoginLive";
import { TeamLive } from "./TeamLive";
import { AdminLive } from "./AdminLive";
import { DemoLive } from "./DemoLive";

export function LiveCanvas({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  const [scale, setScale] = useState(1);

  useEffect(() => {
    const update = () => {
      setScale(Math.min(window.innerWidth / 1600, window.innerHeight / 900));
    };
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  return (
    <div className="live-root">
      <div className="live-scale" style={{ width: 1600 * scale, height: 900 * scale }}>
        <div style={{ transform: `scale(${scale})`, transformOrigin: "top left" }}>
          <Screen app className={className}>
            {children}
          </Screen>
        </div>
      </div>
    </div>
  );
}

export default function LiveApp() {
  const role = currentRole();

  // Локальный помощник для демо/скриншотов: ?token=...
  if (typeof window !== "undefined") {
    const q = new URLSearchParams(window.location.search).get("token");
    const local = ["localhost", "127.0.0.1"].includes(window.location.hostname);
    if (q && local && !getToken()) setToken(q);
  }

  const [token, setTokenState] = useState(getToken());

  useEffect(() => {
    const onAuth = () => setTokenState(getToken());
    window.addEventListener("orion:auth", onAuth);
    return () => window.removeEventListener("orion:auth", onAuth);
  }, []);

  if (!role) {
    return (
      <div className="live-root">
        <div className="live-loading">
          Откройте <b>/team</b>, <b>/admin</b> или <b>/demo</b>.
        </div>
      </div>
    );
  }

  if (!token) {
    return (
      <LiveCanvas className="login-screen">
        <LoginLive role={role} onLogin={() => setTokenState(getToken())} />
      </LiveCanvas>
    );
  }

  return (
    <LiveCanvas>
      {role === "team" ? <TeamLive /> : role === "admin" ? <AdminLive /> : <DemoLive />}
    </LiveCanvas>
  );
}
