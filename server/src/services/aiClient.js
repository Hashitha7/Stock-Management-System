const DEFAULT_COMPLETIONS_URL = "https://api.openai.com/v1/chat/completions";
const DEFAULT_OLLAMA_URL = "http://127.0.0.1:11434/api/chat";
const DEFAULT_GEMINI_URL = "https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent";

const isLocalUrl = (value) => {
  if (!value) return false;

  try {
    const url = new URL(value);
    return ["127.0.0.1", "localhost", "::1"].includes(url.hostname);
  } catch {
    return false;
  }
};

const getProvider = () => {
  const provider = String(process.env.AI_PROVIDER || "openai-compatible")
    .trim()
    .toLowerCase();

  if (provider === "ollama") {
    return "ollama";
  }

  if (provider === "gemini" || provider === "google") {
    return "gemini";
  }

  return "openai-compatible";
};

const getGeminiUrl = () => {
  const model = process.env.AI_MODEL;
  const template = process.env.AI_CHAT_COMPLETIONS_URL || DEFAULT_GEMINI_URL;

  if (template.includes("{model}")) {
    return template.replace("{model}", encodeURIComponent(model));
  }

  if (template.includes(":generateContent") || template.includes("?key=")) {
    return template;
  }

  return DEFAULT_GEMINI_URL.replace("{model}", encodeURIComponent(model));
};

const getAuthHeaders = () => {
  const apiKey = process.env.AI_API_KEY;
  if (!apiKey) {
    return null;
  }

  const headerName = process.env.AI_API_KEY_HEADER || "Authorization";
  const prefix = process.env.AI_API_KEY_PREFIX ?? "Bearer ";
  const headerValue = headerName.toLowerCase() === "authorization"
    ? `${prefix}${apiKey}`.trim()
    : apiKey;

  return {
    [headerName]: headerValue
  };
};

const createOpenAiCompatibleCompletion = async ({ systemPrompt, userPrompt }) => {
  const url = process.env.AI_CHAT_COMPLETIONS_URL || DEFAULT_COMPLETIONS_URL;
  const headers = getAuthHeaders();
  const temperature = Number(process.env.AI_TEMPERATURE ?? 0.2);
  const maxTokens = Number(process.env.AI_MAX_TOKENS ?? 700);

  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...headers
    },
    body: JSON.stringify({
      model: process.env.AI_MODEL,
      temperature: Number.isFinite(temperature) ? temperature : 0.2,
      max_tokens: Number.isFinite(maxTokens) ? maxTokens : 700,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt }
      ]
    })
  });

  if (!response.ok) {
    const errorText = await response.text();
    const error = new Error(errorText || "Assistant model request failed");
    error.status = 502;
    throw error;
  }

  const data = await response.json();
  return {
    content: data?.choices?.[0]?.message?.content?.trim() || null,
    mode: isLocalUrl(url) ? "ai-local-openai-compatible" : "ai-remote-openai-compatible",
    provider: "openai-compatible"
  };
};

const createOllamaCompletion = async ({ systemPrompt, userPrompt }) => {
  const url = process.env.AI_CHAT_COMPLETIONS_URL || DEFAULT_OLLAMA_URL;
  const temperature = Number(process.env.AI_TEMPERATURE ?? 0.2);
  const maxTokens = Number(process.env.AI_MAX_TOKENS ?? 700);

  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      model: process.env.AI_MODEL,
      stream: false,
      options: {
        temperature: Number.isFinite(temperature) ? temperature : 0.2,
        num_predict: Number.isFinite(maxTokens) ? maxTokens : 700
      },
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt }
      ]
    })
  });

  if (!response.ok) {
    const errorText = await response.text();
    const error = new Error(errorText || "Ollama request failed");
    error.status = 502;
    throw error;
  }

  const data = await response.json();
  return {
    content: data?.message?.content?.trim() || null,
    mode: "ai-local-ollama",
    provider: "ollama"
  };
};

const createGeminiCompletion = async ({ systemPrompt, userPrompt }) => {
  const url = new URL(getGeminiUrl());
  const temperature = Number(process.env.AI_TEMPERATURE ?? 0.2);
  const maxTokens = Number(process.env.AI_MAX_TOKENS ?? 700);
  const apiKey = process.env.AI_API_KEY;

  if (!apiKey) {
    const error = new Error("Gemini requires AI_API_KEY");
    error.status = 500;
    throw error;
  }

  if (!url.searchParams.has("key")) {
    url.searchParams.set("key", apiKey);
  }

  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      systemInstruction: {
        parts: [{ text: systemPrompt }]
      },
      contents: [
        {
          role: "user",
          parts: [{ text: userPrompt }]
        }
      ],
      generationConfig: {
        temperature: Number.isFinite(temperature) ? temperature : 0.2,
        maxOutputTokens: Number.isFinite(maxTokens) ? maxTokens : 700
      }
    })
  });

  if (!response.ok) {
    const errorText = await response.text();
    const error = new Error(errorText || "Gemini request failed");
    error.status = 502;
    throw error;
  }

  const data = await response.json();
  const content = (data?.candidates?.[0]?.content?.parts || [])
    .map((part) => part?.text || "")
    .join("")
    .trim();

  return {
    content: content || null,
    mode: "ai-remote-gemini",
    provider: "gemini"
  };
};

export const isAiConfigured = () => {
  if (!process.env.AI_MODEL) {
    return false;
  }

  const provider = getProvider();
  if (provider === "ollama") {
    return true;
  }

  if (provider === "gemini") {
    return Boolean(process.env.AI_API_KEY);
  }

  return Boolean(process.env.AI_CHAT_COMPLETIONS_URL || process.env.AI_API_KEY);
};

export const createAssistantCompletion = async ({ systemPrompt, userPrompt }) => {
  if (!isAiConfigured()) {
    return null;
  }

  if (getProvider() === "ollama") {
    return createOllamaCompletion({ systemPrompt, userPrompt });
  }

  if (getProvider() === "gemini") {
    return createGeminiCompletion({ systemPrompt, userPrompt });
  }

  return createOpenAiCompatibleCompletion({ systemPrompt, userPrompt });
};