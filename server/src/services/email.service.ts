import { transporter } from "../config/email.js";
import {
    FRONTEND_URL,
    MAIL_FROM,
    PASSWORD_RESET_EXPIRES_MINUTES,
} from "../config/env.js";
import { AppError } from "../utils/AppError.js";

function buildPasswordResetUrl(resetToken: string): string {
    const baseUrl = FRONTEND_URL.replace(/\/+$/, "");
    return `${baseUrl}/reset-password?token=${encodeURIComponent(resetToken)}`;
}

function escapeHtmlAttribute(value: string): string {
    return value
        .replace(/&/g, "&amp;")
        .replace(/"/g, "&quot;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");
}

function buildResetEmailHtml(
    resetUrl: string,
    expiresInMinutes: number
): string {
    const safeUrl = escapeHtmlAttribute(resetUrl);

    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Reset Your ViralLens Password</title>
</head>
<body style="margin:0;padding:0;background-color:#f4f5f7;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#111827;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background-color:#ffffff;border-radius:10px;border:1px solid #e5e7eb;overflow:hidden;">
          <tr>
            <td style="padding:24px 32px;background-color:#111827;color:#ffffff;">
              <h1 style="margin:0;font-size:20px;font-weight:600;letter-spacing:-0.01em;">ViralLens</h1>
            </td>
          </tr>
          <tr>
            <td style="padding:32px;">
              <h2 style="margin:0 0 12px 0;font-size:18px;font-weight:600;color:#111827;">Password Reset Request</h2>
              <p style="margin:0 0 16px 0;font-size:15px;line-height:1.6;color:#374151;">
                We received a request to reset the password for your ViralLens account. Click the button below to choose a new password:
              </p>
              <table role="presentation" cellspacing="0" cellpadding="0" style="margin:24px 0;">
                <tr>
                  <td style="border-radius:6px;background-color:#2563eb;">
                    <a href="${safeUrl}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:12px 24px;font-size:15px;font-weight:600;color:#ffffff;text-decoration:none;">
                      Reset Password
                    </a>
                  </td>
                </tr>
              </table>
              <p style="margin:0 0 12px 0;font-size:14px;line-height:1.6;color:#4b5563;">
                This link will expire in <strong>${expiresInMinutes} minutes</strong> and can only be used once.
              </p>
              <p style="margin:0 0 16px 0;font-size:13px;line-height:1.6;color:#6b7280;word-break:break-all;">
                If the button above does not work, copy and paste this URL into your browser:<br />
                <a href="${safeUrl}" style="color:#2563eb;text-decoration:underline;">${safeUrl}</a>
              </p>
              <hr style="border:none;border-top:1px solid #e5e7eb;margin:24px 0;" />
              <p style="margin:0;font-size:13px;line-height:1.5;color:#6b7280;">
                If you did not request a password reset, you can safely ignore this email. Your ViralLens password will remain unchanged.
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding:16px 32px;background-color:#f9fafb;font-size:12px;color:#9ca3af;">
              Sent by ViralLens Security
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function buildResetEmailText(
    resetUrl: string,
    expiresInMinutes: number
): string {
    return [
        "ViralLens - Password Reset Request",
        "",
        "We received a request to reset the password for your ViralLens account.",
        `Open the link below within ${expiresInMinutes} minutes to set a new password (single-use):`,
        "",
        resetUrl,
        "",
        "If you did not request a password reset, you can safely ignore this email.",
        "",
        "ViralLens",
    ].join("\n");
}

/**
 * Sends a password reset email containing a single-use reset link via Nodemailer SMTP.
 * Never logs the raw reset token or SMTP credentials.
 */
export async function sendPasswordResetEmail(
    email: string,
    resetToken: string
): Promise<void> {
    const resetUrl = buildPasswordResetUrl(resetToken);
    const expiresInMinutes = PASSWORD_RESET_EXPIRES_MINUTES;

    try {
        await transporter.sendMail({
            from: MAIL_FROM,
            to: email,
            subject: "ViralLens – Reset Your Password",
            text: buildResetEmailText(resetUrl, expiresInMinutes),
            html: buildResetEmailHtml(resetUrl, expiresInMinutes),
        });
    } catch (error: unknown) {
        const reason =
            error instanceof Error ? error.message : "Unknown SMTP error";
        console.error(`SMTP password reset email delivery failed: ${reason}`);

        throw new AppError("Failed to deliver password reset email", 502, {
            code: "EMAIL_DELIVERY_FAILED",
        });
    }
}
