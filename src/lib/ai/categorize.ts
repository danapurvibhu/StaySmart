import { IssuePriority } from "@prisma/client";
import OpenAI from "openai";
import type { AiIssueResult, IssueInput } from "@/lib/types";

const rules = [
  { category: "WiFi", department: "IT Support", priority: IssuePriority.MEDIUM, keywords: ["wifi", "internet", "network", "router", "login"] },
  { category: "Electrical", department: "Electrical", priority: IssuePriority.HIGH, keywords: ["power", "electric", "wire", "spark", "fan", "light"] },
  { category: "Plumbing", department: "Facilities", priority: IssuePriority.HIGH, keywords: ["water", "leak", "toilet", "washroom", "tap"] },
  { category: "Cleanliness", department: "Facilities", priority: IssuePriority.MEDIUM, keywords: ["dust", "dirty", "garbage", "clean", "smell"] },
  { category: "Transport", department: "Transport", priority: IssuePriority.MEDIUM, keywords: ["bus", "route", "driver", "stop", "delay"] }
] as const;

export function categorizeWithRules(input: IssueInput): AiIssueResult {
  const text = `${input.title} ${input.description} ${input.roomNumber} ${input.buildingName}`.toLowerCase();
  const matches = rules
    .map((rule) => ({ rule, hits: rule.keywords.filter((keyword) => text.includes(keyword)) }))
    .sort((a, b) => b.hits.length - a.hits.length);

  const winner = matches[0];
  if (!winner || winner.hits.length === 0) {
    return {
      category: input.category || "General Maintenance",
      department: "Facilities",
      priority: IssuePriority.MEDIUM,
      confidence: 0.51,
      explanation: "No strong signal found; routed to Facilities for manual triage."
    };
  }

  return {
    category: winner.rule.category,
    department: winner.rule.department,
    priority: winner.rule.priority,
    confidence: Math.min(0.96, 0.62 + winner.hits.length * 0.12),
    explanation: `Matched ${winner.hits.join(", ")} campus issue signals.`
  };
}

export async function categorizeIssue(input: IssueInput): Promise<AiIssueResult> {
  const fallback = categorizeWithRules(input);
  if (!process.env.OPENAI_API_KEY) return fallback;

  try {
    const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      temperature: 0,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content:
            "Classify a campus maintenance issue. Return JSON: category, priority, department, confidence, explanation. priority is LOW, MEDIUM, HIGH, or URGENT."
        },
        { role: "user", content: JSON.stringify(input) }
      ]
    });

    const parsed = JSON.parse(response.choices[0]?.message.content ?? "{}");
    return {
      category: parsed.category ?? fallback.category,
      department: parsed.department ?? fallback.department,
      priority: parsed.priority ?? fallback.priority,
      confidence: Number(parsed.confidence ?? fallback.confidence),
      explanation: parsed.explanation ?? fallback.explanation
    };
  } catch {
    return fallback;
  }
}
