import { useEffect, useRef, useState } from "react";
import { io, type Socket } from "socket.io-client";
import { fetchState, getToken, type GameState } from "./api";

export function useLive() {
  const [state, setState] = useState<GameState | null>(null);
  const [timer, setTimer] = useState({ running: false, duration: 45, remaining: 45 });
  const [connected, setConnected] = useState(false);
  const socketRef = useRef<Socket | null>(null);

  useEffect(() => {
    const token = getToken();
    if (!token) return;
    let alive = true;

    const socket = io({ transports: ["websocket", "polling"] });
    socketRef.current = socket;

    socket.on("connect", () => {
      setConnected(true);
      socket.emit("join", { token });
    });
    socket.on("disconnect", () => setConnected(false));
    socket.on("state", (s: GameState) => {
      if (!alive) return;
      setState(s);
      setTimer(s.timer);
    });
    socket.on("timer", (t: { running: boolean; duration: number; remaining: number }) => {
      if (!alive) return;
      setTimer(t);
    });

    fetchState()
      .then((s) => {
        if (!alive) return;
        setState(s);
        setTimer(s.timer);
      })
      .catch(() => {});

    return () => {
      alive = false;
      socket.disconnect();
      socketRef.current = null;
    };
  }, []);

  const voiceEnded = () => socketRef.current?.emit("voice-ended");

  return { state, timer, connected, voiceEnded };
}
