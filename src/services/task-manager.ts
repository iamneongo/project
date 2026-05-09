import {
  DailySchedule,
  PriorityBand,
  Task,
  TaskFilter,
  TaskInput,
  TaskStatus,
  TaskSummary
} from "../domain/task.js";
import { addDays, isOverdue, toIsoDate } from "../utils/date.js";
import { calculatePriorityScore, toPriorityBand } from "./priority.js";
import { createTaskHealthReport, createTaskSnapshot, loadTasksFromSnapshot } from "./snapshot.js";

function randomId(): string {
  return Math.random().toString(36).slice(2, 10);
}

function emptyStatusMap(): Record<TaskStatus, number> {
  return {
    todo: 0,
    in_progress: 0,
    done: 0
  };
}

function emptyPriorityMap(): Record<PriorityBand, number> {
  return {
    critical: 0,
    high: 0,
    medium: 0,
    low: 0
  };
}

export class TaskManager {
  private readonly tasks: Task[] = [];

  createTask(input: TaskInput, referenceDate = new Date()): Task {
    if (!input.title.trim()) {
      throw new Error("Task title cannot be empty");
    }

    if (input.estimateHours <= 0) {
      throw new Error("Task estimate must be greater than zero");
    }

    const createdAt = referenceDate.toISOString();
    const priorityScore = calculatePriorityScore(input, referenceDate);
    const priorityBand = toPriorityBand(priorityScore);
    const task: Task = {
      id: randomId(),
      title: input.title.trim(),
      description: input.description?.trim(),
      dueDate: input.dueDate,
      estimateHours: input.estimateHours,
      tags: [...new Set((input.tags ?? []).map((tag) => tag.trim()).filter(Boolean))],
      status: input.status ?? "todo",
      createdAt,
      updatedAt: createdAt,
      priorityScore,
      priorityBand
    };

    this.tasks.push(task);

    return task;
  }

  bulkCreate(inputs: TaskInput[], referenceDate = new Date()): Task[] {
    return inputs.map((input) => this.createTask(input, referenceDate));
  }

  getTaskById(taskId: string): Task | undefined {
    return this.tasks.find((task) => task.id === taskId);
  }

  listTasks(filter: TaskFilter = {}, referenceDate = new Date()): Task[] {
    return this.tasks
      .filter((task) => {
        if (filter.status && task.status !== filter.status) {
          return false;
        }

        if (filter.tags?.length) {
          const hasAllTags = filter.tags.every((tag) => task.tags.includes(tag));

          if (!hasAllTags) {
            return false;
          }
        }

        if (filter.overdueOnly && !isOverdue(task.dueDate, referenceDate)) {
          return false;
        }

        return true;
      })
      .sort((left, right) => right.priorityScore - left.priorityScore);
  }

  updateTaskStatus(taskId: string, status: TaskStatus, referenceDate = new Date()): Task {
    const task = this.tasks.find((entry) => entry.id === taskId);

    if (!task) {
      throw new Error(`Task not found: ${taskId}`);
    }

    task.status = status;
    task.updatedAt = referenceDate.toISOString();
    task.priorityScore = calculatePriorityScore(task, referenceDate);
    task.priorityBand = toPriorityBand(task.priorityScore);

    return task;
  }

  getSummary(referenceDate = new Date()): TaskSummary {
    const byStatus = emptyStatusMap();
    const priorityBands = emptyPriorityMap();
    let overdue = 0;
    let totalEstimateHours = 0;
    let totalPriorityScore = 0;

    for (const task of this.tasks) {
      byStatus[task.status] += 1;
      priorityBands[task.priorityBand] += 1;
      totalEstimateHours += task.estimateHours;
      totalPriorityScore += task.priorityScore;

      if (task.status !== "done" && isOverdue(task.dueDate, referenceDate)) {
        overdue += 1;
      }
    }

    return {
      total: this.tasks.length,
      byStatus,
      overdue,
      totalEstimateHours,
      averagePriorityScore: this.tasks.length ? Math.round(totalPriorityScore / this.tasks.length) : 0,
      priorityBands
    };
  }

  exportSnapshot(exportedAt = new Date()) {
    return createTaskSnapshot(this.tasks, exportedAt);
  }

  loadSnapshot(snapshot: Parameters<typeof loadTasksFromSnapshot>[0], referenceDate = new Date()): Task[] {
    const loadedTasks = loadTasksFromSnapshot(snapshot, referenceDate);

    this.tasks.splice(0, this.tasks.length, ...loadedTasks);

    return this.listTasks({}, referenceDate);
  }

  getHealthReport(referenceDate = new Date(), maxHoursPerDay = 6) {
    return createTaskHealthReport(this.tasks, referenceDate, maxHoursPerDay);
  }

  planWeek(referenceDate = new Date(), maxHoursPerDay = 6): DailySchedule[] {
    const schedule: DailySchedule[] = [];
    let currentDate = referenceDate;
    let currentDayTasks: string[] = [];
    let currentHours = 0;

    const openTasks = this.listTasks({ overdueOnly: false }, referenceDate).filter((task) => task.status !== "done");

    for (const task of openTasks) {
      if (currentHours > 0 && currentHours + task.estimateHours > maxHoursPerDay) {
        schedule.push({
          date: toIsoDate(currentDate),
          taskIds: currentDayTasks,
          totalEstimateHours: currentHours
        });

        currentDate = addDays(currentDate, 1);
        currentDayTasks = [];
        currentHours = 0;
      }

      currentDayTasks.push(task.id);
      currentHours += task.estimateHours;
    }

    if (currentDayTasks.length > 0) {
      schedule.push({
        date: toIsoDate(currentDate),
        taskIds: currentDayTasks,
        totalEstimateHours: currentHours
      });
    }

    return schedule;
  }
}
