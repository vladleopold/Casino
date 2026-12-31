"use client";

import { useEffect, useState } from "react";

interface RtpConfig {
  gameId: "coin-strike";
  mode: "sandbox";
  rtpBps: number;
  updatedBy: string;
  updatedAt: string;
}

interface AdminStats {
  rounds: number;
  wageredCredits: number;
  returnedCredits: number;
  actualRtpBps: number | null;
}

interface RtpPayload {
  config: RtpConfig;
  stats: AdminStats;
}

function formatCredits(value: number) {
  return new Intl.NumberFormat("uk-UA").format(value);
}

export function GamesDashboard({ operator }: { operator: { email: string; role: string } }) {
  const [data, setData] = useState<RtpPayload | null>(null);
  const [rtpValue, setRtpValue] = useState("96.00");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = async () => {
    setError(null);
    const response = await fetch("/api/operator/games/coin-strike/rtp", { cache: "no-store" });
    const payload = (await response.json().catch(() => null)) as
      | ({ ok?: boolean; error?: string } & Partial<RtpPayload>)
      | null;

    if (!response.ok || !payload?.ok || !payload.config || !payload.stats) {
      throw new Error(payload?.error ?? "rtp_load_failed");
    }

    setData({ config: payload.config, stats: payload.stats });
    setRtpValue((payload.config.rtpBps / 100).toFixed(2));
  };

  useEffect(() => {
    let active = true;
    void load()
      .catch((reason) => {
        if (active) setError(reason instanceof Error ? reason.message : "rtp_load_failed");
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const save = async () => {
    const percent = Number(rtpValue);
    if (!Number.isFinite(percent) || percent < 85 || percent > 100) {
      setError("Дозволений діапазон тестового RTP: 85.00–100.00%.");
      return;
    }

    setIsSaving(true);
    setError(null);
    setNotice(null);

    try {
      const response = await fetch("/api/operator/games/coin-strike/rtp", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ rtpBps: Math.round(percent * 100) })
      });
      const payload = (await response.json().catch(() => null)) as
        | { ok?: boolean; error?: string; config?: RtpConfig }
        | null;

      if (!response.ok || !payload?.ok || !payload.config) {
        throw new Error(payload?.error ?? "rtp_save_failed");
      }

      setNotice("Тестовий RTP оновлено. Нове значення застосовується до наступних раундів.");
      await load();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "rtp_save_failed");
    } finally {
      setIsSaving(false);
    }
  };

  const canEdit = operator.role === "super_admin";

  return (
    <section className="slotcity-wallet-shell">
      <aside className="slotcity-wallet-sidebar">
        <div className="slotcity-wallet-brand">
          <strong>WINZ</strong>
          <span>OPS</span>
        </div>

        <nav className="slotcity-wallet-nav">
          <a href="/operator/payments" className="slotcity-wallet-nav-item">Payments</a>
          <a href="/operator/users" className="slotcity-wallet-nav-item">Admin Access</a>
          <a href="/operator/games" className="slotcity-wallet-nav-item is-active">Games · Sandbox</a>
        </nav>

        <div className="slotcity-wallet-support">
          <strong>Game service</strong>
          <span>Server-side sandbox</span>
        </div>

        <div className="slotcity-wallet-admin">
          <div className="slotcity-wallet-admin-avatar">{(operator.email.slice(0, 1) || "A").toUpperCase()}</div>
          <div>
            <strong>{operator.email}</strong>
            <span>{operator.role}</span>
          </div>
        </div>
      </aside>

      <div className="slotcity-wallet-main">
        <header className="slotcity-wallet-topbar">
          <div>
            <h1>Coin Strike · Sandbox</h1>
            <p>Тестовий сервер раундів і параметрів RTP</p>
          </div>
          <button
            type="button"
            className="slotcity-wallet-refresh"
            onClick={() => {
              setIsLoading(true);
              void load().catch((reason) => setError(reason instanceof Error ? reason.message : "rtp_load_failed"))
                .finally(() => setIsLoading(false));
            }}
          >
            Оновити
          </button>
        </header>

        <div className="slotcity-wallet-stat-row" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 12 }}>
          <div className="slotcity-wallet-mini-card">
            <strong>{data ? data.config.rtpBps / 100 + "%" : "—"}</strong>
            <div style={{ color: "var(--slotcity-admin-muted)" }}>Цільовий RTP</div>
          </div>
          <div className="slotcity-wallet-mini-card">
            <strong>{data ? data.stats.rounds.toLocaleString("uk-UA") : "—"}</strong>
            <div style={{ color: "var(--slotcity-admin-muted)" }}>Тестових раундів</div>
          </div>
          <div className="slotcity-wallet-mini-card">
            <strong>{data ? formatCredits(data.stats.wageredCredits) : "—"}</strong>
            <div style={{ color: "var(--slotcity-admin-muted)" }}>Ставлено тест-кредитів</div>
          </div>
          <div className="slotcity-wallet-mini-card">
            <strong>{data && data.stats.actualRtpBps !== null ? (data.stats.actualRtpBps / 100).toFixed(2) + "%" : "—"}</strong>
            <div style={{ color: "var(--slotcity-admin-muted)" }}>Фактичний RTP вибірки</div>
          </div>
        </div>

        <section className="slotcity-wallet-mini-card" style={{ marginTop: 16, padding: 20, maxWidth: 760 }}>
          <h2 style={{ marginTop: 0 }}>Налаштування тестового RTP</h2>
          <p style={{ color: "var(--slotcity-admin-muted)" }}>
            Параметр діє лише на власну демонстраційну модель Coin Strike. Він не змінює RTP зовнішнього провайдера Playson або грошові операції.
          </p>

          <label style={{ display: "grid", gap: 8, maxWidth: 320 }}>
            <span>Цільовий RTP, %</span>
            <input
              type="number"
              min={85}
              max={100}
              step={0.01}
              value={rtpValue}
              disabled={!canEdit || isLoading || isSaving}
              onChange={(event) => setRtpValue(event.target.value)}
              style={{ padding: "12px 14px", borderRadius: 10, border: "1px solid var(--slotcity-admin-border, rgba(255,255,255,.16))", background: "var(--slotcity-admin-panel, #101820)", color: "inherit" }}
            />
          </label>

          <p style={{ color: "var(--slotcity-admin-muted)", fontSize: 13 }}>
            Модель: виграш повертає 2× ставку; шанс виграшу дорівнює половині цільового RTP. Наприклад, 96% RTP = 48% шанс 2×. Значення кожного раунду зберігається окремо.
          </p>

          {!canEdit ? <p>Зміна параметрів доступна лише super_admin.</p> : null}
          {error ? <p role="alert" style={{ color: "#f5a0a0" }}>{error}</p> : null}
          {notice ? <p role="status" style={{ color: "#87d9ad" }}>{notice}</p> : null}

          <button
            type="button"
            className="slotcity-cta slotcity-cta-primary"
            onClick={() => void save()}
            disabled={!canEdit || isLoading || isSaving || !data}
          >
            {isSaving ? "Зберігаємо…" : "Зберегти тестовий RTP"}
          </button>

          {data ? (
            <div style={{ marginTop: 14, color: "var(--slotcity-admin-muted)", fontSize: 12 }}>
              Остання зміна: {new Date(data.config.updatedAt).toLocaleString("uk-UA")} · {data.config.updatedBy}
            </div>
          ) : null}
        </section>

        <div className="slotcity-wallet-mini-card" style={{ marginTop: 16, padding: 18 }}>
          <strong>Режим ізольованої симуляції</strong>
          <p style={{ color: "var(--slotcity-admin-muted)", marginBottom: 0 }}>
            Використовуються окремі таблиці sandbox-кредитів і раундів. Нарахування не впливають на основний баланс, фінансовий ledger, поповнення або виведення.
          </p>
        </div>

        {isLoading ? <p>Завантаження параметрів…</p> : null}
      </div>
    </section>
  );
}

export default GamesDashboard;
