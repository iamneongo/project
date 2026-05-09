import { Task, TaskHealthReport, TaskSnapshot, TaskStatus } from "../domain/task.js";
import { isOverdue, parseIsoDate } from "../utils/date.js";
import { calculatePriorityScore, toPriorityBand } from "./priority.js";

function cloneTask(task: Task): Task {
  return {
    ...task,
    tags: [...task.tags]
  };
}

function normalizeStatus(status: TaskStatus | undefined): TaskStatus {
  return status ?? "todo";
}

export function createTaskSnapshot(tasks: Task[], exportedAt: Date): TaskSnapshot {
  return {
    version: 1,
    exportedAt: exportedAt.toISOString(),
    tasks: tasks.map((task) => cloneTask(task))
  };
}

export function loadTasksFromSnapshot(snapshot: TaskSnapshot, referenceDate: Date): Task[] {
  if (snapshot.version !== 1) {
    throw new Error(`Unsupported snapshot version: ${snapshot.version}`);
  }

  const seenIds = new Set<string>();

  return snapshot.tasks.map((task) => {
    if (seenIds.has(task.id)) {
      throw new Error(`Duplicate task id in snapshot: ${task.id}`);
    }

    seenIds.add(task.id);
    parseIsoDate(task.dueDate);
    const status = normalizeStatus(task.status);
    const normalizedTask: Task = {
      ...task,
      title: task.title.trim(),
      description: task.description?.trim(),
      status,
      tags: [...new Set(task.tags.map((tag) => tag.trim()).filter(Boolean))]
    };

    if (!normalizedTask.title) {
      throw new Error(`Snapshot task title cannot be empty: ${task.id}`);
    }

    if (normalizedTask.estimateHours <= 0) {
      throw new Error(`Snapshot task estimate must be greater than zero: ${task.id}`);
    }

    normalizedTask.priorityScore = calculatePriorityScore(normalizedTask, referenceDate);
    normalizedTask.priorityBand = toPriorityBand(normalizedTask.priorityScore);

    return normalizedTask;
  });
}

export function createTaskHealthReport(tasks: Task[], referenceDate: Date, maxHoursPerDay: number): TaskHealthReport {
  const openTasks = tasks.filter((task) => task.status !== "done");
  const overdueOpenTasks = openTasks.filter((task) => isOverdue(task.dueDate, referenceDate)).length;
  const openEstimateHours = openTasks.reduce((total, task) => total + task.estimateHours, 0);
  const overloadedTaskIds = openTasks.filter((task) => task.estimateHours > maxHoursPerDay).map((task) => task.id);
  const projectedDaysRequired = openTasks.length === 0 ? 0 : Math.ceil(openEstimateHours / maxHoursPerDay);
  const recommendedFocusTaskIds = [...openTasks]
    .sort((left, right) => right.priorityScore - left.priorityScore)
    .slice(0, 3)
    .map((task) => task.id);

  let capacityStatus: TaskHealthReport["capacityStatus"] = "healthy";

  if (overloadedTaskIds.length > 0 || projectedDaysRequired > 5) {
    capacityStatus = "over_capacity";
  } else if (overdueOpenTasks > 0 || projectedDaysRequired > 3) {
    capacityStatus = "at_risk";
  }

  return {
    openTasks: openTasks.length,
    overdueOpenTasks,
    openEstimateHours,
    projectedDaysRequired,
    overloadedTaskIds,
    recommendedFocusTaskIds,
    capacityStatus
  };
}
