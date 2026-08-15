import { timingSafeEqual } from "node:crypto";
import type { UserRole } from "../drizzle/schema";

export const roleLoginProfiles = {
  Founder: { usernameKey: "ROLE_LOGIN_FOUNDER_USERNAME", passwordKey: "ROLE_LOGIN_FOUNDER_PASSWORD", name: "Vamsi Jinagam", email: "founder@nextgencoders.local", openId: "role-login:founder" },
  FPTM: { usernameKey: "ROLE_LOGIN_FPTM_USERNAME", passwordKey: "ROLE_LOGIN_FPTM_PASSWORD", name: "Team Members", email: "fptm@nextgencoders.local", openId: "role-login:fptm" },
  "FPTM-RamyaSree": { usernameKey: "ROLE_LOGIN_RAMYASREE_USERNAME", passwordKey: "ROLE_LOGIN_RAMYASREE_PASSWORD", name: "Ramya Sree", email: "ramyasree@nextgencoders.local", openId: "role-login:ramyasree" },
  "FPTM-Akash": { usernameKey: "ROLE_LOGIN_AKASH_USERNAME", passwordKey: "ROLE_LOGIN_AKASH_PASSWORD", name: "Akash", email: "akash@nextgencoders.local", openId: "role-login:akash" },
  "Super Admin": { usernameKey: "ROLE_LOGIN_ADMIN_USERNAME", passwordKey: "ROLE_LOGIN_ADMIN_PASSWORD", name: "Vamsi Jinagam", email: "admin@nextgencoders.local", openId: "role-login:admin" },
} as const satisfies Record<Exclude<UserRole, "user">, { usernameKey: string; passwordKey: string; name: string; email: string; openId: string }>;

function safeEqual(left: string, right: string) {
  const leftBuffer = Buffer.from(left);
  const rightBuffer = Buffer.from(right);
  return leftBuffer.length === rightBuffer.length && timingSafeEqual(leftBuffer, rightBuffer);
}

export function authenticateRoleLogin(username: string, password: string, expectedRole?: Exclude<UserRole, "user">) {
  for (const [role, profile] of Object.entries(roleLoginProfiles) as Array<[Exclude<UserRole, "user">, typeof roleLoginProfiles[Exclude<UserRole, "user">]]>) {
    if (expectedRole && role !== expectedRole) continue;
    const configuredUsername = process.env[profile.usernameKey] ?? "";
    const configuredPassword = process.env[profile.passwordKey] ?? "";
    if (configuredUsername && configuredPassword && safeEqual(username.trim(), configuredUsername) && safeEqual(password, configuredPassword)) return { role, ...profile };
  }
  return null;
}
