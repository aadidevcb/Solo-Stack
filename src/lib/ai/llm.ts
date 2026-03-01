const keys = [
  process.env.GROK_API_KEY_1,
  process.env.GROK_API_KEY_2,
  process.env.GROK_API_KEY_3,
  process.env.GROK_API_KEY_4,
  process.env.GROK_API_KEY_5,
  process.env.GROK_API_KEY_6,
].filter(Boolean) as string[];

if (keys.length === 0) {
  throw new Error("No GROK API keys configured");
}

let currentKeyIndex = 0;

function getNextKey(): string {
  const key = keys[currentKeyIndex];
  currentKeyIndex = (currentKeyIndex + 1) % keys.length;
  return key;
}

export async function callLLM(
  systemPrompt: string,
  userPrompt: string
): Promise<string> {
  for (let attempt = 0; attempt < keys.length; attempt++) {
    const apiKey = getNextKey();

    try {
      const response = await fetch(
        "https://api.groq.com/openai/v1/chat/completions",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: "Bearer " + apiKey,
          },
          body: JSON.stringify({
            model: "llama-3.3-70b-versatile",
            max_tokens: 4000,
            messages: [
              { role: "system", content: systemPrompt },
              { role: "user", content: userPrompt },
            ],
          }),
        }
      );

      if (response.status === 429) {
        console.warn(
          `Key ${attempt + 1} rate limited, trying next key...`
        );
        continue;
      }

      if (!response.ok) {
        const error = await response.text();
        throw new Error(`Groq API error ${response.status}: ${error}`);
      }

      const data = await response.json();
      const text = data.choices[0].message.content;
      return text.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      if (message.includes("429") || message.includes("rate limit")) {
        console.warn(
          `Key ${attempt + 1} rate limited in catch, trying next...`
        );
        continue;
      }
      throw err;
    }
  }

  throw new Error("All 6 Groq API keys are rate limited");
}
