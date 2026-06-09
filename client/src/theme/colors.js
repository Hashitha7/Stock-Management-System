export const getThemeColors = (isDarkMode) => ({
  pageBackground: isDarkMode
    ? "radial-gradient(circle at top, rgba(14, 116, 144, 0.35), rgba(15, 23, 42, 0.94) 45%, rgba(2, 6, 23, 1) 100%)"
    : "radial-gradient(circle at top, rgba(125, 211, 252, 0.45), rgba(241, 245, 249, 0.98) 45%, rgba(226, 232, 240, 1) 100%)",
  pageBackgroundStrong: isDarkMode
    ? "radial-gradient(circle at top, rgba(14, 116, 144, 0.7), rgba(15, 23, 42, 0.92) 45%, rgba(2, 6, 23, 1) 100%)"
    : "radial-gradient(circle at top, rgba(125, 211, 252, 0.65), rgba(241, 245, 249, 0.98) 45%, rgba(226, 232, 240, 1) 100%)",
  panelBackground: isDarkMode ? "#0b1220" : "#ffffff",
  panelBorder: isDarkMode ? "#334155" : "#cbd5e1",
  panelShadow: isDarkMode
    ? "0 24px 60px rgba(2, 6, 23, 0.5)"
    : "0 20px 45px rgba(148, 163, 184, 0.28)",
  tableHeaderBackground: isDarkMode ? "#0f172a" : "#f1f5f9",
  tableRowBorder: isDarkMode ? "#1e293b" : "#e2e8f0",
  mutedText: isDarkMode ? "#94a3b8" : "#475569",
  softText: isDarkMode ? "#cbd5e1" : "#334155",
  strongText: isDarkMode ? "#f8fafc" : "#0f172a",
  bodyText: isDarkMode ? "#e2e8f0" : "#0f172a",
  inputBackground: isDarkMode ? "#0f172a" : "#f8fafc",
  inputBorder: isDarkMode ? "#334155" : "#cbd5e1",
  inputText: isDarkMode ? "#e2e8f0" : "#0f172a",
  buttonBackground: isDarkMode ? "#111827" : "#e2e8f0",
  buttonText: isDarkMode ? "#ffffff" : "#0f172a",
  buttonDisabledBackground: isDarkMode ? "#334155" : "#cbd5e1",
  linkBackground: isDarkMode ? "#111827" : "#f1f5f9",
  linkText: isDarkMode ? "#e2e8f0" : "#0f172a",
  dangerBackground: isDarkMode ? "rgba(127, 29, 29, 0.45)" : "#fee2e2",
  dangerBorder: isDarkMode ? "#7f1d1d" : "#fca5a5",
  dangerText: isDarkMode ? "#fecaca" : "#7f1d1d",
  successBackground: isDarkMode ? "rgba(20, 83, 45, 0.45)" : "#dcfce7",
  successText: isDarkMode ? "#86efac" : "#166534",
  modalOverlay: isDarkMode ? "rgba(2, 6, 23, 0.7)" : "rgba(15, 23, 42, 0.25)",
  accentDanger: isDarkMode ? "#fca5a5" : "#b91c1c",
  roleAdminBackground: isDarkMode ? "#111827" : "#e2e8f0",
  roleUserBackground: isDarkMode ? "#075985" : "#bae6fd"
});
