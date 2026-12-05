import { z } from "zod";
import { projectSchema } from "./project.js";

export const LIST_DRAFT_MODELS_CHANNEL = "draft:list-models";
export const GENERATE_LOCAL_DRAFT_CHANNEL = "draft:generate";
export const SAVE_LOCAL_DRAFT_CHANNEL = "draft:save";

const draftModelName = z.string().min(1).max(256);
export const draftContextSchema = projectSchema
  .pick({ topicName: true, idea: true })
  .refine((context) => JSON.stringify(context).length <= 12000);
export const generateLocalDraftInputSchema = z.strictObject({
  model: draftModelName,
  context: draftContextSchema,
});
export const draftIdSchema = z.uuid();
export const localDraftPreviewSchema = z.strictObject({
  id: draftIdSchema,
  markdown: z
    .string()
    .trim()
    .min(1)
    .max(50000)
    .refine((text) => !text.includes("\0")),
});

export type DraftContext = z.infer<typeof draftContextSchema>;
export type GenerateLocalDraftInput = z.infer<
  typeof generateLocalDraftInputSchema
>;
export type LocalDraftPreview = z.infer<typeof localDraftPreviewSchema>;

export const ollamaModelsSchema = z
  .object({
    models: z
      .array(
        z.object({
          name: draftModelName,
          remote_model: z.string().optional(),
          remote_host: z.string().optional(),
          capabilities: z.array(z.string()).optional(),
        }),
      )
      .nullable(),
  })
  .transform(({ models }) =>
    [
      ...new Set(
        (models ?? [])
          .filter(
            ({ name, remote_model, remote_host, capabilities }) =>
              !remote_model &&
              !remote_host &&
              !/(?:^|[:/-])cloud(?:$|[:/-])/i.test(name) &&
              (!capabilities || capabilities.includes("completion")),
          )
          .map(({ name }) => name),
      ),
    ].sort(),
  );

export const ollamaDraftSchema = z.object({
  done: z.literal(true),
  response: localDraftPreviewSchema.shape.markdown,
});

export function createDraftPrompt(context: DraftContext) {
  return {
    system:
      "Write a concise Markdown project plan. Include the goal, initial scope, practical milestones, and open questions. Use the supplied project notes as context. Flag assumptions and output only the plan.",
    prompt: JSON.stringify(context, null, 2),
  };
}
