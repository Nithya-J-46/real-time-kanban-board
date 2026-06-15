import { render, screen, waitFor, act } from "@testing-library/react";
import { vi, expect, test, describe, beforeEach } from "vitest";
import React from "react";
import KanbanBoard from "../../components/KanbanBoard";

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

describe("WebSocket Integration Tests", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test("WebSocket connection syncs tasks across multiple events", async () => {
    render(<KanbanBoard />);

    // Initial sync
    const initialTasks = [
      {
        id: "task-i1",
        title: "Integration Task 1",
        description: "Verify integration flow",
        columnId: "todo",
        priority: "Low",
        category: "Bug",
        attachments: []
      }
    ];
    
    act(() => {
      socketEvents["sync:tasks"](initialTasks);
    });

    await waitFor(() => {
      expect(screen.getByText("Integration Task 1")).toBeInTheDocument();
    });

    // Update tasks list by simulating socket broadcasting new array
    const updatedTasks = [
      ...initialTasks,
      {
        id: "task-i2",
        title: "Integration Task 2",
        description: "Second task synced",
        columnId: "in_progress",
        priority: "High",
        category: "Feature",
        attachments: []
      }
    ];
    
    act(() => {
      socketEvents["sync:tasks"](updatedTasks);
    });

    await waitFor(() => {
      expect(screen.getByText("Integration Task 2")).toBeInTheDocument();
      expect(screen.getByTestId("in-progress-count")).toHaveTextContent("1");
    });
  });
});
