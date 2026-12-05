import { describe, expect, it } from "vitest";
import {
  createDraftPrompt,
  generateLocalDraftInputSchema,
  ollamaDraftSchema,
  ollamaModelsSchema,
} from "../../src/core/local-drafts.js";

describe("local draft input", () => {
  it("uses the planner topic and idea notes as prompt context", () => {
    const context = {
      topicName: "Garden planner",
      idea: { how: { problem: "Track watering" } },
    };
    const input = generateLocalDraftInputSchema.parse({
      model: "local:4b",
      context,
    });
    expect(JSON.parse(createDraftPrompt(input.context).prompt)).toEqual(
      context,
    );
  });

  it.each([
    { topicName: " " },
    { topicName: "x".repeat(12000) },
    { topicName: "Garden planner", onboarding: {} },
  ])("rejects invalid or out-of-scope draft input", (context) => {
    expect(
      generateLocalDraftInputSchema.safeParse({ model: "local:4b", context })
        .success,
    ).toBe(false);
  });
});

describe("Ollama responses", () => {
  it("lists unique local completion models and excludes remote models", () => {
    expect(
      ollamaModelsSchema.parse({
        models: [
          { name: "zeta:4b", capabilities: ["completion", "thinking"] },
          { name: "alpha:7b" },
          { name: "alpha:7b" },
          { name: "aliased:latest", remote_model: "upstream" },
          { name: "also-aliased:latest", remote_host: "https://ollama.com" },
          { name: "large:cloud" },
          { name: "large:120b-cloud" },
          { name: "large-cloud:latest" },
          { name: "embeddings:latest", capabilities: ["embedding"] },
        ],
      }),
    ).toEqual(["alpha:7b", "zeta:4b"]);
    expect(ollamaModelsSchema.parse({ models: null })).toEqual([]);
  });

  it("accepts only completed drafts with nonempty text", () => {
    expect(
      ollamaDraftSchema.parse({ done: true, response: "  # A plan\n" })
        .response,
    ).toBe("# A plan");
    expect(
      ollamaDraftSchema.safeParse({ done: false, response: "# A plan" })
        .success,
    ).toBe(false);
    expect(
      ollamaDraftSchema.safeParse({ done: true, response: "  " }).success,
    ).toBe(false);
  });
});
