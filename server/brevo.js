import { randomInt } from "node:crypto";

export const makeCode = () => String(randomInt(100000, 1000000));

export async function sendCode(
  email,
  code,
  request = fetch,
  config = process.env,
) {
  const { BREVO_API_KEY, BREVO_SENDER_EMAIL } = config;
  if (!BREVO_API_KEY || !BREVO_SENDER_EMAIL)
    throw new Error("Missing Brevo settings");
  const response = await request("https://api.brevo.com/v3/smtp/email", {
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
      subject: "Verify your Food Rescue email",
      textContent:
        "Your Food Rescue signup code is " +
        code +
        ". It expires in 10 minutes. Do not share it. If you did not request this, ignore this email.",
    }),
  });
  if (!response.ok) throw new Error("Brevo delivery failed");
}
