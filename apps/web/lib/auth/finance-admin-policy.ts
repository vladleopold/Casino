export interface FinanceAdminRecord {
  adminId: string;
  email: string;
  role: "super_admin" | "admin";
  status: "active";
  createdBy?: string | null;
  createdAt: string;
  updatedAt: string;
}

export function resolveFinanceAdminUsers(
  admins: FinanceAdminRecord[] | null | undefined
): FinanceAdminRecord[] {
  return admins ?? [];
}

export function resolveFinanceAdminUser(
  admin: FinanceAdminRecord | null | undefined
): FinanceAdminRecord | null {
  return admin ?? null;
}

export function hasFinanceAdminServiceConfig(apiUrl?: string | null, apiKey?: string | null): boolean {
  return Boolean(apiUrl?.trim() && apiKey?.trim());
}
