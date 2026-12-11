
import { supabase } from "../config/supabase.js";
import { extractText } from "unpdf";

type ExtractedPage = {
    pageNumber: number;
    content: string;
};

export async function extractDocumentText(
    storagePath: string
): Promise<ExtractedPage[]> {

    // Download PDF from private Supabase Storage
    const { data, error } = await supabase.storage
        .from("user-documents")
        .download(storagePath);

    if (error || !data) {
        throw new Error("Failed to download PDF from storage");
    }

    // Convert downloaded Blob into Buffer
    const arrayBuffer = await data.arrayBuffer();
    const pdfBuffer = Buffer.from(arrayBuffer);

    // Extract text while retaining page boundaries
    const result = await extractText(pdfBuffer, {
        mergePages: false,
    });

    return result.text
        .map((content, index) => ({
            pageNumber: index + 1,
            content: content.trim(),
        }))
        .filter(page => page.content.length > 0);
}
