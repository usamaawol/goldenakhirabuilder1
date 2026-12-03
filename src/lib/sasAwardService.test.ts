import { describe, expect, it } from "vitest";
import { requestSasAward } from "./sasAwardService";

const validRequest = {
  userId: "user-1",
  activityId: "azkar:user-1:morning:2026-06-15",
  activityType: "azkar" as const,
  dateKey: "2026-06-15",
  points: 20,
};

describe("trusted SAS award boundary", () => {
  it("returns unavailable for a well-formed activity without writing a score", async () => {
    await expect(requestSasAward(validRequest)).resolves.toEqual({
      status: "unavailable",
      messageKey: "sasAwardUnavailable",
    });
  });

  it("rejects invalid, empty, or negative award requests", async () => {
    await expect(requestSasAward({ ...validRequest, userId: "" })).resolves.toMatchObject({
      status: "rejected",
      messageKey: "sasAwardInvalid",
    });
    await expect(requestSasAward({ ...validRequest, points: 0 })).resolves.toMatchObject({
      status: "rejected",
    });
    await expect(requestSasAward({ ...validRequest, dateKey: "" })).resolves.toMatchObject({
      status: "rejected",
    });
    await expect(requestSasAward({ ...validRequest, dateKey: "2026-02-30" })).resolves.toMatchObject({
      status: "rejected",
    });
    await expect(requestSasAward({ ...validRequest, activityType: "unknown" as never })).resolves.toMatchObject({
      status: "rejected",
    });
  });
});
