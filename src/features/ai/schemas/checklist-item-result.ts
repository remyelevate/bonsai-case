import { z } from "zod";

export const aiCheckResultSchema = z.object({
  status: z.enum(["satisfied", "not_satisfied", "undetermined"]),
  reasoning: z.string().min(1),
  confidence: z.number().min(0).max(1),
  evidence: z.array(
    z.object({
      quote: z.string().min(1),
      pageNumber: z.number().int().positive(),
      chunkId: z.string().min(1),
    }),
  ),
});

export type AiCheckResult = z.infer<typeof aiCheckResultSchema>;
