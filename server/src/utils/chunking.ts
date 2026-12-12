
export interface ExtractedPage {
    pageNumber: number;
    content: string;
}

export interface DocumentChunk {
    documentId: string;
    pageNumber: number;
    chunkIndex: number;
    content: string;
    documentHeading: string | null;
}

interface ChunkingOptions {
    chunkSize?: number;
    chunkOverlap?: number;
}

interface DocumentSection {
    heading: string | null;
    content: string;
}

/**
 * Conservatively identifies standalone heading-like lines.
 * Plain-text PDF extraction does not preserve font styling.
 */

function isLikelyHeading(line: string): boolean {
    const value = line.trim();

    if (value.length < 3 || value.length > 100) {
        return false;
    }

    const words = value.split(/\s+/);
    const letters = value.match(/[a-z]/gi) ?? [];

    if (letters.length < 3) {
        return false;
    }

    // Reject sentence-like lines.
    if (/[?.!]$/.test(value)) {
        return false;
    }

    // Numbered headings: 1 Introduction, 2.1 Architecture, etc.
    const numberedHeading =
        /^(?:\d+(?:\.\d+)*[.)]?\s+|chapter\s+\d+|section\s+\d+)/i;

    if (numberedHeading.test(value) && words.length <= 12) {
        return true;
    }

    // Short, predominantly uppercase headings.
    const uppercaseCount = (value.match(/[A-Z]/g) ?? []).length;

    if (
        uppercaseCount / letters.length >= 0.8 &&
        words.length <= 12
    ) {
        return true;
    }

    // Common lowercase connector words allowed in title case.
    const connectorWords = new Set([
        "a",
        "an",
        "and",
        "as",
        "at",
        "but",
        "by",
        "for",
        "from",
        "in",
        "into",
        "of",
        "on",
        "or",
        "the",
        "to",
        "with",
        "without",
        "when",
        "where",
    ]);

    // Conservative title-case detection.
    const titleCase =
        words.length <= 12 &&
        words.every((word, index) => {
            const cleaned = word.replace(
                /^[^a-zA-Z0-9]+|[^a-zA-Z0-9]+$/g,
                ""
            );

            if (!cleaned || !/[a-zA-Z]/.test(cleaned)) {
                return false;
            }

            // Allow lowercase connector words except at the beginning.
            if (
                index > 0 &&
                connectorWords.has(cleaned.toLowerCase())
            ) {
                return true;
            }

            // Accept capitalized words and acronyms.
            return /^[A-Z][a-zA-Z0-9:'’-]*$/.test(cleaned);
        });

    return (
        titleCase &&
        !/^(this|these|those|it|we|they|he|she)\b/i.test(value)
    );
}


/**
 * Splits page text into sections while tracking the current heading.
 * A heading continues across page boundaries until another is detected.
 */
function splitPageIntoSections(
    text: string,
    initialHeading: string | null,
     pageNumber: number
): {
    sections: DocumentSection[];
    currentHeading: string | null;
} {
    const lines = text
        .replace(/\r\n/g, "\n")
        .replace(/[ \t]+/g, " ")
        .split("\n");
// if ([5, 6, 10].includes(pageNumber)) {
//     console.log("EXTRACTED LINES:", lines);
// }
    const sections: DocumentSection[] = [];

    let currentHeading = initialHeading;
    let currentLines: string[] = [];

    for (const line of lines) {
        const trimmedLine = line.trim();

        if (!trimmedLine) {
            currentLines.push("");
            continue;
        }

        if (isLikelyHeading(trimmedLine)) {
            const content = currentLines.join("\n").trim();

            if (content) {
                sections.push({
                    heading: currentHeading,
                    content,
                });
            }

            currentHeading = trimmedLine;
            currentLines = [trimmedLine];
        } else {
            currentLines.push(trimmedLine);
        }
    }

    const remainingContent = currentLines.join("\n").trim();

    if (remainingContent) {
        sections.push({
            heading: currentHeading,
            content: remainingContent,
        });
    }

    return {
        sections,
        currentHeading,
    };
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

        while (
            nextStart < normalizedText.length &&
            !/\s/.test(normalizedText.charAt(nextStart - 1))
        ) {
            nextStart++;
        }

        while (
            nextStart < normalizedText.length &&
            /\s/.test(normalizedText.charAt(nextStart))
        ) {
            nextStart++;
        }

        start = nextStart;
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

    if (
        chunkSize <= 0 ||
        chunkOverlap < 0 ||
        chunkOverlap >= chunkSize
    ) {
        throw new Error("Invalid chunking configuration");
    }

    const documentChunks: DocumentChunk[] = [];

    let chunkIndex = 0;
    let currentHeading: string | null = null;

    for (const page of pages) {
        const { sections, currentHeading: updatedHeading } =
            splitPageIntoSections(page.content, currentHeading,   page.pageNumber);

        for (const section of sections) {
            const sectionChunks = splitPageIntoChunks(
                section.content,
                chunkSize,
                chunkOverlap
            );

            for (const content of sectionChunks) {
                documentChunks.push({
                    documentId,
                    pageNumber: page.pageNumber,
                    chunkIndex,
                    content,
                    documentHeading: section.heading,
                });

                chunkIndex++;
            }
        }

        currentHeading = updatedHeading;
    }

    return documentChunks;
}
