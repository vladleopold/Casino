import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, test } from "node:test";
import { Pool } from "pg";

const databaseUrl = process.env.STORE_DB_URL;
const adminPool = databaseUrl ? new Pool({ connectionString: databaseUrl }) : null;
const schemaName = `bank_it_${randomUUID().replace(/-/g, "")}`;
let scopedDatabaseUrl: string | undefined;

if (databaseUrl && adminPool) {
  await adminPool.query(`CREATE SCHEMA "${schemaName}"`);
  const parsedUrl = new URL(databaseUrl);
  parsedUrl.searchParams.set("options", `-c search_path=${schemaName}`);
  scopedDatabaseUrl = parsedUrl.toString();
  process.env.STORE_DB_URL = scopedDatabaseUrl;
}
const integrationPool = scopedDatabaseUrl ? new Pool({ connectionString: scopedDatabaseUrl }) : null;

// The module pool is isolated in a disposable schema; dropping it also removes immutable audit fixtures.
const reconciliation = await import("./storefront-auth.js");

after(async () => {
  await integrationPool?.end();
  if (adminPool) {
    await adminPool.query(`DROP SCHEMA IF EXISTS "${schemaName}" CASCADE`);
    await adminPool.end();
  }
});

async function fixture(actorEmail = "finance-test@example.invalid") {
  if (!integrationPool) throw new Error("STORE_DB_URL is required for PostgreSQL integration tests");

  // Ensure the production schema/migrations exist before inserting fixture rows.
  await reconciliation.importBankStatementTransactions([]);

  const suffix = randomUUID().replace(/-/g, "");
  const userId = `it_user_${suffix}`;
  const depositId = `it_deposit_${suffix}`;
  const externalId = `it_bank_${suffix}`;
  const occurredAt = new Date();
  const createdAt = new Date(occurredAt.getTime() - 60_000);

  await integrationPool.query(
    `INSERT INTO storefront_auth_users
      (user_id,email,username,display_name,balance,status)
     VALUES ($1,$2,$3,$3,100,'active')`,
    [userId, `${suffix}@example.invalid`, `it_${suffix.slice(0, 16)}`]
  );
  await integrationPool.query(
    `INSERT INTO storefront_deposit_requests
      (deposit_id,user_id,amount,currency,status,payment_method,payment_provider,
       sender_last4,idempotency_key,created_at,updated_at)
     VALUES ($1,$2,125,'UAH','pending','bank_transfer','privatbank','1234',$3,$4,$4)`,
    [depositId, userId, `idem_${suffix}`, createdAt]
  );
  await reconciliation.importBankStatementTransactions([{
    externalId,
    amountMinor: 12500,
    currency: "UAH",
    senderLast4: "1234",
    occurredAt: occurredAt.toISOString(),
    description: "integration fixture",
    direction: "credit"
  }]);

  return {
    userId, depositId, externalId, actorEmail,
    async cleanup() {
      // Fixtures live in a disposable schema and are removed together after the suite.
    }
  };
}

test("PostgreSQL: matching credits once and replay cannot credit again", { skip: !databaseUrl }, async () => {
  const f = await fixture();
  try {
    const first = await reconciliation.manuallyMatchBankStatementEvent({
      externalId: f.externalId, depositId: f.depositId, approvedBy: f.actorEmail
    });
    assert.equal(first.ok, true);

    const importedAgain = await reconciliation.importBankStatementTransactions([{
      externalId: f.externalId,
      amountMinor: 12500,
      currency: "UAH",
      senderLast4: "1234",
      occurredAt: new Date().toISOString(),
      direction: "credit"
    }]);
    assert.equal(importedAgain.duplicates, 1);

    await assert.rejects(
      reconciliation.manuallyMatchBankStatementEvent({
        externalId: f.externalId, depositId: f.depositId, approvedBy: f.actorEmail
      }),
      /bank_event_already_resolved/
    );

    const state = await integrationPool!.query(
      `SELECT u.balance, d.status, e.status AS event_status,
              (SELECT COUNT(*)::int FROM storefront_balance_ledger WHERE reference_id=d.deposit_id) AS ledger_count,
              (SELECT COUNT(*)::int FROM storefront_bank_reconciliation_audit WHERE external_id=e.external_id) AS audit_count
       FROM storefront_auth_users u
       JOIN storefront_deposit_requests d ON d.user_id=u.user_id
       JOIN storefront_bank_statement_events e ON e.deposit_id=d.deposit_id
       WHERE u.user_id=$1`,
      [f.userId]
    );
    assert.deepEqual(state.rows[0], {
      balance: 225, status: "approved", event_status: "matched", ledger_count: 1, audit_count: 1
    });
  } finally {
    await f.cleanup();
  }
});

test("PostgreSQL: concurrent matches for one bank event credit only once", { skip: !databaseUrl }, async () => {
  const f = await fixture();
  try {
    const results = await Promise.allSettled([
      reconciliation.manuallyMatchBankStatementEvent({
        externalId: f.externalId, depositId: f.depositId, approvedBy: f.actorEmail
      }),
      reconciliation.manuallyMatchBankStatementEvent({
        externalId: f.externalId, depositId: f.depositId, approvedBy: f.actorEmail
      })
    ]);
    assert.equal(results.filter((result) => result.status === "fulfilled").length, 1);
    assert.equal(results.filter((result) => result.status === "rejected").length, 1);

    const state = await integrationPool!.query(
      `SELECT u.balance,
              (SELECT COUNT(*)::int FROM storefront_balance_ledger WHERE reference_id=$2) AS ledger_count
       FROM storefront_auth_users u WHERE u.user_id=$1`,
      [f.userId, f.depositId]
    );
    assert.deepEqual(state.rows[0], { balance: 225, ledger_count: 1 });
  } finally {
    await f.cleanup();
  }
});

test("PostgreSQL: audit failure rolls back ledger, deposit and event changes", { skip: !databaseUrl }, async () => {
  const f = await fixture("rollback@test.invalid");
  try {
    await integrationPool!.query(
      `ALTER TABLE storefront_bank_reconciliation_audit
       ADD CONSTRAINT storefront_bank_audit_test_reject
       CHECK (actor_email <> 'rollback@test.invalid')`
    );
    try {
      await assert.rejects(
        reconciliation.manuallyMatchBankStatementEvent({
          externalId: f.externalId, depositId: f.depositId, approvedBy: f.actorEmail
        })
      );
    } finally {
      await integrationPool!.query(
        "ALTER TABLE storefront_bank_reconciliation_audit DROP CONSTRAINT IF EXISTS storefront_bank_audit_test_reject"
      );
    }

    const state = await integrationPool!.query(
      `SELECT u.balance, d.status, e.status AS event_status,
              (SELECT COUNT(*)::int FROM storefront_balance_ledger WHERE reference_id=d.deposit_id) AS ledger_count,
              (SELECT COUNT(*)::int FROM storefront_bank_reconciliation_audit WHERE external_id=e.external_id) AS audit_count
       FROM storefront_auth_users u
       JOIN storefront_deposit_requests d ON d.user_id=u.user_id
       JOIN storefront_bank_statement_events e ON e.external_id=$2
       WHERE u.user_id=$1`,
      [f.userId, f.externalId]
    );
    assert.deepEqual(state.rows[0], {
      balance: 100, status: "pending", event_status: "review", ledger_count: 0, audit_count: 0
    });
  } finally {
    await integrationPool!.query(
      "ALTER TABLE storefront_bank_reconciliation_audit DROP CONSTRAINT IF EXISTS storefront_bank_audit_test_reject"
    );
    await f.cleanup();
  }
});
