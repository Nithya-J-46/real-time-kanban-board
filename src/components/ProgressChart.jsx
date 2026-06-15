import React from "react";

function ProgressChart({ tasks = [] }) {
  const total = tasks.length;
  const todoCount = tasks.filter((t) => t.columnId === "todo").length;
  const inProgressCount = tasks.filter((t) => t.columnId === "in_progress").length;
  const doneCount = tasks.filter((t) => t.columnId === "done").length;

  const completionPercentage = total > 0 ? Math.round((doneCount / total) * 100) : 0;

  // Calculate scaling heights for bars (max height 80px)
  const maxCount = Math.max(todoCount, inProgressCount, doneCount, 1);
  const todoHeight = (todoCount / maxCount) * 80;
  const inProgressHeight = (inProgressCount / maxCount) * 80;
  const doneHeight = (doneCount / maxCount) * 80;

  return (
    <div className="progress-panel" data-testid="progress-dashboard">
      <div className="progress-info">
        <div className="progress-title">Completion Progress</div>
        <div className="progress-bar-container">
          <div
            className="progress-bar-fill"
            style={{ width: `${completionPercentage}%` }}
            data-testid="completion-bar"
          />
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.85rem", color: "var(--text-secondary)" }}>
          <span>{doneCount} of {total} tasks completed</span>
          <span className="progress-percentage" data-testid="completion-pct">
            {completionPercentage}%
          </span>
        </div>
      </div>

      <div className="chart-container" aria-label="Task distribution chart">
        <div className="chart-bar-wrapper">
          <div className="chart-bar-track">
            <div
              className="chart-bar-fill todo"
              style={{ height: `${todoHeight}px` }}
              data-testid="chart-bar-todo"
              title={`To Do: ${todoCount}`}
            />
          </div>
          <span className="chart-label">To Do</span>
          <span data-testid="graph-todo-count" style={{ fontSize: "0.8rem", fontWeight: "600" }}>{todoCount}</span>
        </div>

        <div className="chart-bar-wrapper">
          <div className="chart-bar-track">
            <div
              className="chart-bar-fill in_progress"
              style={{ height: `${inProgressHeight}px` }}
              data-testid="chart-bar-in-progress"
              title={`In Progress: ${inProgressCount}`}
            />
          </div>
          <span className="chart-label">Active</span>
          <span data-testid="graph-in-progress-count" style={{ fontSize: "0.8rem", fontWeight: "600" }}>{inProgressCount}</span>
        </div>

        <div className="chart-bar-wrapper">
          <div className="chart-bar-track">
            <div
              className="chart-bar-fill done"
              style={{ height: `${doneHeight}px` }}
              data-testid="chart-bar-done"
              title={`Done: ${doneCount}`}
            />
          </div>
          <span className="chart-label">Done</span>
          <span data-testid="graph-done-count" style={{ fontSize: "0.8rem", fontWeight: "600" }}>{doneCount}</span>
        </div>
      </div>
    </div>
  );
}

export default ProgressChart;
