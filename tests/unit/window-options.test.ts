import { expect, test } from "vitest";
import { windowOptions } from "../../src/main/window-options.js";

test("the window isolates and sandboxes the renderer", () => {
  expect(windowOptions.webPreferences).toMatchObject({
    sandbox: true,
    contextIsolation: true,
    nodeIntegration: false,
  });
});
