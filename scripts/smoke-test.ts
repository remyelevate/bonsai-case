/**
 * Smoke test: database connectivity + AI structured checklist assessment.
 * Run: npx tsx scripts/smoke-test.ts
 */
import "dotenv/config";

import { assessChecklistItemWithRag } from "../src/features/ai/assess-checklist-item";
import { createAiClient } from "../src/features/ai/providers/create-ai-client";
import { resolveAiModel } from "../src/features/ai/resolve-ai-model";
import { CHECKLIST_ITEM_PROMPT_VERSION } from "../src/features/ai/constants";
import { prisma } from "../src/lib/db/prisma";
import { env } from "../src/lib/env";

async function main() {
  console.log("1/3 Database connection…");
  const userCount = await prisma.user.count();
  console.log(`   OK — connected (${userCount} user(s) in database)`);

  console.log("2/3 AI provider configuration…");
  const provider = env.AI_PROVIDER;
  const model = resolveAiModel(provider);
  console.log(`   Provider: ${provider}, model: ${model}`);

  const client = createAiClient(provider);

  console.log("3/3 Checklist assessment (single item)…");
  const assessment = await assessChecklistItemWithRag(
    {
      id: "smoke-test-item",
      rowIndex: 2,
      requirementCode: "SMOKE-1",
      description:
        "The annual account must include a balance sheet (balans) with total assets.",
    },
    [
      {
        chunkId: "smoke-chunk-1",
        pageNumber: 3,
        content:
          "Balans per 31 december 2024. Totaal van de activa bedraagt EUR 1.250.000. Totaal van het eigen vermogen en vreemd vermogen.",
      },
    ],
    client,
    {
      model,
      promptVersion: CHECKLIST_ITEM_PROMPT_VERSION,
    },
  );

  console.log("\n--- Result ---");
  console.log(JSON.stringify(assessment.normalized, null, 2));
  console.log(`\nLatency: ${assessment.latencyMs}ms, skippedAi: ${assessment.skippedAi}`);

  if (assessment.normalized.status === "undetermined") {
    console.warn(
      "\nNote: undetermined is valid when evidence cannot be verified; check reasoning above.",
    );
  }

  console.log("\nSmoke test passed.");
}

main()
  .catch((error) => {
    console.error("\nSmoke test failed:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
