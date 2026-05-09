export type TaskStatus = "todo" | "in_progress" | "done";

export type PriorityBand = "critical" | "high" | "medium" | "low";

export interface TaskInput {
  title: string;
  description?: string;
  dueDate: string;
  estimateHours: number;
  tags?: string[];
  status?: TaskStatus;
}

export interface Task extends TaskInput {
  id: string;
  createdAt: string;
  updatedAt: string;
  status: TaskStatus;
  tags: string[];
  priorityScore: number;
  priorityBand: PriorityBand;
}

export interface TaskFilter {
  status?: TaskStatus;
  tags?: string[];
  overdueOnly?: boolean;
}

export interface TaskSummary {
  total: number;
  byStatus: Record<TaskStatus, number>;
  overdue: number;
  totalEstimateHours: number;
  averagePriorityScore: number;
  priorityBands: Record<PriorityBand, number>;
}

export interface DailySchedule {
  date: string;
  taskIds: string[];
  totalEstimateHours: number;
}

export interface TaskSnapshot {
  version: 1;
  exportedAt: string;
  tasks: Task[];
}

export type CapacityStatus = "healthy" | "at_risk" | "over_capacity";

export interface TaskHealthReport {
  openTasks: number;
  overdueOpenTasks: number;
  openEstimateHours: number;
  projectedDaysRequired: number;
  overloadedTaskIds: string[];
  recommendedFocusTaskIds: string[];
  capacityStatus: CapacityStatus;
}
