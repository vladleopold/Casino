import test from "node:test";
import assert from "node:assert/strict";
import { getFinanceAdminBootstrapEmail } from "../src/finance-admin-bootstrap-policy.ts";

test("does not bootstrap a privileged account when the email is unset", () => {
  assert.equal(getFinanceAdminBootstrapEmail(undefined), null);
  assert.equal(getFinanceAdminBootstrapEmail(null), null);
  assert.equal(getFinanceAdminBootstrapEmail("   "), null);
});

test("normalizes an explicitly configured bootstrap email", () => {
  assert.equal(getFinanceAdminBootstrapEmail(" Admin@Example.COM "), "admin@example.com");
});
