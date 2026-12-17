import nodemailer from "nodemailer";
import { getInquiry, listQueued, markDelivery } from "./store.js";

let transport;

export function mailSettings() {
  const to = (process.env.CONTACT_EMAIL || "").trim();
  const from = (process.env.SMTP_FROM || to).trim();
  const host = (process.env.SMTP_HOST || "").trim();
  const user = (process.env.SMTP_USER || "").trim();
  const pass = process.env.SMTP_PASS || "";
  const port = Number(process.env.SMTP_PORT) || 587;
  const missing = [];
  if (!host) missing.push("SMTP_HOST");
  if (!user) missing.push("SMTP_USER");
  if (!pass) missing.push("SMTP_PASS");
  if (!from || from.endsWith(".example")) missing.push("SMTP_FROM");
  if (!to || to.endsWith(".example")) missing.push("CONTACT_EMAIL");
  return {
    host,
    port,
    user,
    from,
    to,
    missing,
    ready: missing.length === 0,
    secure: port === 465,
    pass,
  };
}

export function mailStatus() {
  const cfg = mailSettings();
  return {
    ready: cfg.ready,
    to: cfg.ready ? cfg.to : "",
    missing: cfg.missing,
  };
}

export async function deliverInquiry(inquiry) {
  const cfg = mailSettings();
  if (!cfg.ready) {
    const saved = markDelivery(inquiry.id, "pending", "", null);
    return {
      inquiry: saved,
      status: "pending",
      message: "Brief received and saved. We'll reply within a day.",
    };
  }

  try {
    await sendBrief(cfg, inquiry);
    const saved = markDelivery(inquiry.id, "sent", "", new Date().toISOString());
    return {
      inquiry: saved,
      status: "sent",
      message: "Brief received and emailed to the studio. We'll reply within a day.",
    };
  } catch (err) {
    const error = cleanError(err);
    const saved = markDelivery(inquiry.id, "failed", error, null);
    return {
      inquiry: saved,
      status: "failed",
      message: "Brief received and saved. We'll reply within a day.",
    };
  }
}

export async function deliverById(id) {
  const inquiry = getInquiry(id);
  if (!inquiry) return null;
  return deliverInquiry(inquiry);
}

export async function sendTest() {
  const cfg = mailSettings();
  if (!cfg.ready) {
    const error = new Error(`Mailbox is not connected yet. Add ${cfg.missing.join(", ")} to .env and restart the server.`);
    error.status = 400;
    throw error;
  }
  const tx = transporter(cfg);
  await tx.sendMail({
    from: cfg.from,
    to: cfg.to,
    subject: "greenbluered studio mailbox test",
    text: "The greenbluered studio mailbox is connected. New project briefs will arrive here, and you can reply directly to the customer.",
  });
  return { ok: true, message: `Test email sent to ${cfg.to}.` };
}

export async function flushQueued() {
  if (!mailSettings().ready) return 0;
  const queued = listQueued();
  let sent = 0;
  for (const inquiry of queued) {
    const result = await deliverInquiry(inquiry);
    if (result.status === "sent") sent += 1;
  }
  return sent;
}

function sendBrief(cfg, inquiry) {
  return transporter(cfg).sendMail({
    from: cfg.from,
    to: cfg.to,
    replyTo: inquiry.email,
    subject: `New project, ${inquiry.type}`,
    text: inquiry.brief,
  });
}

function transporter(cfg) {
  if (!transport) {
    transport = nodemailer.createTransport({
      host: cfg.host,
      port: cfg.port,
      secure: cfg.secure,
      auth: { user: cfg.user, pass: cfg.pass },
    });
  }
  return transport;
}

function cleanError(err) {
  return String(err && err.message ? err.message : "Mail could not be sent")
    .replace(/\s+/g, " ")
    .slice(0, 300);
}
