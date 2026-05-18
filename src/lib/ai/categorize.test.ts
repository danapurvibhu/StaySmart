import { describe, expect, it } from "vitest";
import { IssuePriority } from "@prisma/client";
import { categorizeWithRules } from "./categorize";

describe("categorizeWithRules", () => {
  it("routes water leaks to Plumbing", () => {
    const result = categorizeWithRules({
      title: "Water leak",
      description: "There is water leaking near the lab electric panel.",
      roomNumber: "CSE-204",
      buildingName: "Computer Science Block"
    });

    expect(result.category).toBe("Plumbing");
    expect(result.priority).toBe(IssuePriority.HIGH);
    expect(result.confidence).toBeGreaterThan(0.7);
  });

  it("routes bus delays to Transport", () => {
    const result = categorizeWithRules({
      title: "Bus delayed",
      description: "The route shuttle did not arrive at the stop.",
      roomNumber: "Main Gate",
      buildingName: "Transport Hub"
    });

    expect(result.category).toBe("Transport");
  });

  it("returns a useful fallback when no keywords match", () => {
    const result = categorizeWithRules({
      title: "Need help",
      description: "Something needs attention near campus.",
      roomNumber: "Q-1",
      buildingName: "Quadrangle"
    });

    expect(result.category).toBe("General Maintenance");
    expect(result.confidence).toBeLessThan(0.6);
  });
});
