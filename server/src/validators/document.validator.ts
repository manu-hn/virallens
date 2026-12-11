import { open } from "node:fs/promises";

const PDF_SIGNATURE = Buffer.from("%PDF-", "ascii");

export async function isPdfValidator(
    filePath: string
): Promise<boolean> {
    const file = await open(filePath, "r");

    try {
        const stats = await file.stat();

        if (stats.size < PDF_SIGNATURE.length) {
            return false;
        }

        const buffer = Buffer.alloc(PDF_SIGNATURE.length);

        await file.read(buffer, 0, buffer.length, 0);

        return buffer.equals(PDF_SIGNATURE);
    } finally {
        await file.close();
    }
}