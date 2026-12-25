"use client";

import { useEffect, useState } from "react";

interface PaymentSettings {
  beneficiaryLabel: string;
  iban: string | null;
  paymentLink: string | null;
  instructions: string;
  active: boolean;
}

export function PaymentInstructionsPanel() {
  const [settings, setSettings] = useState<PaymentSettings>({
    beneficiaryLabel: "",
    iban: "",
    paymentLink: "",
    instructions: "",
    active: false
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let alive = true;
    void fetch("/api/operator/payment-instructions", { cache: "no-store" })
      .then(async (response) => {
        const payload = await response.json().catch(() => null);
        if (!response.ok) throw new Error(payload?.message ?? "Не вдалося завантажити реквізити.");
        return payload?.instructions as PaymentSettings | null;
      })
      .then((value) => {
        if (alive && value) setSettings(value);
      })
      .catch((error) => {
        if (alive) setMessage(error instanceof Error ? error.message : "Помилка завантаження.");
      })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, []);

  const update = (key: keyof PaymentSettings, value: string | boolean) => {
    setSettings((current) => ({ ...current, [key]: value }));
  };

  const save = async () => {
    setSaving(true);
    setMessage("");
    try {
      const response = await fetch("/api/operator/payment-instructions", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(settings)
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok || !payload?.ok) throw new Error(payload?.error ?? payload?.message ?? "Не вдалося зберегти.");
      setSettings(payload.instructions);
      setMessage("Реквізити збережено. Вони відображатимуться гравцям після активації.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Помилка збереження.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <article className="slotcity-wallet-card" aria-labelledby="payment-instructions-title">
      <div className="slotcity-wallet-card-toolbar">
        <div>
          <span className="slotcity-wallet-kicker">SUPER ADMIN · PAYMENT CONFIG</span>
          <h2 id="payment-instructions-title">Єдині реквізити поповнення</h2>
          <p>Зміни застосовуються до всіх гравців. Повний номер картки та CVV тут не зберігаються.</p>
        </div>
        <label>
          <input type="checkbox" checked={settings.active} onChange={(event) => update("active", event.target.checked)} />
          Активні для гравців
        </label>
      </div>

      {loading ? <p>Завантаження налаштувань…</p> : (
        <div className="slotcity-deposit-grid">
          <label className="slotcity-registration-field">
            <span>Отримувач</span>
            <input value={settings.beneficiaryLabel} maxLength={120} onChange={(event) => update("beneficiaryLabel", event.target.value)} placeholder="Юридична назва отримувача" />
          </label>
          <label className="slotcity-registration-field">
            <span>IBAN</span>
            <input value={settings.iban ?? ""} maxLength={64} onChange={(event) => update("iban", event.target.value)} placeholder="UA…" autoComplete="off" />
          </label>
          <label className="slotcity-registration-field">
            <span>Захищене посилання на оплату (HTTPS)</span>
            <input type="url" value={settings.paymentLink ?? ""} maxLength={500} onChange={(event) => update("paymentLink", event.target.value)} placeholder="https://…" />
          </label>
          <label className="slotcity-registration-field">
            <span>Інструкція гравцю</span>
            <textarea value={settings.instructions} maxLength={1000} rows={3} onChange={(event) => update("instructions", event.target.value)} />
          </label>
        </div>
      )}

      <div className="slotcity-wallet-card-toolbar">
        <small>Секрети банку та повні карткові реквізити сюди не вводити.</small>
        <button type="button" className="slotcity-cta slotcity-cta-primary" disabled={loading || saving} onClick={() => void save()}>
          {saving ? "Зберігаємо…" : "Зберегти реквізити"}
        </button>
      </div>
      {message ? <p role="status">{message}</p> : null}
    </article>
  );
}
