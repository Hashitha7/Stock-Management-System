import { useState } from "react";
import { Bot, MessageSquareText, X } from "lucide-react";
import { useTheme } from "../context/ThemeContext.jsx";
import { getThemeColors } from "../theme/colors.js";
import AssistantChat from "./AssistantChat.jsx";

const FloatingAssistant = () => {
  const { isDarkMode } = useTheme();
  const colors = getThemeColors(isDarkMode);
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      {isOpen ? (
        <div
          style={{
            position: "fixed",
            right: 24,
            bottom: 96,
            width: "min(420px, calc(100vw - 32px))",
            maxWidth: "calc(100vw - 32px)",
            zIndex: 40
          }}
        >
          <AssistantChat
            title="Assistant"
            compact
            headerActions={(
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Close assistant"
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 999,
                  border: `1px solid ${colors.panelBorder}`,
                  background: colors.inputBackground,
                  color: colors.bodyText,
                  display: "grid",
                  placeItems: "center",
                  cursor: "pointer",
                  flexShrink: 0
                }}
              >
                <X size={16} />
              </button>
            )}
          />
        </div>
      ) : null}

      <button
        type="button"
        onClick={() => setIsOpen((current) => !current)}
        aria-label={isOpen ? "Close assistant" : "Open assistant"}
        title={isOpen ? "Close assistant" : "Open assistant"}
        style={{
          position: "fixed",
          right: 24,
          bottom: 24,
          zIndex: 41,
          display: "inline-flex",
          alignItems: "center",
          gap: 10,
          padding: "14px 18px",
          borderRadius: 999,
          border: `1px solid ${isDarkMode ? "#38bdf8" : "#0284c7"}`,
          background: isDarkMode ? "linear-gradient(135deg, #0369a1, #0f172a)" : "linear-gradient(135deg, #0284c7, #0f766e)",
          color: "#ffffff",
          boxShadow: isDarkMode ? "0 18px 40px rgba(2, 6, 23, 0.45)" : "0 18px 36px rgba(2, 132, 199, 0.28)",
          cursor: "pointer",
          fontSize: 14,
          fontWeight: 700
        }}
      >
        {isOpen ? <X size={18} /> : <Bot size={18} />}
        <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
          <MessageSquareText size={15} />
          Assistant
        </span>
      </button>
    </>
  );
};

export default FloatingAssistant;