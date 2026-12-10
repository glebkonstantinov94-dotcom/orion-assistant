import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import LiveApp from "./live/LiveApp";
import "./styles/fonts.css";
import "./styles/tokens.css";
import "./styles/design-system.css";
import "./styles/app.css";
import "./live/live.css";

const path = window.location.pathname;
const isLive = ["/team", "/admin", "/demo"].some((p) => path.startsWith(p));

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>{isLive ? <LiveApp /> : <App />}</React.StrictMode>,
);
