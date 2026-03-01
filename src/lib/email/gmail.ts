export interface EmailPayload {
  to: string;
  subject: string;
  body: string;
  applicant_name: string;
  job_title: string;
  company_name: string;
}

export async function sendEmail(
  payload: EmailPayload
): Promise<{ success: boolean; message_id?: string; error?: string }> {
  const apiKey = process.env.GMAIL_API_KEY;

  if (!apiKey) {
    console.log(`[MOCK EMAIL] Would send to: ${payload.to}`);
    console.log(`[MOCK EMAIL] Subject: ${payload.subject}`);
    console.log(
      `[MOCK EMAIL] For: ${payload.applicant_name} → ${payload.company_name}`
    );

    await new Promise((resolve) => setTimeout(resolve, 800));

    return {
      success: true,
      message_id:
        "mock_" + Date.now() + "_" + Math.random().toString(36).slice(2),
    };
  }

  try {
    const emailContent = [
      `To: ${payload.to}`,
      `Subject: ${payload.subject}`,
      `Content-Type: text/plain; charset=utf-8`,
      ``,
      payload.body,
    ].join("\n");

    const encoded = Buffer.from(emailContent)
      .toString("base64")
      .replace(/\+/g, "-")
      .replace(/\//g, "_")
      .replace(/=+$/, "");

    const response = await fetch(
      "https://gmail.googleapis.com/gmail/v1/users/me/messages/send",
      {
        method: "POST",
        headers: {
          Authorization: "Bearer " + apiKey,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ raw: encoded }),
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      return { success: false, error: `Gmail API error: ${errorText}` };
    }

    const data = await response.json();
    return { success: true, message_id: data.id };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    return { success: false, error: message };
  }
}
