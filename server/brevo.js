import { randomInt } from "node:crypto";

export const makeCode = () => String(randomInt(100000, 1000000));

export function sendCode(email, code, request, config) {
  return send(
    email,
    {
      subject: "Verify your Food Rescue email",
      textContent:
        "Your Food Rescue signup code is " +
        code +
        ". It expires in 10 minutes. Do not share it. If you did not request this, ignore this email.",
    },
    request,
    config,
  );
}
export function sendUpdate(email, item) {
  const reserved = item.status === "Reserved";
  return send(email, {
    subject: reserved
      ? "Food Rescue · Pickup reserved"
      : "Food Rescue · Pickup confirmed",
    textContent: [
      "Your pickup has been " + (reserved ? "reserved." : "completed."),
      item.title + " · " + item.portions + " portions",
      reserved
        ? "Collect before " +
          item.deadline.toUTCString() +
          ". Check your board for handover details."
        : "Thank you for helping rescue food.",
    ].join("\n"),
  });
}
async function send(email, message, request = fetch, config = process.env) {
  const BREVO_API_KEY = config.BREVO_API_KEY?.trim();
  const BREVO_SENDER_EMAIL = config.BREVO_SENDER_EMAIL?.trim();
  if (!BREVO_API_KEY || !BREVO_SENDER_EMAIL) {
    console.error("[Brevo] Missing", !BREVO_API_KEY ? "BREVO_API_KEY" : "BREVO_SENDER_EMAIL");
    throw new Error("Missing Brevo settings");
  }
  let response;
  try {
    response = await request("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      signal: AbortSignal.timeout(10000),
      headers: {
        "api-key": BREVO_API_KEY,
        "Content-Type": "application/json",
        accept: "application/json",
      },
      body: JSON.stringify({
        sender: { name: "Food Rescue", email: BREVO_SENDER_EMAIL },
        to: [{ email }],
        ...message,
      }),
    });
  } catch (error) {
    console.error("[Brevo]", error?.name === "TimeoutError" ? "Timeout" : "Request failed");
    throw new Error("Brevo delivery failed");
  }
  if (!response.ok) {
    // Never log raw responses, which may contain personal data.
    const known = ["unauthorized", "permission_denied", "not_enough_credits",
      "invalid_parameter", "missing_parameter", "account_under_validation",
      "too_many_requests", "access_denied", "not_acceptable", "forbidden"];
    let code;
    try {
      code = (await response.json()).code;
    } catch {
      // The HTTP status still helps diagnose non-JSON errors.
    }
    console.error("[Brevo] HTTP", response.status, known.includes(code) ? code : "unknown");
    throw new Error("Brevo delivery failed");
  }
}
