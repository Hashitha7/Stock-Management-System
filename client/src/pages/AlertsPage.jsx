import { useTheme } from "../context/ThemeContext.jsx";
import { getThemeColors } from "../theme/colors.js";

const AlertsPage = () => {
  const { isDarkMode } = useTheme();
  const colors = getThemeColors(isDarkMode);

  return (
    <div style={{ display: "grid", gap: 6 }}>
      <h1 style={{ margin: 0, color: colors.strongText }}>Low-Stock Alerts</h1>
      <p style={{ margin: 0, color: colors.mutedText }}>
        Review items below reorder point.
      </p>
    </div>
  );
};

export default AlertsPage;
