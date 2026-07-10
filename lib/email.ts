/**
 * Twahir Email Service — powered by Resend.
 *
 * All email functions are fire-and-forget safe (they log warnings on failure
 * rather than throwing) so email failures never break the user-facing flows.
 *
 * Required env variables:
 *   RESEND_API_KEY      — from https://resend.com → API Keys
 *   RESEND_FROM_EMAIL   — verified sender address (e.g. noreply@yourdomain.com)
 *   NEXT_PUBLIC_APP_URL — base URL of the app (e.g. https://twahir.com)
 */

const APP_NAME = process.env.NEXT_PUBLIC_APP_NAME || "Quantum Real Estate";
const APP_URL = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
const FROM_EMAIL = process.env.RESEND_FROM_EMAIL || `noreply@quantumstudio416.com`;

// Lazy-load Resend so builds don't fail if RESEND_API_KEY is not set
async function getResend() {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey || apiKey === "re_your-resend-api-key") {
    return null;
  }
  const { Resend } = await import("resend");
  return new Resend(apiKey);
}

// ─── Shared HTML wrapper ────────────────────────────────────────────────────

function htmlWrapper(body: string) {
  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${APP_NAME}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #f8fafc; margin: 0; padding: 0; }
    .container { max-width: 560px; margin: 40px auto; background: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 24px rgba(0,0,0,0.07); }
    .header { background: linear-gradient(135deg, #1A3C8B 0%, #0070F3 100%); padding: 32px 40px; }
    .header h1 { color: #ffffff; font-size: 22px; font-weight: 700; margin: 0; }
    .body { padding: 32px 40px; color: #374151; line-height: 1.6; }
    .body h2 { font-size: 18px; color: #111827; margin-top: 0; }
    .btn { display: inline-block; background: #0070F3; color: #ffffff !important; text-decoration: none; padding: 12px 28px; border-radius: 8px; font-weight: 600; margin-top: 16px; }
    .footer { padding: 20px 40px; background: #f8fafc; color: #9CA3AF; font-size: 12px; text-align: center; }
    hr { border: none; border-top: 1px solid #E5E7EB; margin: 24px 0; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header"><h1>${APP_NAME}</h1></div>
    <div class="body">${body}</div>
    <div class="footer">© ${new Date().getFullYear()} ${APP_NAME}. All rights reserved.<br/>${APP_URL}</div>
  </div>
</body>
</html>`;
}

// ─── Email Functions ─────────────────────────────────────────────────────────

/**
 * Send welcome email after successful registration.
 */
export async function sendWelcomeEmail(params: {
  to: string;
  full_name: string;
  role: string;
}) {
  const resend = await getResend();
  if (!resend) {
    console.warn("⚠️  Resend not configured — skipping welcome email to", params.to);
    return;
  }

  const dashboardUrl =
    params.role === "agent"
      ? `${APP_URL}/agent/dashboard`
      : `${APP_URL}/dashboard`;

  const html = htmlWrapper(`
    <h2>Welcome to ${APP_NAME}, ${params.full_name}! 🎉</h2>
    <p>Thank you for creating your account. You've registered as a <strong>${params.role === "agent" ? "Real Estate Agent" : "Buyer/Seller"}</strong>.</p>
    <p>Please verify your email using the OTP we sent separately, then sign in to get started.</p>
    <a href="${dashboardUrl}" class="btn">Go to Dashboard →</a>
    <hr/>
    <p style="color:#6B7280;font-size:13px;">If you didn't create this account, please ignore this email.</p>
  `);

  try {
    await resend.emails.send({
      from: FROM_EMAIL,
      to: params.to,
      subject: `Welcome to ${APP_NAME}!`,
      html,
    });
  } catch (err) {
    console.error("Failed to send welcome email:", err);
  }
}

/**
 * Send inquiry notification to agent when a buyer submits an inquiry.
 */
export async function sendInquiryNotificationEmail(params: {
  agentEmail: string;
  agentName: string;
  buyerName: string;
  buyerEmail: string;
  propertyTitle: string;
  propertyId: string;
  message: string;
}) {
  const resend = await getResend();
  if (!resend) {
    console.warn("⚠️  Resend not configured — skipping inquiry notification to", params.agentEmail);
    return;
  }

  const propertyUrl = `${APP_URL}/properties/${params.propertyId}`;
  const dashboardUrl = `${APP_URL}/agent/dashboard`;

  const html = htmlWrapper(`
    <h2>New Inquiry Received 📬</h2>
    <p>Hi <strong>${params.agentName}</strong>,</p>
    <p>A buyer has sent you an inquiry for your property <strong>"${params.propertyTitle}"</strong>.</p>
    <table style="width:100%;border-collapse:collapse;margin:16px 0;">
      <tr><td style="padding:8px;color:#6B7280;width:120px;">From</td><td style="padding:8px;font-weight:500;">${params.buyerName} (${params.buyerEmail})</td></tr>
      <tr style="background:#f9fafb;"><td style="padding:8px;color:#6B7280;">Message</td><td style="padding:8px;">${params.message}</td></tr>
    </table>
    <a href="${dashboardUrl}" class="btn">View in Dashboard →</a>
    <br/><br/>
    <a href="${propertyUrl}" style="color:#0070F3;font-size:13px;">View Property Listing</a>
  `);

  try {
    await resend.emails.send({
      from: FROM_EMAIL,
      to: params.agentEmail,
      subject: `New Inquiry: "${params.propertyTitle}"`,
      html,
    });
  } catch (err) {
    console.error("Failed to send inquiry notification email:", err);
  }
}

/**
 * Send property approval email to agent when admin approves a listing.
 */
export async function sendPropertyApprovedEmail(params: {
  agentEmail: string;
  agentName: string;
  propertyTitle: string;
  propertyId: string;
}) {
  const resend = await getResend();
  if (!resend) {
    console.warn("⚠️  Resend not configured — skipping approval email to", params.agentEmail);
    return;
  }

  const propertyUrl = `${APP_URL}/properties/${params.propertyId}`;

  const html = htmlWrapper(`
    <h2>Your Listing is Live! 🏡</h2>
    <p>Hi <strong>${params.agentName}</strong>,</p>
    <p>Great news! Your property listing <strong>"${params.propertyTitle}"</strong> has been reviewed and approved by our admin team. It is now live and visible to all buyers.</p>
    <a href="${propertyUrl}" class="btn">View Live Listing →</a>
    <hr/>
    <p style="color:#6B7280;font-size:13px;">Keep your listing up to date to attract the best buyers.</p>
  `);

  try {
    await resend.emails.send({
      from: FROM_EMAIL,
      to: params.agentEmail,
      subject: `✅ Listing Approved: "${params.propertyTitle}"`,
      html,
    });
  } catch (err) {
    console.error("Failed to send property approval email:", err);
  }
}

/**
 * Send forgot-password / reset email.
 * NOTE: Supabase Auth handles the actual reset link email by default.
 * This can be used for a custom branded version if Supabase email templates
 * are not customised in the dashboard.
 */
export async function sendPasswordResetEmail(params: {
  to: string;
  full_name: string;
  resetUrl: string;
}) {
  const resend = await getResend();
  if (!resend) {
    console.warn("⚠️  Resend not configured — skipping reset email to", params.to);
    return;
  }

  const html = htmlWrapper(`
    <h2>Reset Your Password 🔐</h2>
    <p>Hi <strong>${params.full_name}</strong>,</p>
    <p>We received a request to reset the password for your ${APP_NAME} account. Click the button below to set a new password. This link expires in 1 hour.</p>
    <a href="${params.resetUrl}" class="btn">Reset Password →</a>
    <hr/>
    <p style="color:#6B7280;font-size:13px;">If you did not request a password reset, please ignore this email. Your password will remain unchanged.</p>
  `);

  try {
    await resend.emails.send({
      from: FROM_EMAIL,
      to: params.to,
      subject: `Reset your ${APP_NAME} password`,
      html,
    });
  } catch (err) {
    console.error("Failed to send password reset email:", err);
  }
}
