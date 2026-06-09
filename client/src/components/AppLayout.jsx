import { Outlet } from "react-router-dom";
import { Moon, Sun } from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import FloatingAssistant from "./FloatingAssistant.jsx";
import NavBar from "./NavBar.jsx";

const AppLayout = () => {
  const { user, logout } = useAuth();
  const { isDarkMode, toggleTheme } = useTheme();

  const styles = {
    root: {
      display: "flex",
      minHeight: "100dvh",
      background:
        isDarkMode
          ? "radial-gradient(circle at top, rgba(14, 116, 144, 0.35), rgba(15, 23, 42, 0.95) 45%, rgba(2, 6, 23, 1) 100%)"
          : "radial-gradient(circle at top, rgba(125, 211, 252, 0.45), rgba(241, 245, 249, 0.98) 45%, rgba(226, 232, 240, 1) 100%)",
      color: isDarkMode ? "#e2e8f0" : "#0f172a",
      transition: "background 0.2s ease, color 0.2s ease"
    },
    main: {
      flex: 1,
      padding: "24px"
    },
    topRow: {
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 16
    },
    actions: {
      display: "flex",
      gap: 10,
      alignItems: "center"
    },
    themeButton: {
      borderRadius: 12,
      border: isDarkMode ? "1px solid #334155" : "1px solid #94a3b8",
      width: 44,
      height: 44,
      display: "grid",
      placeItems: "center",
      padding: 0,
      fontSize: 18,
      fontWeight: 600,
      background: isDarkMode ? "#0f172a" : "#e2e8f0",
      color: isDarkMode ? "#e2e8f0" : "#0f172a",
      cursor: "pointer"
    },
    signOutButton: {
      borderRadius: 12,
      border: isDarkMode ? "1px solid #334155" : "1px solid #94a3b8",
      padding: "10px 14px",
      fontSize: 14,
      fontWeight: 600,
      background: isDarkMode ? "#111827" : "#f8fafc",
      color: isDarkMode ? "#e2e8f0" : "#0f172a",
      cursor: "pointer"
    }
  };

  return (
    <div style={styles.root}>
      <NavBar />
      <main style={styles.main}>
        <div style={styles.topRow}>
          <div />
          <div style={styles.actions}>
            <button
              onClick={toggleTheme}
              style={styles.themeButton}
              aria-label={isDarkMode ? "Switch to light mode" : "Switch to dark mode"}
              title={isDarkMode ? "Switch to light mode" : "Switch to dark mode"}
            >
              {isDarkMode ? <Sun size={18} strokeWidth={2} /> : <Moon size={18} strokeWidth={2} />}
            </button>
            {user && (
              <button onClick={logout} style={styles.signOutButton}>
                Sign out
              </button>
            )}
          </div>
        </div>
        <Outlet />
      </main>
      <FloatingAssistant />
    </div>
  );
};

export default AppLayout;
