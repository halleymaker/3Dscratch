import { test, expect } from "@playwright/test";

test("创建 → 拖拽 → 运行 → 验收（最小闭环）", async ({ page }) => {
  await page.goto("/");

  // 等待主要 UI 就绪
  await expect(page.getByTestId("scene-dropzone")).toBeVisible();
  await expect(page.getByTestId("task-panel")).toBeVisible();

  // 打开资源库（Prefab）
  await page.getByTestId("open-prefab-library").click();
  await expect(page.getByTestId("prefab-library-dialog")).toBeVisible();

  // 从资源库拖一个 prefab 到场景（触发 onDrop 创建精灵并选中）
  const card = page.getByTestId("prefab-card-basic.box");
  await expect(card).toBeVisible();
  const dropzone = page.getByTestId("scene-dropzone");
  const box = await dropzone.boundingBox();
  if (!box) throw new Error("scene-dropzone bounding box not available");
  const clientX = box.x + box.width * 0.5;
  const clientY = box.y + box.height * 0.5;

  // Radix Dialog 会挡住 pointerup，直接用事件模拟 drop（应用侧在 window capture 上监听 drop）
  await page.evaluate(
    ({ clientX, clientY }) => {
      const dt = new DataTransfer();
      dt.setData("application/x-edu3d-prefab", "basic.box");
      window.dispatchEvent(new DragEvent("dragover", { dataTransfer: dt, clientX, clientY, bubbles: true, cancelable: true }));
      window.dispatchEvent(new DragEvent("drop", { dataTransfer: dt, clientX, clientY, bubbles: true, cancelable: true }));
    },
    { clientX, clientY }
  );
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("prefab-library-dialog")).toBeHidden();

  // 任务 t1-onboarding 应该达到 100%（创建>=2 + 已选中 sprite）
  await expect(page.getByTestId("task-progress-pct")).toHaveText("100%");
  await expect(page.getByTestId("task-step-create-sprite")).toContainText("通过");
  await expect(page.getByTestId("task-step-select-sprite")).toContainText("通过");

  // 点击运行（烟雾：不崩溃即可）
  await page.getByTestId("run-button").click();
  await expect(page.getByTestId("stop-button")).toBeEnabled();
});

