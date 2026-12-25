import test from "node:test";
import assert from "node:assert/strict";
import {
  resolveFinanceAdminUser,
  resolveFinanceAdminUsers,
  hasFinanceAdminServiceConfig
} from "../lib/auth/finance-admin-policy.ts";

const fallbackAdmin = {
  adminId: "fallback_1",
  email: "admin@example.com",
  role: "super_admin",
  status: "active",
  createdAt: new Date(0).toISOString(),
  updatedAt: new Date(0).toISOString()
};

test("an unavailable admin list resolves to an empty list, never a local fallback", () => {
  assert.deepEqual(resolveFinanceAdminUsers(undefined), []);
  assert.deepEqual(resolveFinanceAdminUsers(null), []);
});

test("an unavailable admin lookup resolves to no admin", () => {
  assert.equal(resolveFinanceAdminUser(undefined), null);
  assert.equal(resolveFinanceAdminUser(null), null);
});

test("valid service results are preserved", () => {
  assert.deepEqual(resolveFinanceAdminUsers([fallbackAdmin]), [fallbackAdmin]);
  assert.deepEqual(resolveFinanceAdminUser(fallbackAdmin), fallbackAdmin);
});

test("finance admin requests require both the service URL and service key", () => {
  assert.equal(hasFinanceAdminServiceConfig(undefined, "secret"), false);
  assert.equal(hasFinanceAdminServiceConfig("https://auth.example", undefined), false);
  assert.equal(hasFinanceAdminServiceConfig(" ", "secret"), false);
  assert.equal(hasFinanceAdminServiceConfig("https://auth.example", "secret"), true);
});
