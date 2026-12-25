"use client";

import { useEffect, useState } from "react";

interface PendingDeposit {
  depositId: string;
  amount: number;
  currency: string;
  senderLast4?: string | null;
  status: string;
  createdAt: string;
  userId: string;
}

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
  const [pendingDeposits, setPendingDeposits] = useState<PendingDeposit[]>([]);
  const [selectedDeposits, setSelectedDeposits] = useState<Record<string, string>>({});
  const [workingId, setWorkingId] = useState<string | null>(null);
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
    void fetch("/api/operator/payments?limit=250", { cache: "no-store" })
      .then(async (response) => {
        const payload = await response.json().catch(() => null);
        if (!response.ok) throw new Error(payload?.message ?? "Не вдалося завантажити заявки.");
        return Array.isArray(payload?.requests) ? payload.requests as PendingDeposit[] : [];
      })
      .then((value) => { if (alive) setPendingDeposits(value.filter((item) => item.status === "pending")); })
      .catch((error) => { if (alive) setMessage(error instanceof Error ? error.message : "Помилка завантаження заявок."); });
    return () => { alive = false; };
  }, [status, refresh]);

  return (
    <article className="slotcity-wallet-card" aria-labelledby="bank-statement-events-title">
      <div className="slotcity-wallet-card-toolbar">
        <div>
          <span className="slotcity-wallet-kicker">BANK RECONCILIATION</span>
          <h2 id="bank-statement-events-title">Банківські операції</h2>
          <p>Автоматичного зарахування немає. Перед підтвердженням звірте суму, валюту, час і останні 4 цифри картки.</p>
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
                  <td>
                    {event.description || event.externalId}
                    {event.status === "review" || event.status === "unmatched" || event.status === "received" ? (
                      <div className="slotcity-bank-manual-match">
                        <label>
                          <span>Очікуюча заявка</span>
                          <select
                            value={selectedDeposits[event.externalId] ?? ""}
                            onChange={(change) => setSelectedDeposits((current) => ({ ...current, [event.externalId]: change.target.value }))}
                          >
                            <option value="">Оберіть заявку…</option>
                            {pendingDeposits.map((deposit) => (
                              <option key={deposit.depositId} value={deposit.depositId}>
                                {deposit.depositId} · {deposit.amount} {deposit.currency} · •••• {deposit.senderLast4 ?? "не вказано"}
                              </option>
                            ))}
                          </select>
                        </label>
                        <button
                          type="button"
                          className="slotcity-cta slotcity-cta-primary"
                          disabled={!selectedDeposits[event.externalId] || workingId === event.externalId}
                          onClick={async () => {
                            const depositId = selectedDeposits[event.externalId];
                            if (!depositId) return;
                            const selectedDeposit = pendingDeposits.find((item) => item.depositId === depositId);
                            if (!selectedDeposit) {
                              setMessage("Заявка більше не доступна. Оновіть список.");
                              return;
                            }
                            const confirmed = window.confirm(
                              `Підтвердити зарахування ${formatAmount(event.amountMinor, event.currency)}?\\n\\nБанківська операція: ${event.externalId}\\nЗаявка: ${depositId}\\nВідправник: •••• ${event.senderLast4}\\nСума заявки: ${selectedDeposit.amount} ${selectedDeposit.currency}\\n\\nПеревірте фактичне надходження у банківській виписці. Після підтвердження кошти буде зараховано на баланс.`
                            );
                            if (!confirmed) return;
                            setWorkingId(event.externalId);
                            setMessage("");
                            try {
                              const response = await fetch("/api/operator/bank-statement-events", {
                                method: "POST",
                                headers: { "content-type": "application/json" },
                                body: JSON.stringify({ externalId: event.externalId, depositId })
                              });
                              const payload = await response.json().catch(() => null);
                              if (!response.ok) throw new Error(payload?.error ?? payload?.message ?? "Не вдалося підтвердити платіж.");
                              setSelectedDeposits((current) => {
                                const next = { ...current };
                                delete next[event.externalId];
                                return next;
                              });
                              setRefresh((value) => value + 1);
                            } catch (error) {
                              setMessage(error instanceof Error ? error.message : "Помилка підтвердження.");
                            } finally {
                              setWorkingId(null);
                            }
                          }}
                        >
                          {workingId === event.externalId ? "Підтвердження…" : "Підтвердити вручну"}
                        </button>
                      </div>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </article>
  );
}
