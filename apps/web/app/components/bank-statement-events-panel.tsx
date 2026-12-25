"use client";

import { useEffect, useState } from "react";

interface BankStatementEvent {
  externalId: string;
  amountMinor: number;
  currency: string;
  senderLast4: string;
  occurredAt: string;
  description?: string | null;
  status: "received" | "matched" | "review" | "unmatched";
  depositId?: string | null;
  ledgerEntryId?: string | null;
  receivedAt: string;
  processedAt?: string | null;
}

const statusLabels: Record<BankStatementEvent["status"], string> = {
  received: "Отримано",
  matched: "Зіставлено",
  review: "Потрібна перевірка",
  unmatched: "Не зіставлено"
};

function formatAmount(amountMinor: number, currency: string) {
  return new Intl.NumberFormat("uk-UA", {
    style: "currency",
    currency,
    minimumFractionDigits: 2
  }).format(amountMinor / 100);
}

export function BankStatementEventsPanel() {
  const [status, setStatus] = useState("review");
  const [events, setEvents] = useState<BankStatementEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setMessage("");
    void fetch(`/api/operator/bank-statement-events?status=${encodeURIComponent(status)}&limit=100`, {
      cache: "no-store"
    })
      .then(async (response) => {
        const payload = await response.json().catch(() => null);
        if (!response.ok) throw new Error(payload?.message ?? payload?.error ?? "Не вдалося завантажити банківські операції.");
        return Array.isArray(payload?.events) ? payload.events as BankStatementEvent[] : [];
      })
      .then((value) => { if (alive) setEvents(value); })
      .catch((error) => {
        if (alive) setMessage(error instanceof Error ? error.message : "Помилка завантаження.");
      })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [status, refresh]);

  return (
    <article className="slotcity-wallet-card" aria-labelledby="bank-statement-events-title">
      <div className="slotcity-wallet-card-toolbar">
        <div>
          <span className="slotcity-wallet-kicker">BANK RECONCILIATION</span>
          <h2 id="bank-statement-events-title">Банківські операції</h2>
          <p>Неоднозначні та незнайдені платежі залишаються в черзі до ручної перевірки.</p>
        </div>
        <div className="slotcity-wallet-card-toolbar">
          <label>
            <span>Статус</span>
            <select value={status} onChange={(event) => setStatus(event.target.value)}>
              <option value="review">Потрібна перевірка</option>
              <option value="unmatched">Не зіставлено</option>
              <option value="received">Отримано</option>
              <option value="matched">Зіставлено</option>
              <option value="all">Усі</option>
            </select>
          </label>
          <button type="button" className="slotcity-cta" disabled={loading} onClick={() => setRefresh((value) => value + 1)}>
            Оновити
          </button>
        </div>
      </div>

      {loading ? <p>Завантаження банківських операцій…</p> : null}
      {message ? <p role="alert">{message}</p> : null}
      {!loading && !message && events.length === 0 ? <p>Операцій у цій черзі немає.</p> : null}

      {!loading && events.length > 0 ? (
        <div className="slotcity-wallet-table-wrap">
          <table className="slotcity-wallet-table">
            <thead>
              <tr>
                <th>Дата банку</th>
                <th>Сума</th>
                <th>Картка</th>
                <th>Статус</th>
                <th>Заявка</th>
                <th>Опис</th>
              </tr>
            </thead>
            <tbody>
              {events.map((event) => (
                <tr key={event.externalId}>
                  <td>{new Date(event.occurredAt).toLocaleString("uk-UA")}</td>
                  <td>{formatAmount(event.amountMinor, event.currency)}</td>
                  <td>•••• {event.senderLast4}</td>
                  <td>{statusLabels[event.status]}</td>
                  <td>{event.depositId ?? "—"}</td>
                  <td>{event.description || event.externalId}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </article>
  );
}
