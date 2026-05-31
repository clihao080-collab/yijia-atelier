"use strict";

const crypto = require("crypto");
const nodemailer = require("nodemailer");

const MAX_FIELD_LENGTH = 2000;
const REQUIRED_ENV = [
  "SMTP_HOST",
  "SMTP_PORT",
  "SMTP_USER",
  "SMTP_PASS",
  "MAIL_FROM",
  "MAIL_TO",
];

function corsHeaders(origin) {
  const allowedOrigin = process.env.ALLOWED_ORIGIN || "https://yijia-atelier.com";
  return {
    "Access-Control-Allow-Origin": origin === allowedOrigin ? origin : allowedOrigin,
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Content-Type": "application/json; charset=utf-8",
    "Vary": "Origin",
  };
}

function response(statusCode, body, origin) {
  return {
    statusCode,
    headers: corsHeaders(origin),
    body: JSON.stringify(body),
  };
}

function clean(value, maxLength = MAX_FIELD_LENGTH) {
  return String(value || "").trim().slice(0, maxLength);
}

function parseBody(event) {
  if (!event.body) return {};
  const decoded = event.isBase64Encoded
    ? Buffer.from(event.body, "base64").toString("utf8")
    : event.body;
  return JSON.parse(decoded);
}

function escapeHtml(value) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function validateEnvironment() {
  const missing = REQUIRED_ENV.filter((name) => !process.env[name]);
  if (missing.length) throw new Error(`Missing environment variables: ${missing.join(", ")}`);
}

exports.handler = async (event) => {
  const method = event.requestContext?.http?.method || event.httpMethod || "GET";
  const origin = event.headers?.origin || event.headers?.Origin || "";

  if (method === "OPTIONS") return response(204, {}, origin);
  if (method !== "POST") return response(405, { ok: false, error: "Method not allowed" }, origin);

  const allowedOrigin = process.env.ALLOWED_ORIGIN || "https://yijia-atelier.com";
  const isLocalDevelopment = process.env.NODE_ENV === "development"
    && /^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(origin);
  if (origin && origin !== allowedOrigin && !isLocalDevelopment) {
    return response(403, { ok: false, error: "Origin not allowed" }, origin);
  }

  try {
    validateEnvironment();
    const body = parseBody(event);

    if (clean(body["bot-field"])) {
      return response(200, { ok: true }, origin);
    }

    const enquiry = {
      name: clean(body.name, 120),
      email: clean(body.email, 240),
      company: clean(body.company, 240),
      country: clean(body.country, 120),
      productType: clean(body["product-type"], 120),
      quantity: clean(body.quantity, 120),
      timeline: clean(body.timeline, 120),
      message: clean(body.message),
    };

    if (!enquiry.name || !enquiry.email || !enquiry.email.includes("@")) {
      return response(400, { ok: false, error: "Name and valid email are required" }, origin);
    }

    const id = crypto.randomUUID();
    const rows = [
      ["Enquiry ID", id],
      ["Name", enquiry.name],
      ["Email", enquiry.email],
      ["Company / Brand", enquiry.company],
      ["Destination", enquiry.country],
      ["Product type", enquiry.productType],
      ["Estimated quantity", enquiry.quantity],
      ["Timeline", enquiry.timeline],
      ["Design brief", enquiry.message],
    ].filter(([, value]) => value);

    const text = rows.map(([label, value]) => `${label}: ${value}`).join("\n");
    const html = `
      <h2>New belt enquiry</h2>
      <table cellpadding="8" cellspacing="0" border="1" style="border-collapse:collapse;border-color:#ddd;">
        ${rows.map(([label, value]) => `<tr><th align="left">${escapeHtml(label)}</th><td>${escapeHtml(value).replaceAll("\n", "<br>")}</td></tr>`).join("")}
      </table>
      <p>Reply directly to this email to contact the buyer.</p>
    `;

    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT),
      secure: String(process.env.SMTP_SECURE || "true") === "true",
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });

    await transporter.sendMail({
      from: process.env.MAIL_FROM,
      to: process.env.MAIL_TO,
      replyTo: enquiry.email,
      subject: `New belt enquiry - ${enquiry.name}${enquiry.company ? ` / ${enquiry.company}` : ""}`,
      text,
      html,
    });

    return response(200, { ok: true, id }, origin);
  } catch (error) {
    console.error("enquiry_error", error);
    return response(500, { ok: false, error: "Unable to send enquiry" }, origin);
  }
};
