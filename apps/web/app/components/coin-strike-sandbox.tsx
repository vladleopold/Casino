"use client";

import { useCallback, useEffect, useState } from "react";

interface SandboxRound {
  roundId: string;
  stakeCredits: number;
  payoutCredits: number;
  netCredits: number;
  isWin: boolean;
  rtpBps: number;
  creditsBefore: number;
  creditsAfter: number;
  createdAt: string;
}

interface SandboxProfile {
  credits: number;
  initialCredits: number;
  config: { rtpBps: number };
  stats: {
    rounds: number;
    wageredCredits: number;
    returnedCredits: number;
    actualRtpBps: number | null;
  };
  recentRounds: SandboxRound[];
}

function formatCredits(value: number) {
  return new Intl.NumberFormat("uk-UA").format(value);
}

export function CoinStrikeSandbox() {
  const [profile, setProfile] = useState<SandboxProfile | null>(null);
  const [stake, setStake] = useState(10);
  const [lastRound, setLastRound] = useState<SandboxRound | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSpinning, setIsSpinning] = useState(false);
  const [needsLogin, setNeedsLogin] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadProfile = useCallback(async () => {
    setError(null);
    const response = await fetch("/api/games/coin-strike/sandbox", { cache: "no-store" });
    const payload = (await response.json().catch(() => null)) as
      | { ok?: boolean; error?: string; profile?: SandboxProfile }
      | null;

    if (response.status === 401) {
      setNeedsLogin(true);
      setProfile(null);
      return;
    }
    if (!response.ok || !payload?.ok || !payload.profile) {
      throw new Error(payload?.error ?? "sandbox_unavailable");
    }

    setNeedsLogin(false);
    setProfile(payload.profile);
    setLastRound(payload.profile.recentRounds[0] ?? null);
  }, []);

  useEffect(() => {
    let active = true;
    void loadProfile()
      .catch((reason) => {
        if (active) setError(reason instanceof Error ? reason.message : "sandbox_unavailable");
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [loadProfile]);

  const spin = async () => {
    if (!profile || isSpinning || stake > profile.credits) return;
    setIsSpinning(true);
    setError(null);

    try {
      const response = await fetch("/api/games/coin-strike/sandbox", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          stake,
          idempotencyKey: window.crypto.randomUUID()
        })
      });
      const payload = (await response.json().catch(() => null)) as
        | { ok?: boolean; error?: string; round?: SandboxRound; profile?: SandboxProfile }
        | null;

      if (!response.ok || !payload?.ok || !payload.round || !payload.profile) {
        throw new Error(
          payload?.error === "insufficient_sandbox_credits"
            ? "Недостатньо тестових кредитів."
            : payload?.error ?? "Не вдалося завершити тестовий раунд."
        );
      }

      setLastRound(payload.round);
      setProfile(payload.profile);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Не вдалося завершити тестовий раунд.");
    } finally {
      setIsSpinning(false);
    }
  };

  const panelStyle = {
    border: "1px solid rgba(255,255,255,.12)",
    borderRadius: 18,
    background: "linear-gradient(145deg, rgba(19,27,33,.98), rgba(10,15,20,.98))",
    padding: 20
  } as const;

  return (
    <section style={{ display: "grid", gap: 14, width: "100%" }}>
      <div style={{ ...panelStyle, textAlign: "center" }}>
        <div style={{ color: "#e0b85a", fontSize: 12, fontWeight: 800, letterSpacing: ".16em" }}>
          COIN STRIKE · SANDBOX
        </div>
        <h2 style={{ margin: "8px 0", fontSize: 24 }}>Тестова гра на сервері SlotCity</h2>
        <p style={{ color: "rgba(255,255,255,.68)", margin: "0 auto", maxWidth: 620 }}>
          Спрощена демонстрація серверного раунду. Це не оригінальний клієнт Playson і не гра на гроші.
        </p>
      </div>

      {needsLogin ? (
        <div style={{ ...panelStyle, textAlign: "center" }}>
          <h3>Потрібен вхід</h3>
          <p>Тестові кредити зберігаються окремо для облікового запису.</p>
          <a className="slotcity-cta slotcity-cta-primary" href="/registration?mode=login&next=/game/coin-strike">
            Увійти
          </a>
        </div>
      ) : null}

      {isLoading ? (
        <div style={panelStyle}>Завантажуємо тестовий баланс…</div>
      ) : null}

      {profile ? (
        <>
          <div style={{ ...panelStyle, display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 14 }}>
            <div>
              <div style={{ color: "rgba(255,255,255,.62)", fontSize: 12 }}>ТЕСТОВИЙ БАЛАНС</div>
              <strong style={{ display: "block", fontSize: 28, color: "#e9c36b" }}>
                {formatCredits(profile.credits)}
              </strong>
              <span style={{ color: "rgba(255,255,255,.52)", fontSize: 12 }}>кредитів · не мають грошової вартості</span>
            </div>
            <div>
              <div style={{ color: "rgba(255,255,255,.62)", fontSize: 12 }}>ТЕОРЕТИЧНИЙ RTP</div>
              <strong style={{ display: "block", fontSize: 28 }}>{(profile.config.rtpBps / 100).toFixed(2)}%</strong>
              <span style={{ color: "rgba(255,255,255,.52)", fontSize: 12 }}>параметр sandbox</span>
            </div>
            <div>
              <div style={{ color: "rgba(255,255,255,.62)", fontSize: 12 }}>ФАКТИЧНИЙ RTP</div>
              <strong style={{ display: "block", fontSize: 28 }}>
                {profile.stats.actualRtpBps === null ? "—" : `${(profile.stats.actualRtpBps / 100).toFixed(2)}%`}
              </strong>
              <span style={{ color: "rgba(255,255,255,.52)", fontSize: 12 }}>{profile.stats.rounds} раундів</span>
            </div>
          </div>

          <div style={{ ...panelStyle, display: "grid", gap: 16 }}>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 10 }}>
              {(lastRound?.isWin ? ["COIN", "STRIKE", "COIN"] : lastRound ? ["COIN", "—", "—"] : ["COIN", "STRIKE", "COIN"]).map((symbol, index) => (
                <div key={index} style={{
                  minHeight: 104,
                  display: "grid",
                  placeItems: "center",
                  border: "1px solid rgba(224,184,90,.3)",
                  borderRadius: 12,
                  background: "radial-gradient(circle, rgba(224,184,90,.16), rgba(255,255,255,.025))",
                  color: "#e9c36b",
                  fontSize: 19,
                  fontWeight: 900
                }}>
                  {isSpinning ? "•••" : symbol}
                </div>
              ))}
            </div>

            {lastRound ? (
              <div style={{ textAlign: "center" }}>
                <strong style={{ color: lastRound.isWin ? "#84d6aa" : "rgba(255,255,255,.8)", fontSize: 18 }}>
                  {lastRound.isWin ? `Тестовий виграш +${formatCredits(lastRound.netCredits)}` : `Раунд завершено: ${formatCredits(lastRound.netCredits)}`}
                </strong>
                <div style={{ color: "rgba(255,255,255,.55)", fontSize: 12, marginTop: 4 }}>
                  Повернення: {formatCredits(lastRound.payoutCredits)} · Ставка: {formatCredits(lastRound.stakeCredits)}
                </div>
              </div>
            ) : (
              <div style={{ color: "rgba(255,255,255,.64)", textAlign: "center" }}>
                Один тестовий виграш повертає 2× ставку; імовірність налаштована сервером відповідно до RTP.
              </div>
            )}

            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, justifyContent: "center" }}>
              {[10, 25, 50, 100].map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setStake(value)}
                  disabled={isSpinning}
                  aria-pressed={stake === value}
                  style={{
                    padding: "9px 14px",
                    borderRadius: 999,
                    border: stake === value ? "1px solid #e0b85a" : "1px solid rgba(255,255,255,.16)",
                    color: stake === value ? "#e9c36b" : "#fff",
                    background: stake === value ? "rgba(224,184,90,.12)" : "rgba(255,255,255,.04)",
                    cursor: "pointer"
                  }}
                >
                  {value} кредитів
                </button>
              ))}
            </div>

            <button
              type="button"
              className="slotcity-cta slotcity-cta-primary"
              onClick={() => void spin()}
              disabled={isSpinning || profile.credits < stake}
              style={{ justifySelf: "center", minWidth: 220 }}
            >
              {isSpinning ? "Виконуємо серверний раунд…" : `Грати · ${stake} кредитів`}
            </button>
            {profile.credits < stake ? <p style={{ textAlign: "center" }}>Тестових кредитів недостатньо для цієї ставки.</p> : null}
          </div>

          <div style={panelStyle}>
            <h3 style={{ marginTop: 0 }}>Останні тестові раунди</h3>
            {profile.recentRounds.length ? profile.recentRounds.slice(0, 8).map((round) => (
              <div key={round.roundId} style={{
                display: "grid",
                gridTemplateColumns: "minmax(0, 1fr) auto auto",
                gap: 12,
                alignItems: "center",
                padding: "10px 0",
                borderTop: "1px solid rgba(255,255,255,.08)"
              }}>
                <span style={{ color: "rgba(255,255,255,.72)" }}>
                  {new Date(round.createdAt).toLocaleString("uk-UA")}
                </span>
                <span>{formatCredits(round.stakeCredits)} / {formatCredits(round.payoutCredits)}</span>
                <strong style={{ color: round.netCredits >= 0 ? "#84d6aa" : "#f0a0a0" }}>
                  {round.netCredits > 0 ? "+" : ""}{formatCredits(round.netCredits)}
                </strong>
              </div>
            )) : <p style={{ color: "rgba(255,255,255,.56)" }}>Поки немає зіграних раундів.</p>}
          </div>
        </>
      ) : null}

      {error ? (
        <div role="alert" style={{ ...panelStyle, borderColor: "rgba(244,140,140,.45)", color: "#ffd0d0" }}>
          {error}
        </div>
      ) : null}

      <p style={{ color: "rgba(255,255,255,.48)", fontSize: 11, textAlign: "center", margin: 0 }}>
        SANDBOX ONLY · Кредити не можна придбати, переказати або обміняти на гроші. Раунди не змінюють основний баланс SlotCity.
      </p>
    </section>
  );
}
