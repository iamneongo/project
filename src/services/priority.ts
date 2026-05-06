import { PriorityBand, TaskInput } from "../domain/task.js";
import { diffInDays, parseIsoDate } from "../utils/date.js";

export function calculatePriorityScore(task: TaskInput, referenceDate: Date): number {
  const dueDate = parseIsoDate(task.dueDate);
  const daysUntilDue = diffInDays(referenceDate, dueDate);
  const normalizedEstimate = Math.min(Math.max(task.estimateHours, 1), 16);
  const hasProductionTag = (task.tags ?? []).includes("production");
  const hasCustomerTag = (task.tags ?? []).includes("customer");

  let score = 20;

  if (daysUntilDue <= 0) {
    score += 55;
  } else if (daysUntilDue <= 2) {
    score += 40;
  } else if (daysUntilDue <= 5) {
    score += 25;
  } else if (daysUntilDue <= 10) {
    score += 10;
  }

  score += Math.max(0, 18 - normalizedEstimate) * 1.5;

  if (hasProductionTag) {
    score += 8;
  }

  if (hasCustomerTag) {
    score += 10;
  }

  if (task.status === "done") {
    score = 0;
  } else if (task.status === "in_progress") {
    score += 6;
  }

  return Math.round(score);
}

export function toPriorityBand(score: number): PriorityBand {
  if (score >= 80) {
    return "critical";
  }

  if (score >= 60) {
    return "high";
  }

  if (score >= 35) {
    return "medium";
  }

  return "low";
}
