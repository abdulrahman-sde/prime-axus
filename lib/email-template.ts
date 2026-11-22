// HTML layout for transactional email. Table-based with inline styles so it
// renders the same in Gmail, Apple Mail and Outlook. Every email is also sent
// as plain text by sendEmail, so this only adds the visual version.
import {
  BUSINESS_ADDRESS,
  BUSINESS_LEGAL_NAME,
  BUSINESS_NAME,
} from "@/constants/policies";

export interface EmailItem {
  name: string;
  meta?: string;
  amount: string;
  image?: string | null;
}

export interface EmailContent {
  /** Short text shown next to the subject in inbox lists. */
  preheader?: string;
  heading: string;
  paragraphs?: string[];
  /** Big one-time code, e.g. a sign-in code. */
  code?: string;
  /** Label / value pairs such as order number and carrier. */
  details?: { label: string; value: string }[];
  items?: EmailItem[];
  totals?: { label: string; value: string; strong?: boolean }[];
  button?: { label: string; url: string };
  /** Smaller text under the button. */
  footnote?: string;
}

const LOGO_URL = "https://www.primeaxus.com/brand/logo.png";
const INK = "#0f172a";
const MUTED = "#64748b";
const BORDER = "#e2e8f0";
const BRAND = "#2563eb";

function esc(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function renderEmail(content: EmailContent, siteUrl: string) {
  const base = siteUrl.replace(/\/$/, "");
  const p = (text: string) =>
    `<p style="margin:0 0 16px;font-size:15px;line-height:24px;color:${INK};">${esc(text)}</p>`;

  const code = content.code
    ? `<div style="margin:8px 0 24px;border-radius:12px;background:#ffffff;border:1px solid ${BORDER};padding:22px 12px;text-align:center;font-size:34px;font-weight:600;letter-spacing:10px;color:${INK};font-family:'SFMono-Regular',Menlo,Consolas,monospace;">${esc(content.code)}</div>`
    : "";

  const details = content.details?.length
    ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 20px;border:1px solid ${BORDER};border-radius:12px;">${content.details
        .map(
          (d, i) =>
            `<tr><td style="padding:12px 16px;font-size:13px;color:${MUTED};${i > 0 ? `border-top:1px solid ${BORDER};` : ""}">${esc(d.label)}</td><td align="right" style="padding:12px 16px;font-size:14px;font-weight:600;color:${INK};${i > 0 ? `border-top:1px solid ${BORDER};` : ""}">${esc(d.value)}</td></tr>`,
        )
        .join("")}</table>`
    : "";

  const items = content.items?.length
    ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 8px;">${content.items
        .map(
          (it) =>
            `<tr><td width="56" style="padding:10px 12px 10px 0;border-top:1px solid ${BORDER};">${
              it.image
                ? `<img src="${esc(it.image)}" width="48" height="48" alt="" style="display:block;border-radius:8px;object-fit:cover;border:1px solid ${BORDER};" />`
                : `<div style="width:48px;height:48px;border-radius:8px;background:#f1f5f9;"></div>`
            }</td><td style="padding:10px 0;border-top:1px solid ${BORDER};font-size:14px;color:${INK};">${esc(it.name)}${
              it.meta
                ? `<div style="font-size:12px;color:${MUTED};margin-top:2px;">${esc(it.meta)}</div>`
                : ""
            }</td><td align="right" style="padding:10px 0;border-top:1px solid ${BORDER};font-size:14px;font-weight:600;color:${INK};white-space:nowrap;">${esc(it.amount)}</td></tr>`,
        )
        .join("")}</table>`
    : "";

  const totals = content.totals?.length
    ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 24px;">${content.totals
        .map(
          (t) =>
            `<tr><td style="padding:4px 0;font-size:${t.strong ? 15 : 13}px;color:${t.strong ? INK : MUTED};${t.strong ? "font-weight:600;border-top:1px solid " + BORDER + ";padding-top:10px;" : ""}">${esc(t.label)}</td><td align="right" style="padding:4px 0;font-size:${t.strong ? 15 : 13}px;color:${INK};font-weight:${t.strong ? 700 : 500};${t.strong ? "border-top:1px solid " + BORDER + ";padding-top:10px;" : ""}">${esc(t.value)}</td></tr>`,
        )
        .join("")}</table>`
    : "";

  const button = content.button
    ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:8px 0 20px;"><tr><td style="border-radius:999px;background:${INK};"><a href="${esc(content.button.url)}" style="display:inline-block;padding:13px 26px;font-size:15px;font-weight:600;color:#ffffff;text-decoration:none;border-radius:999px;">${esc(content.button.label)}</a></td></tr></table>`
    : "";

  const footnote = content.footnote
    ? `<p style="margin:0 0 8px;font-size:13px;line-height:20px;color:${MUTED};">${esc(content.footnote)}</p>`
    : "";

  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width,initial-scale=1" /><title>${esc(content.heading)}</title></head>
<body style="margin:0;padding:0;background:#f1f5f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${esc(content.preheader ?? content.heading)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f1f5f9;padding:24px 12px;"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid ${BORDER};">
<tr><td style="background:linear-gradient(180deg,#dbeafe 0%,#ffffff 100%);padding:28px 32px 8px;">
<a href="${esc(base)}" style="text-decoration:none;"><img src="${LOGO_URL}" height="26" alt="${esc(BUSINESS_NAME)}" style="display:block;height:26px;width:auto;border:0;font-size:18px;font-weight:700;color:${INK};" /></a>
<h1 style="margin:24px 0 8px;font-size:28px;line-height:34px;font-weight:700;color:${INK};letter-spacing:-0.5px;">${esc(content.heading)}</h1>
</td></tr>
<tr><td style="padding:8px 32px 8px;">
${(content.paragraphs ?? []).map(p).join("")}${code}${details}${items}${totals}${button}${footnote}
</td></tr>
<tr><td style="padding:20px 32px 28px;border-top:1px solid ${BORDER};font-size:12px;line-height:18px;color:${MUTED};">
${esc(BUSINESS_NAME)} is operated by ${esc(BUSINESS_LEGAL_NAME)}, ${esc(BUSINESS_ADDRESS)}.<br />
<a href="${esc(base)}" style="color:${BRAND};text-decoration:none;">${esc(base.replace(/^https?:\/\//, ""))}</a> &middot; This is an automated message from a no-reply address.
</td></tr>
</table></td></tr></table></body></html>`;
}
