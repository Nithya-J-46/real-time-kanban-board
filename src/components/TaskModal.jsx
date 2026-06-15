import React, { useState, useEffect } from "react";

function TaskModal({ isOpen, onClose, onSubmit, task = null, defaultColumnId = "todo" }) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState("Medium");
  const [category, setCategory] = useState("Feature");
  const [attachments, setAttachments] = useState([]);
  const [fileError, setFileError] = useState("");

  useEffect(() => {
    if (task) {
      setTitle(task.title || "");
      setDescription(task.description || "");
      setPriority(task.priority || "Medium");
      setCategory(task.category || "Feature");
      setAttachments(task.attachments || []);
      setFileError("");
    } else {
      setTitle("");
      setDescription("");
      setPriority("Medium");
      setCategory("Feature");
      setAttachments([]);
      setFileError("");
    }
  }, [task, isOpen]);

  if (!isOpen) return null;

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // Supported formats: images and PDFs
    const allowedTypes = [
      "image/png",
      "image/jpeg",
      "image/jpg",
      "image/gif",
      "image/svg+xml",
      "application/pdf"
    ];

    if (!allowedTypes.includes(file.type)) {
      setFileError("Invalid file type. Supported formats: JPG, PNG, GIF, SVG, PDF.");
      return;
    }

    setFileError("");
    const reader = new FileReader();
    reader.onload = () => {
      setAttachments((prev) => [
        ...prev,
        {
          name: file.name,
          type: file.type,
          dataUrl: reader.result
        }
      ]);
    };
    reader.readAsDataURL(file);
  };

  const removeAttachment = (indexToRemove) => {
    setAttachments((prev) => prev.filter((_, idx) => idx !== indexToRemove));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim()) return;

    const taskData = {
      title,
      description,
      priority,
      category,
      attachments,
      columnId: task ? task.columnId : defaultColumnId
    };

    if (task) {
      taskData.id = task.id;
    }

    onSubmit(taskData);
    onClose();
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3 className="modal-title">{task ? "Edit Task" : "Create New Task"}</h3>
          <button className="modal-close" onClick={onClose} aria-label="Close modal">&times;</button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="form-group">
              <label htmlFor="task-title" className="form-label">Title *</label>
              <input
                id="task-title"
                type="text"
                className="form-control"
                placeholder="Enter task title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="task-desc" className="form-label">Description</label>
              <textarea
                id="task-desc"
                className="form-control"
                placeholder="Enter task description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="task-priority" className="form-label">Priority</label>
                <div className="select-wrapper">
                  <select
                    id="task-priority"
                    className="form-control select-control"
                    value={priority}
                    onChange={(e) => setPriority(e.target.value)}
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="task-category" className="form-label">Category</label>
                <div className="select-wrapper">
                  <select
                    id="task-category"
                    className="form-control select-control"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                  >
                    <option value="Bug">Bug</option>
                    <option value="Feature">Feature</option>
                    <option value="Enhancement">Enhancement</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Attachments</label>
              <label className="file-upload-area" htmlFor="task-file">
                <span className="upload-icon">📁</span>
                <span className="upload-text">Click to upload files (Images or PDFs)</span>
                <input
                  id="task-file"
                  type="file"
                  className="upload-input"
                  onChange={handleFileChange}
                  accept="image/*,application/pdf"
                />
              </label>
              {fileError && <div className="error-message" id="file-error">{fileError}</div>}

              {attachments.length > 0 && (
                <div style={{ marginTop: "1rem" }}>
                  <div style={{ fontSize: "0.875rem", fontWeight: "600", marginBottom: "0.5rem" }}>
                    Uploaded Files ({attachments.length}):
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                    {attachments.map((file, idx) => (
                      <div
                        key={idx}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          background: "rgba(255,255,255,0.04)",
                          padding: "0.5rem",
                          borderRadius: "6px",
                          border: "1px solid var(--border-color)"
                        }}
                      >
                        <span style={{ fontSize: "0.825rem", textOverflow: "ellipsis", overflow: "hidden", whiteSpace: "nowrap", maxWidth: "80%" }}>
                          {file.name}
                        </span>
                        <button
                          type="button"
                          onClick={() => removeAttachment(idx)}
                          style={{
                            background: "none",
                            border: "none",
                            color: "var(--color-danger)",
                            cursor: "pointer",
                            fontSize: "0.875rem"
                          }}
                          aria-label={`Remove ${file.name}`}
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>

                  {/* Previews for images */}
                  <div className="attachment-preview-container" style={{ marginTop: "0.75rem" }}>
                    {attachments
                      .filter((f) => f.type.startsWith("image/"))
                      .map((file, idx) => (
                        <img
                          key={idx}
                          src={file.dataUrl}
                          alt={`attachment-preview-${idx}`}
                          className="attachment-thumbnail"
                        />
                      ))}
                  </div>
                </div>
              )}
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" id="modal-submit-btn">
              {task ? "Save Changes" : "Create Task"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default TaskModal;
