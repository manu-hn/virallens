
import {
    VOYAGE_API_KEY,
    VOYAGE_EMBEDDING_MODEL,
    VOYAGE_EMBEDDING_DIMENSIONS,
} from "./env.js";

if (!VOYAGE_API_KEY) {
    throw new Error("VOYAGE_API_KEY is not configured");
}

if (
    !Number.isInteger(VOYAGE_EMBEDDING_DIMENSIONS) ||
    VOYAGE_EMBEDDING_DIMENSIONS <= 0
) {
    throw new Error("Invalid Voyage embedding dimensions");
}

export const voyageConfig = {
    apiUrl: "https://api.voyageai.com/v1/embeddings",
    apiKey: VOYAGE_API_KEY,
    model: VOYAGE_EMBEDDING_MODEL,
    dimensions: VOYAGE_EMBEDDING_DIMENSIONS,
};
