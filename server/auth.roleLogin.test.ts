import { describe, expect, it, vi } from "vitest";
import type { TrpcContext } from "./_core/context";

const upsertUser = vi.fn(async () => undefined);
vi.mock("./db", async () => ({ ...(await vi.importActual<typeof import("./db")>("./db")), upsertUser }));
const { appRouter } = await import("./routers");

function contextFor() {
  const cookie = vi.fn();
  return { context: { user: null, req: { protocol: "https", headers: {} } as TrpcContext["req"], res: { cookie } as unknown as TrpcContext["res"] }, cookie };
}

describe("auth.roleLogin", () => {
  it("creates a Founder session for the correct role link", async () => {
    const { context, cookie } = contextFor();
    const caller = appRouter.createCaller(context);
    const result = await caller.auth.roleLogin({ role: "Founder", username: process.env.ROLE_LOGIN_FOUNDER_USERNAME ?? "", password: process.env.ROLE_LOGIN_FOUNDER_PASSWORD ?? "" });
    expect(result).toMatchObject({ success: true, role: "Founder", redirect: "/founder" });
    expect(upsertUser).toHaveBeenCalledWith(expect.objectContaining({ role: "Founder", openId: "role-login:founder" }));
    expect(cookie).toHaveBeenCalled();
  });

  it("rejects wrong passwords and credentials used on another role link", async () => {
    const { context } = contextFor();
    const caller = appRouter.createCaller(context);
    await expect(caller.auth.roleLogin({ role: "Founder", username: process.env.ROLE_LOGIN_FOUNDER_USERNAME ?? "", password: "incorrect-password" })).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    await expect(caller.auth.roleLogin({ role: "FPTM", username: process.env.ROLE_LOGIN_FOUNDER_USERNAME ?? "", password: process.env.ROLE_LOGIN_FOUNDER_PASSWORD ?? "" })).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });
});
