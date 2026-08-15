import { describe, expect, it } from "vitest";
import { authenticateRoleLogin, roleLoginProfiles } from "./roleLogin";

describe("role login credentials", () => {
  it("accepts every configured role credential without exposing passwords", () => {
    for (const [role, profile] of Object.entries(roleLoginProfiles)) {
      const result = authenticateRoleLogin(process.env[profile.usernameKey] ?? "", process.env[profile.passwordKey] ?? "");
      expect(result?.role).toBe(role);
      expect(result).not.toHaveProperty("password");
    }
  });

  it("rejects an incorrect password and a mismatched role link", () => {
    expect(authenticateRoleLogin(process.env.ROLE_LOGIN_FOUNDER_USERNAME ?? "", "incorrect-password")).toBeNull();
    expect(authenticateRoleLogin(process.env.ROLE_LOGIN_FOUNDER_USERNAME ?? "", process.env.ROLE_LOGIN_FOUNDER_PASSWORD ?? "", "FPTM")).toBeNull();
    expect(authenticateRoleLogin(process.env.ROLE_LOGIN_FOUNDER_USERNAME ?? "", process.env.ROLE_LOGIN_FOUNDER_PASSWORD ?? "", "Founder")?.role).toBe("Founder");
  });
});
