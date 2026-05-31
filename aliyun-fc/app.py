import html
import json
import os
import smtplib
import ssl
import uuid
from email.message import EmailMessage
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer


ALLOWED_ORIGIN = os.getenv("ALLOWED_ORIGIN", "https://yijia-atelier.com")
MAX_FIELD_LENGTH = 2000
REQUIRED_ENV = (
    "SMTP_HOST",
    "SMTP_PORT",
    "SMTP_USER",
    "SMTP_PASS",
    "MAIL_FROM",
    "MAIL_TO",
)


def clean(value, max_length=MAX_FIELD_LENGTH):
    return str(value or "").strip()[:max_length]


def allowed_origin(origin):
    return ALLOWED_ORIGIN if origin == ALLOWED_ORIGIN else ALLOWED_ORIGIN


class EnquiryHandler(BaseHTTPRequestHandler):
    def send_json(self, status_code, body):
        origin = self.headers.get("Origin", "")
        payload = json.dumps(body).encode("utf-8")
        self.send_response(status_code)
        self.send_header("Access-Control-Allow-Origin", allowed_origin(origin))
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.send_header("Access-Control-Allow-Methods", "POST, OPTIONS")
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Vary", "Origin")
        self.send_header("Content-Length", str(len(payload)))
        self.end_headers()
        self.wfile.write(payload)

    def do_OPTIONS(self):
        self.send_json(204, {})

    def do_POST(self):
        origin = self.headers.get("Origin", "")
        if origin and origin != ALLOWED_ORIGIN:
            self.send_json(403, {"ok": False, "error": "Origin not allowed"})
            return

        try:
            missing = [name for name in REQUIRED_ENV if not os.getenv(name)]
            if missing:
                raise RuntimeError("Missing environment variables: " + ", ".join(missing))

            length = int(self.headers.get("Content-Length", "0"))
            body = json.loads(self.rfile.read(length).decode("utf-8") or "{}")

            if clean(body.get("bot-field")):
                self.send_json(200, {"ok": True})
                return

            enquiry = {
                "Name": clean(body.get("name"), 120),
                "Email": clean(body.get("email"), 240),
                "Company / Brand": clean(body.get("company"), 240),
                "Destination": clean(body.get("country"), 120),
                "Product type": clean(body.get("product-type"), 120),
                "Estimated quantity": clean(body.get("quantity"), 120),
                "Timeline": clean(body.get("timeline"), 120),
                "Design brief": clean(body.get("message")),
            }

            if not enquiry["Name"] or "@" not in enquiry["Email"]:
                self.send_json(400, {"ok": False, "error": "Name and valid email are required"})
                return

            enquiry_id = str(uuid.uuid4())
            rows = [("Enquiry ID", enquiry_id)] + [
                (label, value) for label, value in enquiry.items() if value
            ]

            message = EmailMessage()
            message["From"] = os.environ["MAIL_FROM"]
            message["To"] = os.environ["MAIL_TO"]
            message["Reply-To"] = enquiry["Email"]
            company = enquiry["Company / Brand"]
            suffix = f" / {company}" if company else ""
            message["Subject"] = f"New belt enquiry - {enquiry['Name']}{suffix}"
            message.set_content("\n".join(f"{label}: {value}" for label, value in rows))
            message.add_alternative(
                "<h2>New belt enquiry</h2>"
                '<table cellpadding="8" cellspacing="0" border="1" '
                'style="border-collapse:collapse;border-color:#ddd;">'
                + "".join(
                    f'<tr><th align="left">{html.escape(label)}</th>'
                    f"<td>{html.escape(value).replace(chr(10), '<br>')}</td></tr>"
                    for label, value in rows
                )
                + "</table><p>Reply directly to this email to contact the buyer.</p>",
                subtype="html",
            )

            context = ssl.create_default_context()
            with smtplib.SMTP_SSL(
                os.environ["SMTP_HOST"],
                int(os.environ["SMTP_PORT"]),
                context=context,
                timeout=15,
            ) as smtp:
                smtp.login(os.environ["SMTP_USER"], os.environ["SMTP_PASS"])
                smtp.send_message(message)

            self.send_json(200, {"ok": True, "id": enquiry_id})
        except Exception as error:
            print("enquiry_error", repr(error), flush=True)
            self.send_json(500, {"ok": False, "error": "Unable to send enquiry"})

    def log_message(self, format_string, *args):
        print(format_string % args, flush=True)


if __name__ == "__main__":
    port = int(os.getenv("PORT", "9000"))
    server = ThreadingHTTPServer(("0.0.0.0", port), EnquiryHandler)
    print(f"YIJIA enquiry service listening on port {port}", flush=True)
    server.serve_forever()
