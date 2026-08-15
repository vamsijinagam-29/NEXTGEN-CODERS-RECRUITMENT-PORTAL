import { describe, expect, it } from "vitest";
import { FOOTER_COPY, FOOTER_EMAIL, FOOTER_WHATSAPP_LABEL, FOOTER_WHATSAPP_URL } from "./SiteFooter";

describe("SiteFooter", () => {
  it("keeps the requested contact and attribution details", () => {
    expect(FOOTER_EMAIL).toBe("official.ngcoders@gmail.com");
    expect(FOOTER_WHATSAPP_URL).toBe("https://wa.me/917993973091");
    expect(FOOTER_WHATSAPP_LABEL).toContain("7993973091");
    expect(FOOTER_COPY).toContain("© 2026 NextGen Coders");
    expect(FOOTER_COPY).toContain("Designed and developed by Team NextGen Coders");
  });
});
