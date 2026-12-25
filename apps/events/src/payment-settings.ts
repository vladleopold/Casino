import { createHmac, timingSafeEqual } from "node:crypto";

export interface PaymentInstructionsInput {
  beneficiaryLabel: string;
  iban?: string | null;
  paymentLink?: string | null;
  instructions: string;
  active: boolean;
}

export interface PaymentInstructions {
  beneficiaryLabel: string;
  iban: string | null;
  paymentLink: string | null;
  instructions: string;
  active: boolean;
}

function compact(value?: string | null) {
  return value?.trim() || null;
}

function isValidIban(value: string) {
  const iban = value.replace(/\s+/g, "").toUpperCase();
  if (!/^UA[0-9]{2}[A-Z0-9]{25}$/.test(iban)) return false;
  const rearranged = iban.slice(4) + iban.slice(0, 4);
  let remainder = 0;
  for (const char of rearranged) {
    const expanded = char >= "A" && char <= "Z"
      ? String(char.charCodeAt(0) - 55)
      : char;
    for (const digit of expanded) remainder = (remainder * 10 + Number(digit)) % 97;
  }
  return remainder === 1;
}

export function normalizePaymentInstructions(input: PaymentInstructionsInput): PaymentInstructions {
  const beneficiaryLabel = compact(input.beneficiaryLabel);
  const iban = compact(input.iban)?.replace(/\s+/g, "").toUpperCase() ?? null;
  const paymentLink = compact(input.paymentLink);
  const instructions = compact(input.instructions) ?? "";

  if (!beneficiaryLabel) throw new Error("beneficiary_required");
  if (!iban && !paymentLink) throw new Error("payment_destination_required");
  if (iban && !isValidIban(iban)) throw new Error("invalid_iban");
  if (paymentLink) {
    let parsed: URL;
    try { parsed = new URL(paymentLink); } catch { throw new Error("invalid_payment_link"); }
    if (parsed.protocol !== "https:") throw new Error("invalid_payment_link");
  }
  if (beneficiaryLabel.length > 120 || instructions.length > 1000) {
    throw new Error("payment_instructions_too_long");
  }

  return { beneficiaryLabel, iban, paymentLink, instructions, active: Boolean(input.active) };
}

export function isServiceKeyAuthorized(configuredKey: string | undefined, suppliedKey: unknown) {
  if (!configuredKey || typeof suppliedKey !== "string") return false;
  const expected = Buffer.from(configuredKey, "utf8");
  const supplied = Buffer.from(suppliedKey, "utf8");
  return supplied.length === expected.length && timingSafeEqual(supplied, expected);
}

export function verifyBankSignature(secret: string | undefined, body: unknown, header: unknown) {
  if (!secret || typeof header !== "string" || !body || typeof body !== "object") return false;
  const match = /^sha256=([a-f0-9]{64})$/.exec(header);
  if (!match) return false;
  const expected = createHmac("sha256", secret).update(JSON.stringify(body)).digest();
  const supplied = Buffer.from(match[1], "hex");
  return supplied.length === expected.length && timingSafeEqual(supplied, expected);
}

export function canManuallyMatchBankDeposit(
  bankEvent: { amountMinor: number; currency: string; senderLast4: string; occurredAt: string | Date },
  deposit: { amount: number; currency: string; senderLast4?: string | null; createdAt: string | Date }
) {
  const eventTime = new Date(bankEvent.occurredAt).getTime();
  const depositTime = new Date(deposit.createdAt).getTime();
  return bankEvent.currency === "UAH" &&
    deposit.currency === "UAH" &&
    Number.isSafeInteger(bankEvent.amountMinor) &&
    Number.isFinite(eventTime) && Number.isFinite(depositTime) &&
    Number.isFinite(deposit.amount) && deposit.amount > 0 &&
    Number.isSafeInteger(Math.round(deposit.amount * 100)) &&
    Math.round(deposit.amount * 100) === bankEvent.amountMinor &&
    deposit.currency === bankEvent.currency &&
    deposit.senderLast4 === bankEvent.senderLast4 &&
    Math.abs(eventTime - depositTime) <= 30 * 60 * 1000;
}

export function buildBankStatementListQuery(status: string | undefined, requestedLimit: number) {
  const params: unknown[] = [];
  const filters: string[] = [];
  if (status && status !== "all") {
    params.push(status);
    filters.push(`status = $${params.length}`);
  }
  params.push(Math.max(1, Math.min(250, Math.trunc(requestedLimit || 80))));
  return {
    sql: `${filters.length ? `WHERE ${filters.join(" AND ")} ` : ""}ORDER BY received_at DESC LIMIT $${params.length}`,
    params
  };
}
