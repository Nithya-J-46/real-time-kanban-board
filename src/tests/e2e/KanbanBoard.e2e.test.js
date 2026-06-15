import { test, expect } from "@playwright/test";

// Helper for HTML5 drag and drop in all browsers
async function dragAndDrop(page, srcTestId, dstTestId) {
  await page.evaluate(({ srcId, dstId }) => {
    const srcEl = document.querySelector(`[data-testid="${srcId}"]`);
    const dstEl = document.querySelector(`[data-testid="${dstId}"]`);
    if (!srcEl || !dstEl) {
      throw new Error(`Elements not found: src=${srcEl}, dst=${dstEl}`);
    }

    const dataTransfer = new DataTransfer();

    // dragstart
    const dragStart = new DragEvent("dragstart", {
      bubbles: true,
      cancelable: true,
      dataTransfer
    });
    srcEl.dispatchEvent(dragStart);

    // dragover
    const dragOver = new DragEvent("dragover", {
      bubbles: true,
      cancelable: true,
      dataTransfer
    });
    dstEl.dispatchEvent(dragOver);

    // drop
    const drop = new DragEvent("drop", {
      bubbles: true,
      cancelable: true,
      dataTransfer
    });
    dstEl.dispatchEvent(drop);

    // dragend
    const dragEnd = new DragEvent("dragend", {
      bubbles: true,
      cancelable: true,
      dataTransfer
    });
    srcEl.dispatchEvent(dragEnd);
  }, { srcId: srcTestId, dstId: dstTestId });
}

test.describe("Kanban Board E2E Tests", () => {
  
  test.beforeEach(async ({ page }) => {
    // Reset server tasks
    const backendUrl = process.env.VITE_BACKEND_URL || "http://localhost:5000";
    await page.request.post(`${backendUrl}/api/reset`);
    // Open the app
    await page.goto("/");
    // Wait for initial sync loading to clear
    await expect(page.getByTestId("loading-indicator")).not.toBeVisible({ timeout: 10000 });
  });

  test("User can add, edit, and delete a task", async ({ page }) => {
    // 1. Create a Task
    await page.getByTestId("add-task-global-btn").click();
    await expect(page.getByText("Create New Task")).toBeVisible();

    await page.fill("#task-title", "E2E Task Title");
    await page.fill("#task-desc", "E2E Task Description");
    await page.selectOption("#task-priority", "High");
    await page.selectOption("#task-category", "Bug");
    
    await page.click("#modal-submit-btn");

    // Assert Task Card is on the board
    const card = page.getByTestId(/task-card-task-/).filter({ hasText: "E2E Task Title" }).first();
    await expect(card).toBeVisible();
    await expect(card.getByText("High")).toBeVisible();
    await expect(card.getByText("Bug")).toBeVisible();

    // 2. Edit Task
    await card.locator(".edit").click();
    await expect(page.getByText("Edit Task")).toBeVisible();
    await page.selectOption("#task-priority", "Medium");
    await page.selectOption("#task-category", "Enhancement");
    await page.click("#modal-submit-btn");

    // Assert changes applied
    await expect(card.getByText("Medium")).toBeVisible();
    await expect(card.getByText("Enhancement")).toBeVisible();

    // 3. Delete Task
    // Mock dialog confirmation
    page.once("dialog", (dialog) => dialog.accept());
    await card.locator(".delete").click();

    // Assert removed
    await expect(card).not.toBeVisible();
  });

  test("File Upload attachment and validation", async ({ page }) => {
    await page.getByTestId("add-task-global-btn").click();
    
    // Upload invalid file type
    await page.setInputFiles("#task-file", {
      name: "sample.txt",
      mimeType: "text/plain",
      buffer: Buffer.from("dummy text content")
    });
    
    // Assert error message
    const errorMsg = page.locator("#file-error");
    await expect(errorMsg).toBeVisible();
    await expect(errorMsg).toHaveText(/Invalid file type/);

    // Upload valid image
    await page.setInputFiles("#task-file", {
      name: "valid-logo.png",
      mimeType: "image/png",
      buffer: Buffer.from("fake image bytes")
    });
    
    // Error should clear and thumbnail preview should show in modal
    await expect(errorMsg).not.toBeVisible();
    await expect(page.locator("img[alt='attachment-preview-0']")).toBeVisible();

    // Submit
    await page.fill("#task-title", "Task with Attachment");
    await page.click("#modal-submit-btn");

    // Assert attachment is rendered on task card
    const card = page.getByTestId(/task-card-task-/).filter({ hasText: "Task with Attachment" }).first();
    await expect(card).toBeVisible();
    await expect(card.locator("img[alt='attachment-0']")).toBeVisible();
  });

  test("Drag and Drop updates headers and progress charts", async ({ page }) => {
    // Get starting counts
    const initialTodoCount = await page.getByTestId("todo-count").innerText();
    const initialDoneCount = await page.getByTestId("done-count").innerText();

    // Add a test task to "To Do"
    await page.getByTestId("add-task-global-btn").click();
    await page.fill("#task-title", "Draggable Task");
    await page.click("#modal-submit-btn");

    const card = page.getByTestId(/task-card-task-/).filter({ hasText: "Draggable Task" }).first();
    await expect(card).toBeVisible();

    // Perform Drag and Drop using our HTML5 event simulation helper
    const srcTestId = await card.getAttribute("data-testid");
    await dragAndDrop(page, srcTestId, "column-done");

    // Assert task relocated to Done column list
    const doneList = page.getByTestId("list-done");
    await expect(doneList.filter({ hasText: "Draggable Task" })).toBeVisible();

    // Check counts
    const finalDoneCount = await page.getByTestId("done-count").innerText();
    expect(parseInt(finalDoneCount)).toBe(parseInt(initialDoneCount) + 1);

    // Verify progress graph updates
    const doneGraphCount = await page.getByTestId("graph-done-count").innerText();
    expect(parseInt(doneGraphCount)).toBe(parseInt(initialDoneCount) + 1);
  });

  test("Real-time sync syncs tasks across multiple clients", async ({ browser }) => {
    // Set up two browser context instances (simulating two clients)
    const context1 = await browser.newContext();
    const page1 = await context1.newPage();
    await page1.goto("/");
    await expect(page1.getByTestId("loading-indicator")).not.toBeVisible();

    const context2 = await browser.newContext();
    const page2 = await context2.newPage();
    await page2.goto("/");
    await expect(page2.getByTestId("loading-indicator")).not.toBeVisible();

    // Create a task on Client 1
    await page1.getByTestId("add-task-global-btn").click();
    await page1.fill("#task-title", "Multi-Client Synced Task");
    await page1.click("#modal-submit-btn");

    // Verify task is visible on Client 1
    const cardClient1 = page1.getByTestId(/task-card-task-/).filter({ hasText: "Multi-Client Synced Task" }).first();
    await expect(cardClient1).toBeVisible();

    // Verify task automatically syncs and appears on Client 2 without reloading
    const cardClient2 = page2.getByTestId(/task-card-task-/).filter({ hasText: "Multi-Client Synced Task" }).first();
    await expect(cardClient2).toBeVisible();

    // Clean up
    page1.once("dialog", (dialog) => dialog.accept());
    await cardClient1.locator(".delete").click();
    await expect(cardClient1).not.toBeVisible();
    await expect(cardClient2).not.toBeVisible();

    await context1.close();
    await context2.close();
  });
});
