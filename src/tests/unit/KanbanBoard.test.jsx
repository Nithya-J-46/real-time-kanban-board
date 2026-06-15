import { render, screen, fireEvent, waitFor, act } from "@testing-library/react";
import { vi, expect, test, describe, beforeEach } from "vitest";
import React from "react";
import KanbanBoard from "../../components/KanbanBoard.jsx";

// Mock window.confirm for deletes
window.confirm = vi.fn(() => true);

const socketEvents = {};
const mockSocket = {
  on: vi.fn((event, callback) => {
    socketEvents[event] = callback;
  }),
  emit: vi.fn(),
  disconnect: vi.fn(),
};

vi.mock("socket.io-client", () => {
  return {
    io: vi.fn(() => mockSocket),
  };
});

describe("KanbanBoard Unit Tests", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test("renders Kanban board title", () => {
    render(<KanbanBoard />);
    expect(screen.getByRole("heading", { level: 2, name: /Kanban Board/i })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 3, name: /To Do/i })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 3, name: /In Progress/i })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 3, name: /Done/i })).toBeInTheDocument();
  });

  test("WebSocket syncs tasks correctly", async () => {
    render(<KanbanBoard />);
    
    const sampleTasks = [
      {
        id: "task-xyz",
        title: "Dynamic Task Unit Test",
        description: "Must render in list",
        columnId: "todo",
        priority: "High",
        category: "Feature",
        attachments: []
      }
    ];

    // Simulate connection and synchronization event inside act
    act(() => {
      socketEvents["sync:tasks"](sampleTasks);
    });

    await waitFor(() => {
      expect(screen.getByText("Dynamic Task Unit Test")).toBeInTheDocument();
      expect(screen.getByText("Must render in list")).toBeInTheDocument();
    });
  });

  test("Emits task:create event when new task is created", async () => {
    render(<KanbanBoard />);
    
    // Trigger sync to get past the loading screen inside act
    act(() => {
      socketEvents["sync:tasks"]([]);
    });
    
    // Click global Add Task button
    const addButton = screen.getByTestId("add-task-global-btn");
    fireEvent.click(addButton);

    // Modal should render
    expect(screen.getByText("Create New Task")).toBeInTheDocument();

    // Fill Title
    const titleInput = screen.getByLabelText(/Title/i);
    fireEvent.change(titleInput, { target: { value: "New Unit Task" } });

    // Submit form
    const submitButton = screen.getByText("Create Task");
    fireEvent.click(submitButton);

    // Socket should have emitted task:create with the input data
    expect(mockSocket.emit).toHaveBeenCalledWith(
      "task:create",
      expect.objectContaining({
        title: "New Unit Task",
        columnId: "todo",
        priority: "Medium",
        category: "Feature"
      })
    );
  });
});
