import React from "react";

function TaskCard({ task, onEdit, onDelete }) {
  const handleDragStart = (e) => {
    e.dataTransfer.setData("text/plain", task.id);
    e.dataTransfer.effectAllowed = "move";
    // Add opacity to the dragging element
    e.currentTarget.style.opacity = "0.4";
  };

  const handleDragEnd = (e) => {
    e.currentTarget.style.opacity = "1";
  };

  const getPriorityBadgeClass = (priority) => {
    switch (priority) {
      case "High":
        return "badge-priority-high";
      case "Medium":
        return "badge-priority-medium";
      case "Low":
        return "badge-priority-low";
      default:
        return "";
    }
  };

  const getCategoryBadgeClass = (category) => {
    switch (category) {
      case "Bug":
        return "badge-cat-bug";
      case "Feature":
        return "badge-cat-feature";
      case "Enhancement":
        return "badge-cat-enhancement";
      default:
        return "";
    }
  };

  return (
    <div
      className="task-card"
      draggable="true"
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      data-testid={`task-card-${task.id}`}
    >
      <div className="task-header">
        <h4 className="task-title">{task.title}</h4>
      </div>

      {task.description && <p className="task-description">{task.description}</p>}

      <div className="task-meta">
        <span className={`badge ${getPriorityBadgeClass(task.priority)}`}>
          {task.priority}
        </span>
        <span className={`badge ${getCategoryBadgeClass(task.category)}`}>
          {task.category}
        </span>
      </div>

      {task.attachments && task.attachments.length > 0 && (
        <div style={{ display: "flex", flexDirection: "column", gap: "0.25rem", marginTop: "0.25rem" }}>
          {/* Render image previews */}
          <div className="attachment-preview-container">
            {task.attachments
              .filter((att) => att.type.startsWith("image/"))
              .map((att, idx) => (
                <img
                  key={idx}
                  src={att.dataUrl}
                  alt={`attachment-${idx}`}
                  className="attachment-thumbnail"
                />
              ))}
          </div>

          {/* Render file names for non-images */}
          {task.attachments
            .filter((att) => !att.type.startsWith("image/"))
            .map((att, idx) => (
              <span key={idx} className="attachment-file-pill" title={att.name}>
                📄 {att.name}
              </span>
            ))}
        </div>
      )}

      <div className="task-actions">
        <button
          className="icon-btn edit"
          onClick={() => onEdit(task)}
          aria-label="Edit task"
          title="Edit Task"
        >
          ✏️
        </button>
        <button
          className="icon-btn delete"
          onClick={() => onDelete(task.id)}
          aria-label="Delete task"
          title="Delete Task"
        >
          🗑️
        </button>
      </div>
    </div>
  );
}

export default TaskCard;
