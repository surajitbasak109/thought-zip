import { describe, expect, it } from "vitest";
import { apiTokenSchema } from "../../src/core/token-settings.js";

describe("API token input", () => {
  it("accepts a nonempty token and trims pasted surrounding whitespace", () => {
    expect(apiTokenSchema.parse("  example-token\n")).toBe("example-token");
  });

  it.each([null, {}, " ".repeat(8), "x".repeat(4097)])(
    "rejects invalid input",
    (input) => {
      expect(apiTokenSchema.safeParse(input).success).toBe(false);
    },
  );
});
