import { useEffect, useRef, useState } from "react";
import { Bot, LoaderCircle, MessageSquareText, RefreshCw, SendHorizontal, Sparkles } from "lucide-react";
import api from "../services/api.js";
import { useTheme } from "../context/ThemeContext.jsx";
import { getThemeColors } from "../theme/colors.js";

const ASSISTANT_CHAT_STORAGE_KEY = "hardware-stock-assistant-chat";

const loadStoredChatState = () => {
  if (typeof window === "undefined") {
    return {
      draft: "",
      days: 30,
      mode: "",
      messages: []
    };
  }

  try {
    const rawValue = window.localStorage.getItem(ASSISTANT_CHAT_STORAGE_KEY);
    if (!rawValue) {
      return {
        draft: "",
        days: 30,
        mode: "",
        messages: []
      };
    }

    const parsed = JSON.parse(rawValue);

    return {
      draft: typeof parsed?.draft === "string" ? parsed.draft : "",
      days: ranges.includes(parsed?.days) ? parsed.days : 30,
      mode: typeof parsed?.mode === "string" ? parsed.mode : "",
      messages: Array.isArray(parsed?.messages)
        ? parsed.messages
            .filter((message) => message && typeof message.content === "string" && (message.role === "user" || message.role === "assistant"))
            .slice(-30)
        : []
    };
  } catch {
    return {
      draft: "",
      days: 30,
      mode: "",
      messages: []
    };
  }
};

const starterQuestions = [
  "Summarize sales vs purchases for the last 30 days.",
  "Which items are low on stock right now?",
  "What are the top selling items this month?",
  "Which suppliers account for the highest recent purchase spend?"
];

const ranges = [7, 30, 90, 180];

const getModeLabel = (mode) => {
  if (mode === "ai-local-ollama") {
    return "Local Ollama model";
  }

  if (mode === "ai-local-openai-compatible") {
    return "Local model";
  }

  if (mode === "ai-remote-openai-compatible" || mode === "ai") {
    return "Hosted AI";
  }

//   if (mode === "ai-remote-gemini") {
//     return "Hosted Gemini";
//   }

  if (mode === "local-fallback") {
    return "Local data fallback";
  }

  return "Live data";
};

const panelStyle = (colors) => ({
  background: colors.panelBackground,
  border: `1px solid ${colors.panelBorder}`,
  borderRadius: 20,
  boxShadow: colors.panelShadow
});

