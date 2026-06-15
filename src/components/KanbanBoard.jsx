import React, { useState, useEffect, useRef } from "react";
import { io } from "socket.io-client";
import TaskCard from "./TaskCard";
import TaskModal from "./TaskModal";
import ProgressChart from "./ProgressChart";

function KanbanBoard() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [socketStatus, setSocketStatus] = useState("disconnected"); // 'connected', 'syncing', 'disconnected'
  
  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [modalColumnId, setModalColumnId] = useState("todo");

  // Drag over tracking
  const [dragOverColumns, setDragOverColumns] = useState({
    todo: false,
    in_progress: false,
    done: false
  });

  const socketRef = useRef(null);

  useEffect(() => {
    setSocketStatus("syncing");
    
    // Connect to WebSocket server
    const backendUrl = import.meta.env.VITE_BACKEND_URL || "http://localhost:5000";
    const socket = io(backendUrl, {
      reconnectionAttempts: 5,
      timeout: 10000
    });
    socketRef.current = socket;

    socket.on("connect", () => {
      console.log("Connected to server");
      setSocketStatus("connected");
    });

    socket.on("disconnect", () => {
      console.log("Disconnected from server");
      setSocketStatus("disconnected");
      setLoading(true);
    });

    socket.on("connect_error", () => {
      setSocketStatus("disconnected");
      setLoading(false);
    });

    // Real-time synchronization event
    socket.on("sync:tasks", (syncTasks) => {
      setTasks(syncTasks);
      setLoading(false);
      setSocketStatus("connected");
    });

    return () => {
      if (socket) {
        socket.disconnect();
      }
    };
  }, []);

  // Task Actions
  const handleCreateTask = (taskData) => {
    if (socketRef.current) {
      setSocketStatus("syncing");
      socketRef.current.emit("task:create", taskData);
    }
  };

  const handleUpdateTask = (taskData) => {
    if (socketRef.current) {
      setSocketStatus("syncing");
      socketRef.current.emit("task:update", taskData);
    }
  };

  const handleDeleteTask = (id) => {
    if (socketRef.current && window.confirm("Are you sure you want to delete this task?")) {
      setSocketStatus("syncing");
      socketRef.current.emit("task:delete", id);
    }
  };

  // Drag and Drop
  const handleDragOver = (e, columnId) => {
    e.preventDefault();
  };

  const handleDragEnter = (e, columnId) => {
    e.preventDefault();
    setDragOverColumns((prev) => ({ ...prev, [columnId]: true }));
  };

  const handleDragLeave = (e, columnId) => {
    setDragOverColumns((prev) => ({ ...prev, [columnId]: false }));
  };

  const handleDrop = (e, columnId) => {
    e.preventDefault();
    setDragOverColumns((prev) => ({ ...prev, [columnId]: false }));
    const taskId = e.dataTransfer.getData("text/plain");
    
    // Find task
    const task = tasks.find((t) => t.id === taskId);
    if (task && task.columnId !== columnId) {
      if (socketRef.current) {
        setSocketStatus("syncing");
        socketRef.current.emit("task:move", { id: taskId, columnId });
      }
    }
  };

  // Modal Triggers
  const openCreateModal = (columnId = "todo") => {
    setEditingTask(null);
    setModalColumnId(columnId);
    setIsModalOpen(true);
  };

  const openEditModal = (task) => {
    setEditingTask(task);
    setIsModalOpen(true);
  };

  const handleModalSubmit = (taskData) => {
    if (editingTask) {
      handleUpdateTask(taskData);
    } else {
      handleCreateTask(taskData);
    }
  };

  const getStatusText = () => {
    switch (socketStatus) {
      case "connected":
        return "Connected & Synced";
      case "syncing":
        return "Syncing Updates...";
      case "disconnected":
      default:
        return "Offline - Disconnected";
    }
  };

  // Group tasks by column
  const getTasksByColumn = (columnId) => {
    return tasks.filter((t) => t.columnId === columnId);
  };

  return (
    <div>
      {loading && (
        <div className="loading-overlay" data-testid="loading-indicator">
          <div className="spinner"></div>
          <div className="loading-text">Synchronizing Kanban Board...</div>
        </div>
      )}

      <header>
        <h2>Kanban Board</h2>
        <div className="sync-status" data-testid="connection-status">
          <span className={`status-dot ${socketStatus}`}></span>
          <span>{getStatusText()}</span>
        </div>
      </header>

      <div className="dashboard-grid" style={{ marginBottom: "2rem", marginTop: "1rem" }}>
        <ProgressChart tasks={tasks} />
        <div className="actions-bar">
          <button
            className="btn btn-primary"
            onClick={() => openCreateModal("todo")}
            data-testid="add-task-global-btn"
          >
            ➕ Add New Task
          </button>
        </div>
      </div>

      <div className="board-columns">
        {/* TO DO COLUMN */}
        <div
          className={`column todo ${dragOverColumns.todo ? "drag-over" : ""}`}
          onDragOver={(e) => handleDragOver(e, "todo")}
          onDragEnter={(e) => handleDragEnter(e, "todo")}
          onDragLeave={(e) => handleDragLeave(e, "todo")}
          onDrop={(e) => handleDrop(e, "todo")}
          data-testid="column-todo"
        >
          <div className="column-header">
            <h3 className="column-title">
              🔵 To Do
            </h3>
            <span className="column-badge" data-testid="todo-count">
              {getTasksByColumn("todo").length}
            </span>
          </div>
          <div className="tasks-list" data-testid="list-todo">
            {getTasksByColumn("todo").map((task) => (
              <TaskCard
                key={task.id}
                task={task}
                onEdit={openEditModal}
                onDelete={handleDeleteTask}
              />
            ))}
            {getTasksByColumn("todo").length === 0 && (
              <div className="empty-state">No tasks here</div>
            )}
          </div>
          <button
            className="btn btn-secondary"
            onClick={() => openCreateModal("todo")}
            style={{ marginTop: "auto" }}
          >
            + Add Task
          </button>
        </div>

        {/* IN PROGRESS COLUMN */}
        <div
          className={`column in_progress ${dragOverColumns.in_progress ? "drag-over" : ""}`}
          onDragOver={(e) => handleDragOver(e, "in_progress")}
          onDragEnter={(e) => handleDragEnter(e, "in_progress")}
          onDragLeave={(e) => handleDragLeave(e, "in_progress")}
          onDrop={(e) => handleDrop(e, "in_progress")}
          data-testid="column-in-progress"
        >
          <div className="column-header">
            <h3 className="column-title">
              🟡 In Progress
            </h3>
            <span className="column-badge" data-testid="in-progress-count">
              {getTasksByColumn("in_progress").length}
            </span>
          </div>
          <div className="tasks-list" data-testid="list-in-progress">
            {getTasksByColumn("in_progress").map((task) => (
              <TaskCard
                key={task.id}
                task={task}
                onEdit={openEditModal}
                onDelete={handleDeleteTask}
              />
            ))}
            {getTasksByColumn("in_progress").length === 0 && (
              <div className="empty-state">No tasks here</div>
            )}
          </div>
          <button
            className="btn btn-secondary"
            onClick={() => openCreateModal("in_progress")}
            style={{ marginTop: "auto" }}
          >
            + Add Task
          </button>
        </div>

        {/* DONE COLUMN */}
        <div
          className={`column done ${dragOverColumns.done ? "drag-over" : ""}`}
          onDragOver={(e) => handleDragOver(e, "done")}
          onDragEnter={(e) => handleDragEnter(e, "done")}
          onDragLeave={(e) => handleDragLeave(e, "done")}
          onDrop={(e) => handleDrop(e, "done")}
          data-testid="column-done"
        >
          <div className="column-header">
            <h3 className="column-title">
              🟢 Done
            </h3>
            <span className="column-badge" data-testid="done-count">
              {getTasksByColumn("done").length}
            </span>
          </div>
          <div className="tasks-list" data-testid="list-done">
            {getTasksByColumn("done").map((task) => (
              <TaskCard
                key={task.id}
                task={task}
                onEdit={openEditModal}
                onDelete={handleDeleteTask}
              />
            ))}
            {getTasksByColumn("done").length === 0 && (
              <div className="empty-state">No tasks here</div>
            )}
          </div>
          <button
            className="btn btn-secondary"
            onClick={() => openCreateModal("done")}
            style={{ marginTop: "auto" }}
          >
            + Add Task
          </button>
        </div>
      </div>

      <TaskModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSubmit={handleModalSubmit}
        task={editingTask}
        defaultColumnId={modalColumnId}
      />
    </div>
  );
}

export default KanbanBoard;
