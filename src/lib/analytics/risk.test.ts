import { describe, expect, it } from "vitest";
import type { Severity } from "@/lib/types";
import { computeRiskLevel } from "./risk";
import { makeHealth, PID } from "./test-helpers";
import type { Alert } from "./types";

const alert = (severity: Severity): Alert => ({
  id: `${PID}:SPEND_DROP`,
  partnerId: PID,
  rule: "SPEND_DROP",
  severity,
  title: "t",
  message: "m",
  evidence: {},
});

describe("computeRiskLevel", () => {
  it("is high for red health regardless of alerts", () => {
    expect(computeRiskLevel(makeHealth("red", 20), [])).toBe("high");
  });

  it("is high for any high-severity alert, even when green", () => {
    expect(computeRiskLevel(makeHealth("green"), [alert("low"), alert("high")])).toBe("high");
  });

  it("is medium for amber health or a med alert", () => {
    expect(computeRiskLevel(makeHealth("amber", 50), [])).toBe("medium");
    expect(computeRiskLevel(makeHealth("green"), [alert("med")])).toBe("medium");
    expect(computeRiskLevel(makeHealth("amber", 50), [alert("low")])).toBe("medium");
  });

  it("is low for green health with only low or no alerts", () => {
    expect(computeRiskLevel(makeHealth("green"), [])).toBe("low");
    expect(computeRiskLevel(makeHealth("green"), [alert("low")])).toBe("low");
  });
});
