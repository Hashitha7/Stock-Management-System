import { useState } from "react";
import { useAuth } from "../context/AuthContext.jsx";
import { useNavigate } from "react-router-dom";
import { useTheme } from "../context/ThemeContext.jsx";
import { getThemeColors } from "../theme/colors.js";

const LoginPage = () => {
  const { isDarkMode } = useTheme();
  const colors = getThemeColors(isDarkMode);
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleLogin = async (event) => {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await login({ email, password });
      navigate("/", { replace: true });
    } catch (err) {
      setError(err?.response?.data?.message || "Login failed");
    } finally {
      setSubmitting(false);
    }
  };

  const styles = {
    page: {
      minHeight: "100dvh",
      display: "grid",
      placeItems: "center",
      padding: "0",
      background: colors.pageBackgroundStrong,
      color: colors.bodyText
    },
    card: {
      width: "100%",
      maxWidth: 420,
      background: colors.panelBackground,
      borderRadius: 18,
      padding: "32px 28px",
      boxShadow: colors.panelShadow,
      border: `1px solid ${colors.panelBorder}`
    },
    title: {
      margin: 0,
      fontSize: 28,
      letterSpacing: "-0.02em",
      color: colors.strongText
    },
    subtitle: {
      marginTop: 8,
      marginBottom: 24,
      color: colors.mutedText
    },
    form: {
      display: "grid",
      gap: 16
    },
    label: {
      display: "grid",
      gap: 6,
      fontSize: 14,
      color: colors.softText
    },
    input: {
      borderRadius: 12,
      border: `1px solid ${colors.inputBorder}`,
      padding: "12px 14px",
      fontSize: 15,
      background: colors.inputBackground,
      color: colors.inputText,
      outline: "none"
    },
    button: {
      marginTop: 4,
      borderRadius: 12,
      border: "none",
      padding: "12px 16px",
      fontSize: 15,
      fontWeight: 600,
      background: colors.buttonBackground,
      color: colors.buttonText,
      cursor: "pointer",
      transition: "transform 0.15s ease, box-shadow 0.15s ease"
    },
    buttonDisabled: {
      background: colors.buttonDisabledBackground,
      cursor: "not-allowed",
      boxShadow: "none"
    },
    error: {
      color: colors.dangerText,
      background: colors.dangerBackground,
      borderRadius: 10,
      padding: "10px 12px",
      margin: 0,
      fontSize: 14,
      border: `1px solid ${colors.dangerBorder}`
    },
    hint: {
      marginTop: 18,
      fontSize: 13,
      color: colors.mutedText
    }
  };

  return (
    <div style={styles.page}>
      <div style={styles.card}>
        <h1 style={styles.title}>Sign in</h1>
        <p style={styles.subtitle}>Use your credentials to access the dashboard.</p>
        <form onSubmit={handleLogin} style={styles.form}>
          <label style={styles.label}>
            Email
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
              style={styles.input}
            />
          </label>
          <label style={styles.label}>
            Password
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
              style={styles.input}
            />
          </label>
          {error && <p style={styles.error}>{error}</p>}
          <button
            type="submit"
            disabled={submitting}
            style={{
              ...styles.button,
              ...(submitting ? styles.buttonDisabled : null)
            }}
          >
            {submitting ? "Signing in..." : "Sign in"}
          </button>
        </form>
        
      </div>
    </div>
  );
};

export default LoginPage;
