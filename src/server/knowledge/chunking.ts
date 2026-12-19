/**
 * Splits approved business knowledge into clean overlapping chunks suitable for
 * both pgvector semantic embeddings and deterministic lexical retrieval.
 */
export function chunkKnowledgeContent(
  title: string,
  content: string,
  options?: { maxChunkChars?: number; overlapChars?: number },
): string[] {
  const maxChunkChars = options?.maxChunkChars ?? 900;
  const overlapChars = options?.overlapChars ?? 120;

  const cleanTitle = title.trim();
  const normalized = content
    .replace(/\r\n/g, "\n")
    .trim();

  if (normalized.length === 0) {
    return [cleanTitle];
  }

  const header = `${cleanTitle}\n`;
  const effectiveMax = Math.max(200, maxChunkChars - header.length);

  if (normalized.length <= effectiveMax) {
    return [`${header}${normalized}`];
  }

  const paragraphs = normalized
    .split(/\n{2,}/)
    .map((part) => part.trim())
    .filter(Boolean);

  const chunks: string[] = [];
  let buffer = "";

  const flushBuffer = () => {
    const trimmed = buffer.trim();
    if (trimmed.length > 0) {
      chunks.push(`${header}${trimmed}`);
    }
  };

  for (const paragraph of paragraphs) {
    if (paragraph.length > effectiveMax) {
      // Flush current buffer first, then slice long paragraph with sentence/word boundary awareness
      if (buffer.length > 0) {
        flushBuffer();
        buffer = "";
      }

      let cursor = 0;
      while (cursor < paragraph.length) {
        let end = Math.min(paragraph.length, cursor + effectiveMax);
        if (end < paragraph.length) {
          const lastSpace = paragraph.lastIndexOf(" ", end);
          if (lastSpace > cursor + Math.floor(effectiveMax * 0.6)) {
            end = lastSpace;
          }
        }
        const slice = paragraph.slice(cursor, end).trim();
        if (slice.length > 0) {
          chunks.push(`${header}${slice}`);
        }
        if (end >= paragraph.length) break;
        cursor = Math.max(cursor + 1, end - overlapChars);
      }
      continue;
    }

    const candidate = buffer ? `${buffer}\n\n${paragraph}` : paragraph;
    if (candidate.length <= effectiveMax) {
      buffer = candidate;
    } else {
      flushBuffer();
      const tail =
        buffer.length > overlapChars
          ? buffer.slice(buffer.length - overlapChars).trim()
          : "";
      buffer = tail ? `${tail}\n\n${paragraph}` : paragraph;
    }
  }

  if (buffer.length > 0) {
    flushBuffer();
  }

  return chunks.length > 0 ? chunks : [`${header}${normalized}`];
}
