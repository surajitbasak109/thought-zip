import { z } from "zod";

export const HAS_API_TOKEN_CHANNEL = "settings:has-api-token";
export const SAVE_API_TOKEN_CHANNEL = "settings:save-api-token";

export const apiTokenSchema = z.string().trim().min(1).max(4096);
export const saveApiTokenResultSchema = z.enum(["encrypted", "session"]);

export type SaveApiTokenResult = z.infer<typeof saveApiTokenResultSchema>;
