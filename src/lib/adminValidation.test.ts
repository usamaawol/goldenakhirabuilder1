import { describe, expect, it } from "vitest";
import {
  AdminValidationError, normalizeAnnouncementInput, normalizeContentInput, normalizeFeedbackInput, normalizeOptionalHttpsUrl,
} from "./adminValidation";

describe("admin validation", () => {
  it("accepts a bounded feedback submission and rejects invalid categories or empty text", () => {
    expect(normalizeFeedbackInput({ category: "bug", subject: "  Login issue  ", message: "  Details  " }))
      .toEqual({ category: "bug", subject: "Login issue", message: "Details" });
    expect(() => normalizeFeedbackInput({ category: "admin", subject: "x", message: "y" }))
      .toThrow(AdminValidationError);
    expect(() => normalizeFeedbackInput({ category: "bug", subject: "", message: "y" }))
      .toThrow(AdminValidationError);
  });

  it("only permits HTTPS cover image URLs", () => {
    expect(normalizeOptionalHttpsUrl("https://example.test/cover.png")).toBe("https://example.test/cover.png");
    expect(normalizeOptionalHttpsUrl("http://example.test/cover.png")).toBeNull();
    expect(normalizeOptionalHttpsUrl("javascript:alert(1)")).toBeNull();
    expect(normalizeOptionalHttpsUrl("")).toBeNull();
  });

  it("validates educational content and announcement fields", () => {
    const content = normalizeContentInput({
      type: "lesson", category: "quran", status: "draft", title: "  Lesson  ",
      description: "", content: "Body", reference: "", coverImageUrl: "",
    });
    expect(content).toMatchObject({ title: "Lesson", status: "draft", coverImageUrl: null });
    expect(() => normalizeContentInput({
      type: "unsupported", category: "quran", status: "draft", title: "x",
      description: "", content: "Body", reference: "", coverImageUrl: "",
    })).toThrow(AdminValidationError);
    expect(() => normalizeAnnouncementInput({ title: "Hi", body: "Body", type: "reminder", status: "published" }))
      .not.toThrow();
    expect(() => normalizeAnnouncementInput({ title: "Hi", body: "", type: "reminder", status: "published" }))
      .toThrow(AdminValidationError);
  });
});
