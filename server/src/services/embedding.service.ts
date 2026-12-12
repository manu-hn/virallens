
import { voyageConfig } from "../config/voyage.js";

interface VoyageEmbeddingItem {
    object: "embedding";
    embedding: number[];
    index: number;
}

interface VoyageEmbeddingResponse {
    object: "list";
    data: VoyageEmbeddingItem[];
    model: string;
    usage: {
        total_tokens: number;
    };
}

export interface GeneratedEmbedding {
    index: number;
    embedding: number[];
}
export type EmbeddingInputType = "document" | "query";
export async function generateEmbeddings(
    texts: string[],
    inputType: EmbeddingInputType = "document"
): Promise<GeneratedEmbedding[]> {
    if (texts.length === 0) {
        return [];
    }

    if (texts.some((text) => !text.trim())) {
        throw new Error("Embedding input cannot contain empty text");
    }

    const response = await fetch(voyageConfig.apiUrl, {
        method: "POST",
        headers: {
            Authorization: `Bearer ${voyageConfig.apiKey}`,
            "Content-Type": "application/json",
        },
        body: JSON.stringify({
            input: texts,
            model: voyageConfig.model,
            input_type: inputType,
            output_dimension: voyageConfig.dimensions,
        }),
    });

    if (!response.ok) {
        const errorBody = await response.text();

        throw new Error(
            `Voyage API request failed (${response.status}): ${errorBody}`
        );
    }

    const result = (await response.json()) as VoyageEmbeddingResponse;

    if (!Array.isArray(result.data) || result.data.length !== texts.length) {
        throw new Error("Invalid embedding response from Voyage AI");
    }

    const embeddings = result.data.map((item) => {
        if (
            !Number.isInteger(item.index) ||
            item.index < 0 ||
            item.index >= texts.length ||
            !Array.isArray(item.embedding) ||
            item.embedding.length !== voyageConfig.dimensions ||
            !item.embedding.every(Number.isFinite)
        ) {
            throw new Error("Invalid embedding vector returned by Voyage AI");
        }

        return {
            index: item.index,
            embedding: item.embedding,
        };
    });

    // Ensure every input has exactly one embedding.
    const indexes = new Set(embeddings.map((item) => item.index));

    if (indexes.size !== texts.length) {
        throw new Error("Voyage returned duplicate or missing embedding indexes");
    }

    return embeddings.sort((a, b) => a.index - b.index);
}
