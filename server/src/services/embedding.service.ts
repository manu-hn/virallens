
import { voyageConfig } from "../config/voyage.js";
import { sleep } from "../utils/constants.js";


const MAX_RETRIES = 3;
const INITIAL_RETRY_DELAY_MS = 20_000;
const MAX_RETRY_DELAY_MS = 120_000;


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

function getRetryDelay(response: Response, attempt: number): number {
    const retryAfter = response.headers.get("retry-after");

    if (retryAfter) {
        const seconds = Number(retryAfter);

        if (Number.isFinite(seconds) && seconds >= 0) {
            return Math.min(seconds * 1000, MAX_RETRY_DELAY_MS);
        }

        const retryDate = Date.parse(retryAfter);

        if (Number.isFinite(retryDate)) {
            return Math.min(
                Math.max(0, retryDate - Date.now()),
                MAX_RETRY_DELAY_MS
            );
        }
    }

    return Math.min(
        INITIAL_RETRY_DELAY_MS * 2 ** attempt,
        MAX_RETRY_DELAY_MS
    );
}

export type EmbeddingInputType = "document" | "query";

export async function generateEmbeddings(
    texts: string[],
    inputType: EmbeddingInputType = "document"
): Promise<GeneratedEmbedding[]> {
    if (texts.length === 0) return [];

    if (texts.some((text) => !text.trim())) {
        throw new Error("Embedding input cannot contain empty text");
    }

    const payload = JSON.stringify({
        input: texts,
        model: voyageConfig.model,
        input_type: inputType,
        output_dimension: voyageConfig.dimensions,
    });

    for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
        let response: Response;

        try {
            response = await fetch(voyageConfig.apiUrl, {
                method: "POST",
                headers: {
                    Authorization: `Bearer ${voyageConfig.apiKey}`,
                    "Content-Type": "application/json",
                },
                body: payload,
            });
        } catch (error) {
            if (attempt === MAX_RETRIES) throw error;

            await sleep(
                Math.min(
                    INITIAL_RETRY_DELAY_MS * 2 ** attempt,
                    MAX_RETRY_DELAY_MS
                )
            );

            continue;
        }

        if (!response.ok) {
            const errorBody = await response.text();
            const retryable =
                response.status === 429 || response.status >= 500;

            if (!retryable || attempt === MAX_RETRIES) {
                throw new Error(
                    `Voyage API request failed (${response.status}): ${errorBody}`
                );
            }

            await sleep(getRetryDelay(response, attempt));
            continue;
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

        const indexes = new Set(embeddings.map((item) => item.index));

        if (indexes.size !== texts.length) {
            throw new Error(
                "Voyage returned duplicate or missing embedding indexes"
            );
        }

        return embeddings.sort((a, b) => a.index - b.index);
    }
    throw new Error("Voyage embedding generation failed after retries");
}