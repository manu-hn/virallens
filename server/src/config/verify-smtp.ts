import { SMTP_HOST, SMTP_PORT, SMTP_SECURE } from "./env.js";
import { verifyEmailTransport } from "./email.js";

async function main(): Promise<void> {
    console.log(
        `Verifying SMTP connectivity (${SMTP_HOST}:${SMTP_PORT}, secure=${SMTP_SECURE})...`
    );
    await verifyEmailTransport();
    console.log("SMTP transporter verified successfully.");
}

main().catch((error: unknown) => {
    const message =
        error instanceof Error ? error.message : "Unknown SMTP verification error";
    console.error("SMTP verification failed:", message);
    process.exit(1);
});
