import { useState } from "react";
import { Btn, Panel } from "../components/ui";
import { login, type Role } from "./api";

export function LoginLive({ role, onLogin }: { role: Role; onLogin: () => void }) {
  const [code, setCode] = useState(role === "team" ? "PULSAR" : "");
  const [pin, setPin] = useState(role === "team" ? "1111" : "");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await login(role, code, pin);
      window.dispatchEvent(new Event("orion:auth"));
      onLogin();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Не удалось войти");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="login-layout">
      <div className="login-brand">
        <div className="kicker">БОРТОВОЙ ЖУРНАЛ · ДОСТУП</div>
        <div className="title title--hero">
          ОРИОН
          <br />
          <span className="gold">HUD</span>
        </div>
        <p className="opening-copy">
          Платформа олимпиады «Царь горы».
          <br />
          {role === "team" ? "Вход команды по коду и PIN." : role === "admin" ? "Пульт администратора." : "Экран демонстрации."}
        </p>
      </div>

      <Panel className="login-panel">
        <div className="live-login-role">
          <span className="label">РОЛЬ</span>
          <b>{role === "team" ? "КОМАНДА" : role === "admin" ? "АДМИНИСТРАТОР" : "ДЕМО"}</b>
        </div>

        <form onSubmit={submit}>
          <div className="login-fields">
            {role === "team" && (
              <label className="login-field">
                <span className="label">КОД КОМАНДЫ</span>
                <input
                  className="input"
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  placeholder="PULSAR"
                  autoFocus
                />
              </label>
            )}
            <label className="login-field">
              <span className="label">PIN</span>
              <input
                className="input"
                type="password"
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                placeholder="••••"
                autoFocus={role !== "team"}
              />
            </label>
          </div>

          {error && <div className="live-error">{error}</div>}

          <Btn variant="primary" className="login-submit" disabled={busy}>
            {busy ? "Вход…" : "Войти"}
          </Btn>
        </form>

        <div className="login-hint">
          {role === "team" ? (
            <>
              Демо-коды: PULSAR / KLINOK / VEGA / ARGO / SIRIUS / ORION
              <br />
              PIN: 1111 / 2222 / 3333 / 4444 / 5555 / 6666
            </>
          ) : role === "admin" ? (
            <>PIN администратора: 9999</>
          ) : (
            <>PIN демо: 0000</>
          )}
        </div>
      </Panel>
    </div>
  );
}
