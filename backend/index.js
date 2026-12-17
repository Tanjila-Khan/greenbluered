import fs from "fs";
import path from "path";
import crypto from "crypto";
import { fileURLToPath } from "url";
import express from "express";
import { getSite, PROJECT_TYPES, TIMELINES } from "./content.js";
import { addInquiry, listInquiries } from "./store.js";
import { deliverById, deliverInquiry, flushQueued, mailStatus, sendTest } from "./mail.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, "..");

loadEnv(path.join(root, ".env"));

const PORT = Number(process.env.PORT) || 3000;
const ADMIN_KEY = process.env.ADMIN_KEY || "greenbluered-dev-key";
const CONTACT_EMAIL = process.env.CONTACT_EMAIL || "hello@greenbluered.example";

const app = express();
app.disable("x-powered-by");
app.use(express.json({ limit: "32kb" }));

const hits = new Map();

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, service: "greenbluered-studio" });
});

app.get("/api/site", (_req, res) => {
  res.json(getSite(CONTACT_EMAIL));
});

app.post("/api/contact", async (req, res, next) => {
  try {
    if (!allow(clientIp(req))) {
      return res.status(429).json({
        ok: false,
        error: "Too many briefs from this network. Try again in a few minutes.",
      });
    }

    const parsed = parseBrief(req.body);
    if (!parsed.ok) {
      return res.status(400).json({ ok: false, error: parsed.error });
    }

    const brief = buildBrief(parsed.value, CONTACT_EMAIL);
    const saved = addInquiry({ ...parsed.value, brief });
    const delivery = await deliverInquiry(saved);

    res.status(201).json({
      ok: true,
      id: saved.id,
      brief,
      emailed: delivery.status === "sent",
      emailStatus: delivery.status,
      message: delivery.message,
    });
  } catch (err) {
    next(err);
  }
});

app.get("/api/inquiries", (req, res) => {
  if (!isAdmin(req)) {
    return res.status(401).json({ ok: false, error: "Admin key required." });
  }
  res.json({ ok: true, mail: mailStatus(), inquiries: listInquiries() });
});

app.post("/api/inquiries/:id/resend", async (req, res, next) => {
  try {
    if (!isAdmin(req)) {
      return res.status(401).json({ ok: false, error: "Admin key required." });
    }
    if (!/^[0-9a-f-]{36}$/i.test(req.params.id)) {
      return res.status(400).json({ ok: false, error: "Unknown brief." });
    }
    const delivery = await deliverById(req.params.id);
    if (!delivery) {
      return res.status(404).json({ ok: false, error: "That brief is not in the database." });
    }
    const mail = mailStatus();
    const message = mail.ready
      ? delivery.status === "sent"
        ? `Emailed to ${mail.to}.`
        : delivery.inquiry.emailError || "The email could not be sent."
      : `Still saved. Add ${mail.missing.join(", ")} to .env and restart to start sending.`;
    res.json({ ok: delivery.status === "sent" || !mail.ready, inquiry: delivery.inquiry, message });
  } catch (err) {
    next(err);
  }
});

app.post("/api/mail/test", async (req, res, next) => {
  try {
    if (!isAdmin(req)) {
      return res.status(401).json({ ok: false, error: "Admin key required." });
    }
    const result = await sendTest();
    res.json(result);
  } catch (err) {
    if (err.status === 400) {
      return res.status(400).json({ ok: false, error: err.message });
    }
    next(err);
  }
});

app.use("/api", (_req, res) => {
  res.status(404).json({ ok: false, error: "Not found." });
});

app.use(express.static(path.join(root, "frontend"), { extensions: ["html"] }));

app.use((_req, res) => {
  res.status(404).sendFile(path.join(root, "frontend", "404.html"));
});

app.use((err, _req, res, _next) => {
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ ok: false, error: "That request was not valid JSON." });
  }
  console.error(err);
  res.status(500).json({ ok: false, error: "Something went wrong. Try again." });
});

app.listen(PORT, () => {
  const mail = mailStatus();
  console.log(`greenbluered studio running at http://localhost:${PORT}`);
  console.log("Inquiries database: data/orbit.db");
  if (mail.ready) {
    console.log(`Mailbox connected. Briefs email to ${mail.to}`);
    flushQueued()
      .then((sent) => {
        if (sent) console.log(`Emailed ${sent} queued brief${sent === 1 ? "" : "s"}.`);
      })
      .catch((err) => console.error(err));
  } else {
    console.log(`Mailbox not connected yet. Add ${mail.missing.join(", ")} to .env`);
  }
});

function loadEnv(file) {
  let text = "";
  try {
    text = fs.readFileSync(file, "utf8");
  } catch {
    return;
  }
  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq < 1) continue;
    const key = trimmed.slice(0, eq).trim();
    let value = trimmed.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (process.env[key] == null || process.env[key] === "") process.env[key] = value;
  }
}

function clientIp(req) {
  return req.ip || req.socket?.remoteAddress || "unknown";
}

function allow(ip) {
  const now = Date.now();
  const windowMs = 10 * 60 * 1000;
  const recent = (hits.get(ip) || []).filter((t) => now - t < windowMs);
  if (recent.length >= 8) {
    hits.set(ip, recent);
    return false;
  }
  recent.push(now);
  hits.set(ip, recent);
  return true;
}

function clean(value, max) {
  return String(value ?? "")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "")
    .trim()
    .slice(0, max);
}

function parseBrief(body) {
  if (!body || typeof body !== "object") {
    return { ok: false, error: "Send a project brief." };
  }

  const name = clean(body.name, 80);
  const email = clean(body.email, 120);
  const type = clean(body.type, 80);
  const timeline = clean(body.timeline, 40);
  const message = clean(body.message, 4000);

  if (name.length < 2) return { ok: false, error: "Add your name." };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false, error: "Add a valid email." };
  }
  if (!PROJECT_TYPES.includes(type)) return { ok: false, error: "Pick a project type." };
  if (!TIMELINES.includes(timeline)) return { ok: false, error: "Pick a timeline." };
  if (message.length < 8) {
    return { ok: false, error: "Tell us a little more about the project." };
  }

  return { ok: true, value: { name, email, type, timeline, message } };
}

function buildBrief(value, to) {
  return [
    `To: ${to}`,
    `Subject: New project, ${value.type}`,
    "",
    "Hi greenbluered studio,",
    "",
    `I'm ${value.name} (${value.email}).`,
    `Project: ${value.type}`,
    `Timeline: ${value.timeline}`,
    "",
    value.message,
    "",
  ].join("\n");
}

function isAdmin(req) {
  return safeEqual(req.get("x-admin-key") || "", ADMIN_KEY);
}

function safeEqual(a, b) {
  const left = Buffer.from(String(a));
  const right = Buffer.from(String(b));
  if (left.length !== right.length) {
    crypto.timingSafeEqual(right, right);
    return false;
  }
  return crypto.timingSafeEqual(left, right);
}
