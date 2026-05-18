import { IssueStatus } from "@prisma/client";
import { describe, expect, it } from "vitest";

const forwardTransitions = {
  PENDING: [IssueStatus.IN_PROGRESS, IssueStatus.ESCALATED, IssueStatus.FIXED],
  IN_PROGRESS: [IssueStatus.FIXED, IssueStatus.ESCALATED],
  ESCALATED: [IssueStatus.IN_PROGRESS, IssueStatus.FIXED],
  FIXED: []
};

describe("issue status transitions", () => {
  it("keeps the operational lifecycle explicit", () => {
    expect(forwardTransitions.PENDING).toContain(IssueStatus.IN_PROGRESS);
    expect(forwardTransitions.IN_PROGRESS).toContain(IssueStatus.FIXED);
    expect(forwardTransitions.FIXED).toHaveLength(0);
  });
});
