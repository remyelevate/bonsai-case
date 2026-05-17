import { describe, expect, it } from "vitest";

import { buildChecklistRetrievalQuery } from "@/features/rag/build-checklist-retrieval-query";

describe("buildChecklistRetrievalQuery", () => {
  it("builds structured queries for verbonden partijen with phrase boosts", () => {
    const query = buildChecklistRetrievalQuery({
      requirementCode: "Verbonden-partijen-6",
      description:
        "Wanneer er transacties hebben plaatsgevonden met een verbonden partij die niet onder normale marktcondities zijn aangegaan (Bron: BW 2:381,3)",
    });

    expect(query.embeddingQuery).toContain("Zoek passages over:");
    expect(query.embeddingQuery).toContain("verbonden partijen");
    expect(query.embeddingQuery).toContain("Checklistvereiste:");
    expect(query.embeddingQuery).toContain("BW");
    expect(query.lexicalQuery).toContain("marktcondities");
    expect(query.boostPhrases).toContain("verbonden partijen");
    expect(query.boostPhrases).toContain("niet onder normale marktcondities");
  });

  it("disambiguates overige gegevens from overige toelichtingen", () => {
    const gegevens = buildChecklistRetrievalQuery({
      requirementCode: "Overige-gegevens-6",
      description: "De volgende gegevens worden aan de jaarrekening toegevoegd (Bron: BW 2:392 RJ 410.102)",
    });
    const toelichtingen = buildChecklistRetrievalQuery({
      requirementCode: "Overige-toelichtingen-6",
      description:
        "Met de implementatie van de Richtlijn 2013/34/EU worden gegevens in de toelichting opgenomen",
    });

    expect(gegevens.embeddingQuery).toContain("vorderingen");
    expect(gegevens.boostPhrases).toContain("vorderingen");
    expect(toelichtingen.embeddingQuery).toContain("richtlijn 2013/34");
    expect(toelichtingen.boostPhrases).toContain("richtlijn 2013/34");
    expect(gegevens.embeddingQuery).not.toEqual(toelichtingen.embeddingQuery);
  });

  it("maps winst-en-verliesrekening sheet slug to winst-en-verliesrek topic", () => {
    const query = buildChecklistRetrievalQuery({
      requirementCode: "Winst-en-verliesrekening-7",
      description:
        "De winst-en-verliesrekening omvat drie hoofdcategorieën (Bron: BW 2:377,1)",
    });

    expect(query.embeddingQuery).toContain("baten lasten saldo");
    expect(query.boostPhrases).toContain("hoofdcategorieën");
    expect(query.boostPhrases).toContain("winst-en-verliesrekening");
  });

  it("includes segmentation terms for segmentatie items", () => {
    const query = buildChecklistRetrievalQuery({
      requirementCode: "Segmentatie-7",
      description: "gesegmenteerde informatie over de omzet",
    });

    expect(query.embeddingQuery).toContain("segmentatie");
    expect(query.lexicalQuery).toContain("omzet");
  });
});
