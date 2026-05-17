export type ChecklistRetrievalQuery = {
  /** Short, topic-focused text for semantic embedding (high-signal terms first). */
  embeddingQuery: string;
  /** Full text for lexical token overlap. */
  lexicalQuery: string;
  /** Multi-word phrases that earn a scoring bonus when present in a chunk. */
  boostPhrases: string[];
};

/** Sheet slug variants that map to the same topic configuration. */
const TOPIC_KEY_ALIASES: Record<string, string> = {
  "winst-en-verliesrekening": "winst-en-verliesrek",
};

const REQUIREMENT_TOPIC_FOCUS: Record<string, string> = {
  "verbonden-partijen":
    "verbonden partijen gerelateerde partijen transacties marktcondities omvang saldo toelichting deelnemingen groep",
  "overige-gegevens":
    "overige gegevens vorderingen kasgeldleningen vooruitbetaalde bedragen financiële posten jaarrekening",
  "overige-toelichtingen":
    "toelichting noten richtlijn 2013/34 EU jaarrekening bijzondere posten",
  bestuursverslag:
    "bestuursverslag beleid gang van zaken balansdatum verwachte ontwikkelingen",
  "winst-en-verliesrek":
    "winst-en-verliesrekening resultatenrekening baten lasten saldo brutomarge bedrijfsresultaat netto-omzet hoofdcategorieën",
  segmentatie: "segmentatie omzet toelichting activiteiten",
  balans: "balans activa passiva eigen vermogen",
  "eigen-vermogen": "eigen vermogen reserves",
};

const REQUIREMENT_BOOST_PHRASES: Record<string, string[]> = {
  "verbonden-partijen": [
    "verbonden partijen",
    "gerelateerde partijen",
    "normale marktcondities",
    "niet onder normale marktcondities",
    "transacties met verbonden",
    "saldo verbonden",
    "deelnemingen",
    "100% eigendom",
    "groepsmaatschappij",
    "achterwege blijven",
  ],
  "overige-gegevens": [
    "overige gegevens",
    "vorderingen",
    "kasgeldleningen",
    "vooruitbetaalde bedragen",
    "financiële posten",
    "openbare lichamen",
  ],
  "overige-toelichtingen": [
    "overige toelichtingen",
    "richtlijn 2013/34",
    "2013/34/eu",
    "toelichting bij de balans",
    "toelichting op de balans",
    "nota ",
  ],
  "winst-en-verliesrek": [
    "winst-en-verliesrekening",
    "winst en verliesrekening",
    "resultatenrekening",
    "baten en lasten",
    "hoofdcategorieën",
    "brutomarge",
    "bedrijfsresultaat",
    "netto-omzet",
  ],
  segmentatie: ["segmentinformatie", "gesegmenteerde omzet"],
  balans: ["balans", "activa", "passiva"],
  "eigen-vermogen": ["eigen vermogen", "reserves"],
  bestuursverslag: ["bestuursverslag"],
};

const DESCRIPTION_PHRASE_PATTERNS: RegExp[] = [
  /\bverbonden partijen?\b/giu,
  /\bgerelateerde partijen\b/giu,
  /\bniet onder normale marktcondities\b/giu,
  /\boverige gegevens\b/giu,
  /\boverige toelichtingen\b/giu,
  /\brichtlijn\s*2013\/34(?:\/eu)?\b/giu,
  /\bwinst-en-verliesrekening\b/giu,
  /\bhoofdcategorieën\b/giu,
  /\b100\s*%\s*eigendom\b/giu,
  /\bachterwege blijven\b/giu,
  /\bvorderingen\b/giu,
  /\bkasgeldleningen\b/giu,
  /\bbaten\b/giu,
  /\blasten\b/giu,
  /\bmarktcondities\b/giu,
];

const MAX_EMBEDDING_DESCRIPTION_CHARS = 600;

export function buildChecklistRetrievalQuery(input: {
  requirementCode: string | null;
  description: string;
}): ChecklistRetrievalQuery {
  const topicKey = resolveTopicKey(input.requirementCode);
  const focus = expandRequirementCode(topicKey, input.requirementCode);
  const legalRefs = extractLegalReferences(input.description);
  const descriptionExcerpt = trimDescriptionForEmbedding(input.description);
  const boostPhrases = collectBoostPhrases(
    topicKey,
    input.description,
    input.requirementCode,
  );

  const embeddingParts = [
    focus ? `Zoek passages over: ${focus}` : "",
    `Checklistvereiste: ${descriptionExcerpt}`,
    legalRefs ? `Juridische referenties: ${legalRefs}` : "",
  ].filter(Boolean);

  const lexicalParts = [
    focus,
    input.requirementCode,
    input.description,
    legalRefs,
  ].filter(Boolean);

  return {
    embeddingQuery: embeddingParts.join("\n"),
    lexicalQuery: lexicalParts.join(" "),
    boostPhrases,
  };
}

function resolveTopicKey(requirementCode: string | null): string | null {
  if (!requirementCode) {
    return null;
  }

  const normalized = requirementCode.trim().toLowerCase().replace(/-\d+$/, "");
  return TOPIC_KEY_ALIASES[normalized] ?? normalized;
}

function expandRequirementCode(
  topicKey: string | null,
  requirementCode: string | null,
): string {
  if (topicKey) {
    const focus = REQUIREMENT_TOPIC_FOCUS[topicKey];
    if (focus) {
      return focus;
    }
  }

  if (!requirementCode) {
    return "";
  }

  return requirementCode
    .trim()
    .toLowerCase()
    .replace(/-\d+$/, "")
    .replace(/-/g, " ");
}

function trimDescriptionForEmbedding(description: string): string {
  const trimmed = description.trim();
  if (trimmed.length <= MAX_EMBEDDING_DESCRIPTION_CHARS) {
    return trimmed;
  }

  const cut = trimmed.slice(0, MAX_EMBEDDING_DESCRIPTION_CHARS);
  const lastSpace = cut.lastIndexOf(" ");
  return lastSpace > 0 ? `${cut.slice(0, lastSpace)}…` : `${cut}…`;
}

function collectBoostPhrases(
  topicKey: string | null,
  description: string,
  requirementCode: string | null,
): string[] {
  const phrases = new Set<string>();

  if (topicKey) {
    for (const phrase of REQUIREMENT_BOOST_PHRASES[topicKey] ?? []) {
      phrases.add(phrase.toLowerCase());
    }
  }

  for (const pattern of DESCRIPTION_PHRASE_PATTERNS) {
    for (const match of description.matchAll(pattern)) {
      phrases.add(match[0].toLowerCase());
    }
  }

  if (requirementCode) {
    const slugPhrase = requirementCode
      .trim()
      .toLowerCase()
      .replace(/-\d+$/, "")
      .replace(/-/g, " ");
    if (slugPhrase.length > 4) {
      phrases.add(slugPhrase);
    }
  }

  return [...phrases];
}

function extractLegalReferences(description: string): string {
  const references = description.match(
    /\b(?:BW|RJ)\s*[\d.:]+(?:\s*[\d.:]+)*/giu,
  );

  return references?.join(" ") ?? "";
}
