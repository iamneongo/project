import { describe, expect, it } from "vitest";
import { createTaskReport, TaskManager } from "../src/index.js";

describe("TaskManager", () => {
  it("creates tasks, computes summary, and generates a report", () => {
    const manager = new TaskManager();
    const now = new Date("2026-05-06T09:00:00.000Z");

    manager.bulkCreate(
      [
        {
          title: "Fix production bug",
          description: "Investigate payment retry loop",
          dueDate: "2026-05-06",
          estimateHours: 3,
          tags: ["production", "customer"]
        },
        {
          title: "Ship onboarding updates",
          dueDate: "2026-05-08",
          estimateHours: 5,
          tags: ["customer"],
          status: "in_progress"
        },
        {
          title: "Archive legacy docs",
          dueDate: "2026-05-20",
          estimateHours: 2,
          tags: ["ops"]
        }
      ],
      now
    );

    const tasks = manager.listTasks({}, now);
    const summary = manager.getSummary(now);
    const schedule = manager.planWeek(now, 6);
    const report = createTaskReport(summary, tasks, schedule);

    expect(tasks).toHaveLength(3);
    expect(tasks[0]?.title).toBe("Fix production bug");
    expect(summary.total).toBe(3);
    expect(summary.byStatus.todo).toBe(2);
    expect(summary.byStatus.in_progress).toBe(1);
    expect(summary.priorityBands.critical).toBe(2);
    expect(schedule).toHaveLength(3);
    expect(schedule[0]?.totalEstimateHours).toBe(3);
    expect(report).toContain("# Weekly Task Report");
    expect(report).toContain("Fix production bug");
  });

  it("filters overdue tasks and marks done tasks with zero priority", () => {
    const manager = new TaskManager();
    const now = new Date("2026-05-10T09:00:00.000Z");
    const [task] = manager.bulkCreate(
      [
        {
          title: "Send partner contract",
          dueDate: "2026-05-07",
          estimateHours: 1,
          tags: ["customer"]
        }
      ],
      now
    );

    const overdue = manager.listTasks({ overdueOnly: true }, now);
    expect(overdue).toHaveLength(1);
    expect(overdue[0]?.id).toBe(task?.id);

    const doneTask = manager.updateTaskStatus(task!.id, "done", now);
    expect(doneTask.priorityScore).toBe(0);
    expect(doneTask.priorityBand).toBe("low");
  });

  it("rejects invalid tasks", () => {
    const manager = new TaskManager();

    expect(() =>
      manager.createTask({
        title: "   ",
        dueDate: "2026-05-09",
        estimateHours: 1
      })
    ).toThrow("Task title cannot be empty");

    expect(() =>
      manager.createTask({
        title: "Invalid estimate",
        dueDate: "2026-05-09",
        estimateHours: 0
      })
    ).toThrow("Task estimate must be greater than zero");
  });
});