const AssistantChat = ({ title = "AI Assistant", compact = false, autoFocus = false, headerActions = null }) => {
  const { isDarkMode } = useTheme();
  const colors = getThemeColors(isDarkMode);
  const messagesContainerRef = useRef(null);
  const [draft, setDraft] = useState(() => loadStoredChatState().draft);
  const [days, setDays] = useState(() => loadStoredChatState().days);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [mode, setMode] = useState(() => loadStoredChatState().mode);
  const [messages, setMessages] = useState(() => loadStoredChatState().messages);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    window.localStorage.setItem(
      ASSISTANT_CHAT_STORAGE_KEY,
      JSON.stringify({
        draft,
        days,
        mode,
        messages: messages.slice(-30)
      })
    );
  }, [days, draft, messages, mode]);

  useEffect(() => {
    if (!messagesContainerRef.current) {
      return;
    }

    messagesContainerRef.current.scrollTop = messagesContainerRef.current.scrollHeight;
  }, [loading, messages]);

  const submitQuestion = async (nextQuestion) => {
    const text = String(nextQuestion ?? draft).trim();
    if (!text || loading) {
      return;
    }

    setLoading(true);
    setError("");
    setDraft("");
    setMessages((current) => [...current, { role: "user", content: text }].slice(-30));

    try {
      const { data } = await api.post("/assistant/query", {
        question: text,
        days
      });

      setMode(data?.mode || "");
      setMessages((current) => [
        ...current,
        {
          role: "assistant",
          content: data?.answer || "No answer returned.",
          mode: data?.mode || ""
        }
      ].slice(-30));
    } catch (err) {
      const message = err?.response?.data?.message || "Failed to get assistant response";
      setError(message);
      setMessages((current) => [...current, { role: "assistant", content: message, error: true }].slice(-30));
    } finally {
      setLoading(false);
    }
  };

  const inputRows = compact ? 3 : 4;
  const chatHeight = compact ? "min(640px, calc(100vh - 140px))" : "min(760px, calc(100vh - 180px))";
  const canClearChat = !loading && (messages.length > 0 || Boolean(draft));

  const handleClearChat = () => {
    setMessages([]);
    setDraft("");
    setError("");
    setMode("");
  };

  return (
    <section
      style={{
        ...panelStyle(colors),
        display: "flex",
        flexDirection: "column",
        height: chatHeight,
        maxHeight: chatHeight,
        overflow: "hidden"
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          gap: 12,
          alignItems: "flex-start",
          padding: compact ? "18px 18px 14px" : "22px 22px 18px",
          borderBottom: `1px solid ${colors.panelBorder}`
        }}
      >
        {/* <div style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
          <div
            style={{
              width: 40,
              height: 40,
              borderRadius: 14,
              display: "grid",
              placeItems: "center",
              background: isDarkMode ? "rgba(56, 189, 248, 0.14)" : "rgba(2, 132, 199, 0.1)",
              border: `1px solid ${colors.panelBorder}`,
              flexShrink: 0
            }}
          >
            <Bot size={18} color={isDarkMode ? "#38bdf8" : "#0284c7"} />
          </div>
          <div>
            <h1 style={{ margin: 0, color: colors.strongText, fontSize: compact ? 18 : 22, fontWeight: 700 }}>{title}</h1>
            <p style={{ margin: "6px 0 0", color: colors.mutedText, fontSize: 13, lineHeight: 1.5 }}>
              Ask about sales, purchases, stock, and suppliers using live business data.
            </p>
          </div>
        </div> */}

        <div style={{ display: "flex", alignItems: "center", gap: 8, marginLeft: "auto" }}>
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              padding: "8px 12px",
              borderRadius: 999,
              border: `1px solid ${colors.panelBorder}`,
              background: colors.inputBackground,
              color: colors.softText,
              fontSize: 12,
              fontWeight: 600,
              whiteSpace: "nowrap"
            }}
          >
            <Sparkles size={14} color={isDarkMode ? "#38bdf8" : "#0284c7"} />
            {getModeLabel(mode)}
          </div>
          {compact ? (
            <button
              type="button"
              onClick={handleClearChat}
              disabled={!canClearChat}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                height: 34,
                padding: "0 12px",
                borderRadius: 999,
                border: `1px solid ${colors.inputBorder}`,
                background: colors.buttonBackground,
                color: colors.buttonText,
                cursor: canClearChat ? "pointer" : "not-allowed",
                fontWeight: 600,
                fontSize: 12,
                opacity: canClearChat ? 1 : 0.6
              }}
            >
              <RefreshCw size={14} />
              Clear chat
            </button>
          ) : null}
          {headerActions}
        </div>
      </div>

      <div
        style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          gap: 14,
          padding: compact ? 18 : 22,
          minHeight: 0
        }}
      >
        <div
          ref={messagesContainerRef}
          style={{
            flex: 1,
            minHeight: 0,
            overflowY: "auto",
            overscrollBehavior: "contain",
            display: "flex",
            flexDirection: "column",
            gap: 12,
            paddingRight: 4
          }}
        >
          {messages.length ? (
            messages.map((message, index) => {
              const isUser = message.role === "user";

              return (
                <div
                  key={`${message.role}-${index}`}
                  style={{
                    display: "flex",
                    justifyContent: isUser ? "flex-end" : "flex-start"
                  }}
                >
                  <div
                    style={{
                      maxWidth: "88%",
                      padding: "12px 14px",
                      borderRadius: isUser ? "18px 18px 6px 18px" : "18px 18px 18px 6px",
                      background: isUser
                        ? (isDarkMode ? "#0ea5e9" : "#0284c7")
                        : (message.error ? colors.dangerBackground : colors.inputBackground),
                      border: `1px solid ${message.error ? colors.dangerBorder : colors.panelBorder}`,
                      color: isUser ? "#ffffff" : (message.error ? colors.dangerText : colors.bodyText),
                      whiteSpace: "pre-wrap",
                      lineHeight: 1.6,
                      fontSize: 14
                    }}
                  >
                    {message.content}
                    {!isUser && message.mode ? (
                      <div style={{ marginTop: 8, fontSize: 11, color: colors.mutedText }}>
                        {getModeLabel(message.mode)}
                      </div>
                    ) : null}
                  </div>
                </div>
              );
            })
          ) : (
            <div
              style={{
                flex: 1,
                display: "grid",
                placeItems: "center",
                textAlign: "center",
                padding: compact ? "12px 4px" : "24px 16px",
                color: colors.mutedText
              }}
            >
              <div style={{ maxWidth: 520 }}>
                <div style={{ color: colors.strongText, fontSize: 18, fontWeight: 700, marginBottom: 8 }}>
                  Start a conversation
                </div>
                {/* <div style={{ fontSize: 14, lineHeight: 1.6 }}>
                  The assistant can summarize recent performance, highlight low stock, and answer inventory questions without leaving your current screen.
                </div> */}
                <div style={{ display: "flex", flexWrap: "wrap", gap: 10, justifyContent: "center", marginTop: 18 }}>
                  {starterQuestions.map((starter) => (
                    <button
                      key={starter}
                      type="button"
                      onClick={() => submitQuestion(starter)}
                      disabled={loading}
                      style={{
                        display: "inline-flex",
                        gap: 8,
                        alignItems: "center",
                        padding: "10px 12px",
                        borderRadius: 999,
                        border: `1px solid ${colors.panelBorder}`,
                        background: colors.inputBackground,
                        color: colors.bodyText,
                        cursor: loading ? "not-allowed" : "pointer",
                        fontSize: 12,
                        lineHeight: 1.4
                      }}
                    >
                      <MessageSquareText size={14} color={colors.mutedText} />
                      {starter}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {loading ? (
            <div style={{ display: "flex", alignItems: "center", gap: 10, color: colors.mutedText, fontSize: 13 }}>
              <LoaderCircle size={16} className="spin" />
              Generating answer...
            </div>
          ) : null}
        </div>

        {error && !messages.length ? (
          <div style={{ padding: "12px 14px", background: colors.dangerBackground, border: `1px solid ${colors.dangerBorder}`, borderRadius: 12, color: colors.dangerText, fontSize: 13 }}>
            {error}
          </div>
        ) : null}

        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
            <label style={{ display: "flex", alignItems: "center", gap: 10, color: colors.mutedText, fontSize: 12, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.06em" }}>
              Analysis window
              <select
                value={days}
                onChange={(event) => setDays(Number(event.target.value))}
                style={{
                  padding: "9px 12px",
                  borderRadius: 10,
                  border: `1px solid ${colors.inputBorder}`,
                  background: colors.inputBackground,
                  color: colors.inputText,
                  fontSize: 13
                }}
              >
                {ranges.map((range) => (
                  <option key={range} value={range}>{`Last ${range} days`}</option>
                ))}
              </select>
            </label>

            {!compact ? (
              <button
                type="button"
                onClick={handleClearChat}
                disabled={!canClearChat}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 8,
                  padding: "10px 14px",
                  borderRadius: 10,
                  border: `1px solid ${colors.inputBorder}`,
                  background: colors.buttonBackground,
                  color: colors.buttonText,
                  cursor: canClearChat ? "pointer" : "not-allowed",
                  fontWeight: 600,
                  opacity: canClearChat ? 1 : 0.6
                }}
              >
                <RefreshCw size={15} />
                Clear chat
              </button>
            ) : null}
          </div>

          <textarea
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder="Ask about inventory, suppliers, purchases, or sales..."
            rows={inputRows}
            autoFocus={autoFocus}
            style={{
              width: "100%",
              resize: "none",
              padding: "14px 16px",
              borderRadius: 16,
              border: `1px solid ${colors.inputBorder}`,
              background: colors.inputBackground,
              color: colors.inputText,
              boxSizing: "border-box",
              fontSize: 14,
              lineHeight: 1.5
            }}
          />

          <div style={{ display: "flex", justifyContent: "flex-end" }}>
            <button
              type="button"
              onClick={() => submitQuestion()}
              disabled={loading || !draft.trim()}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                padding: "11px 16px",
                borderRadius: 12,
                border: `1px solid ${colors.inputBorder}`,
                background: loading ? colors.buttonDisabledBackground : (isDarkMode ? "#0ea5e9" : "#0284c7"),
                color: "#ffffff",
                cursor: loading ? "not-allowed" : "pointer",
                fontWeight: 700
              }}
            >
              {loading ? <LoaderCircle size={15} className="spin" /> : <SendHorizontal size={15} />}
              Send
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};

export default AssistantChat;