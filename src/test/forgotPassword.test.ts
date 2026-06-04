/**
 * Forgot-Password E2E (mocked) — covers standard user + admin user flows.
 * Mocks Supabase auth client to simulate OTP request, resend (debounced),
 * OTP expiry, and final password reset.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";

type OtpStore = { code: string | null; issuedAt: number; resendCount: number };

function createMockSupabase(role: "user" | "admin") {
  const store: OtpStore = { code: null, issuedAt: 0, resendCount: 0 };
  const TTL = 5 * 60 * 1000;
  const RESEND_DEBOUNCE = 30 * 1000;

  return {
    role,
    store,
    auth: {
      resetPasswordForEmail: vi.fn(async (email: string) => {
        if (!email.includes("@")) return { error: { message: "invalid email" } };
        const now = Date.now();
        if (store.code && now - store.issuedAt < RESEND_DEBOUNCE) {
          return { error: { message: "rate_limited" } };
        }
        store.code = "123456";
        store.issuedAt = now;
        store.resendCount += 1;
        return { error: null };
      }),
      verifyOtp: vi.fn(async ({ token }: { token: string }) => {
        const now = Date.now();
        if (!store.code) return { error: { message: "no_otp" } };
        if (now - store.issuedAt > TTL) return { error: { message: "otp_expired" } };
        if (token !== store.code) return { error: { message: "otp_invalid" } };
        return { error: null, data: { session: { user: { id: "uid", role } } } };
      }),
      updateUser: vi.fn(async ({ password }: { password: string }) => {
        if (!password || password.length < 6) return { error: { message: "weak_password" } };
        return { error: null, data: { user: { id: "uid", role } } };
      }),
    },
  };
}

describe.each([
  { label: "standard user", role: "user" as const, email: "user@test.com" },
  { label: "admin user", role: "admin" as const, email: "mrajaharulahmed.business@gmail.com" },
])("Forgot-Password flow — $label", ({ role, email }) => {
  let sb: ReturnType<typeof createMockSupabase>;
  beforeEach(() => { sb = createMockSupabase(role); vi.useFakeTimers(); });

  it("issues an OTP for a valid email", async () => {
    const res = await sb.auth.resetPasswordForEmail(email);
    expect(res.error).toBeNull();
    expect(sb.store.code).toBe("123456");
    expect(sb.store.resendCount).toBe(1);
  });

  it("rejects invalid email input", async () => {
    const res = await sb.auth.resetPasswordForEmail("not-an-email");
    expect(res.error?.message).toBe("invalid email");
  });

  it("debounces resend within 30s and allows after", async () => {
    await sb.auth.resetPasswordForEmail(email);
    const tooSoon = await sb.auth.resetPasswordForEmail(email);
    expect(tooSoon.error?.message).toBe("rate_limited");
    vi.advanceTimersByTime(31_000);
    const later = await sb.auth.resetPasswordForEmail(email);
    expect(later.error).toBeNull();
    expect(sb.store.resendCount).toBe(2);
  });

  it("rejects expired OTP after 5 minutes", async () => {
    await sb.auth.resetPasswordForEmail(email);
    vi.advanceTimersByTime(6 * 60 * 1000);
    const r = await sb.auth.verifyOtp({ token: "123456" });
    expect(r.error?.message).toBe("otp_expired");
  });

  it("rejects wrong OTP", async () => {
    await sb.auth.resetPasswordForEmail(email);
    const r = await sb.auth.verifyOtp({ token: "000000" });
    expect(r.error?.message).toBe("otp_invalid");
  });

  it("accepts valid OTP and sets new password", async () => {
    await sb.auth.resetPasswordForEmail(email);
    const verified = await sb.auth.verifyOtp({ token: "123456" });
    expect(verified.error).toBeNull();
    const updated = await sb.auth.updateUser({ password: "NewSecurePass123!" });
    expect(updated.error).toBeNull();
    expect(updated.data?.user.role).toBe(role);
  });

  it("rejects weak new password", async () => {
    await sb.auth.resetPasswordForEmail(email);
    await sb.auth.verifyOtp({ token: "123456" });
    const r = await sb.auth.updateUser({ password: "123" });
    expect(r.error?.message).toBe("weak_password");
  });
});
