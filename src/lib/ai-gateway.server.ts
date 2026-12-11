import { createOpenAICompatible } from "@ai-sdk/openai-compatible";

export function createAiProvider(apiKey: string) {
  const baseURL = process.env.AI_BASE_URL;
  if (!baseURL) throw new Error("Missing AI_BASE_URL");
  return createOpenAICompatible({
    name: "external-ai",
    baseURL,
    apiKey,
    supportsStructuredOutputs: false,
  });
}
