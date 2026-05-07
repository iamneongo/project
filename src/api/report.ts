import { DailySchedule, Task, TaskSummary } from "../domain/task.js";

function linesForSummary(summary: TaskSummary): string[] {
  return [
    `Total tasks: ${summary.total}`,
    `Status: todo=${summary.byStatus.todo}, in_progress=${summary.byStatus.in_progress}, done=${summary.byStatus.done}`,
    `Overdue tasks: ${summary.overdue}`,
    `Total estimate hours: ${summary.totalEstimateHours}`,
    `Average priority score: ${summary.averagePriorityScore}`,
    `Priority bands: critical=${summary.priorityBands.critical}, high=${summary.priorityBands.high}, medium=${summary.priorityBands.medium}, low=${summary.priorityBands.low}`
  ];
}

function linesForTopTasks(tasks: Task[]): string[] {
  if (tasks.length === 0) {
    return ["No tasks available."];
  }

  return tasks.slice(0, 5).map((task, index) => {
    return `${index + 1}. ${task.title} [${task.status}] score=${task.priorityScore} due=${task.dueDate}`;
  });
}

function linesForSchedule(schedule: DailySchedule[]): string[] {
  if (schedule.length === 0) {
    return ["No schedule generated."];
  }

  return schedule.map((day) => `${day.date}: ${day.taskIds.join(", ")} (${day.totalEstimateHours}h)`);
}

export function createTaskReport(summary: TaskSummary, tasks: Task[], schedule: DailySchedule[]): string {
  return [
    "# Weekly Task Report",
    "",
    "## Summary",
    ...linesForSummary(summary),
    "",
    "## Priority Queue",
    ...linesForTopTasks(tasks),
    "",
    "## Suggested Schedule",
    ...linesForSchedule(schedule)
  ].join("\n");
}
