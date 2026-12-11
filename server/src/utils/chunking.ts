
export interface ExtractedPage {
    pageNumber: number;
    content: string;
}

export interface DocumentChunk {
    documentId: string;
    pageNumber: number;
    chunkIndex: number;
    content: string;
}

interface ChunkingOptions {
    chunkSize?: number;
    chunkOverlap?: number;
}

function splitPageIntoChunks(
    text: string,
    chunkSize: number,
    chunkOverlap: number
): string[] {
    const chunks: string[] = [];

    const normalizedText = text
        .replace(/\r\n/g, "\n")
        .replace(/[ \t]+/g, " ")
        .trim();

    let start = 0;

    while (start < normalizedText.length) {
        let end = Math.min(start + chunkSize, normalizedText.length);

        if (end < normalizedText.length) {
            const searchStart = start + Math.floor(chunkSize * 0.6);

            const paragraphBreak = normalizedText.lastIndexOf("\n\n", end);
            const sentenceBreak = normalizedText.lastIndexOf(". ", end);
            const wordBreak = normalizedText.lastIndexOf(" ", end);

            const boundary = Math.max(
                paragraphBreak >= searchStart ? paragraphBreak : -1,
                sentenceBreak >= searchStart ? sentenceBreak + 1 : -1,
                wordBreak >= searchStart ? wordBreak : -1
            );

            if (boundary > start) {
                end = boundary;
            }
        }

        const chunk = normalizedText.slice(start, end).trim();

        if (chunk.length > 0) {
            chunks.push(chunk);
        }

        if (end >= normalizedText.length) {
            break;
        }

        let nextStart = Math.max(start + 1, end - chunkOverlap);

        // Move forward to the next word boundary.
while (
    nextStart < normalizedText.length &&
    !/\s/.test(normalizedText.charAt(nextStart - 1))
) {
    nextStart++;
}

// Skip whitespace.
while (
    nextStart < normalizedText.length &&
    /\s/.test(normalizedText.charAt(nextStart))
) {
    nextStart++;
}

        start = nextStart;

        // Avoid starting the next chunk with unnecessary whitespace.
       while (
    start < normalizedText.length &&
    normalizedText[start] !== undefined &&
    /\s/.test(normalizedText[start]!)
) {
    start++;
}
    }

    return chunks;
}

export function chunkDocumentPages(
    documentId: string,
    pages: ExtractedPage[],
    options: ChunkingOptions = {}
): DocumentChunk[] {
    const chunkSize = options.chunkSize ?? 1000;
    const chunkOverlap = options.chunkOverlap ?? 150;

    if (chunkSize <= 0 || chunkOverlap < 0 || chunkOverlap >= chunkSize) {
        throw new Error("Invalid chunking configuration");
    }

    const documentChunks: DocumentChunk[] = [];

    let chunkIndex = 0;

    for (const page of pages) {
        const pageChunks = splitPageIntoChunks(
            page.content,
            chunkSize,
            chunkOverlap
        );

        for (const content of pageChunks) {
            documentChunks.push({
                documentId,
                pageNumber: page.pageNumber,
                chunkIndex,
                content,
            });

            chunkIndex++;
        }
    }

    return documentChunks;
}
