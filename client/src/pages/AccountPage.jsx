import { useState } from "react";
import { Eye, EyeOff, KeyRound, Lock, UserCircle } from "lucide-react";
import api from "../services/api.js";
import { useAuth } from "../context/AuthContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import { getThemeColors } from "../theme/colors.js";

const iStyle = (c) => ({
  borderRadius: 10,
  border: `1px solid ${c.inputBorder}`,
  padding: "10px 12px",
  fontSize: 14,
  background: c.inputBackground,
  color: c.inputText,
  width: "100%",
  boxSizing: "border-box",
  outline: "none"
});

const AccountPage = () => {
  const { isDarkMode } = useTheme();
  const { user } = useAuth();
  const colors = getThemeColors(isDarkMode);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setMessage("");

    if (newPassword !== confirmPassword) {
      setError("New passwords do not match.");
      return;
    }
    if (newPassword.length < 6) {
      setError("New password must be at least 6 characters.");
      return;
    }

    setSubmitting(true);
    try {
      const { data } = await api.patch("/users/me/password", {
        currentPassword,
        newPassword
      });
      setMessage(data.message || "Password updated successfully.");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to update password.");
    } finally {
      setSubmitting(false);
    }
  };

  const accentBlue = isDarkMode ? "#38bdf8" : "#0284c7";
  const toggleStyle = {
    position: "absolute",
    right: 10,
    top: "50%",
    transform: "translateY(-50%)",
    background: "none",
    border: "none",
    cursor: "pointer",
    color: colors.mutedText,
    display: "flex",
    alignItems: "center",
    padding: 0
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 24, paddingBottom: 32 }}>
      <header>
        <h1 style={{ margin: 0, color: colors.strongText, fontSize: 26, fontWeight: 700 }}>Account</h1>
        <p style={{ margin: "4px 0 0", color: colors.mutedText, fontSize: 13 }}>Manage your account settings.</p>
      </header>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 20, alignItems: "start" }}>

        {/* Profile card */}
        <div style={{ background: colors.panelBackground, border: `1px solid ${colors.panelBorder}`, borderRadius: 14, padding: 24, display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: colors.mutedText, textTransform: "uppercase", letterSpacing: "0.07em" }}>Profile</div>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <div style={{
              width: 56, height: 56, borderRadius: "50%",
              background: isDarkMode ? "rgba(14,165,233,0.15)" : "rgba(2,132,199,0.1)",
              border: `2px solid ${accentBlue}`,
              display: "grid", placeItems: "center", flexShrink: 0
            }}>
              <UserCircle size={30} color={accentBlue} strokeWidth={1.5} />
            </div>
            <div>
              <div style={{ fontWeight: 700, fontSize: 16, color: colors.strongText }}>
                {user?.username || user?.name || user?.email || "User"}
              </div>
              <div style={{ fontSize: 13, color: colors.mutedText, marginTop: 2 }}>{user?.email || ""}</div>
              <div style={{
                display: "inline-block", marginTop: 6, padding: "2px 10px", borderRadius: 20,
                fontSize: 11, fontWeight: 700, textTransform: "capitalize",
                background: user?.role === "admin"
                  ? (isDarkMode ? "rgba(14,165,233,0.2)" : "rgba(2,132,199,0.12)")
                  : (isDarkMode ? "rgba(16,185,129,0.2)" : "rgba(5,150,105,0.12)"),
                color: user?.role === "admin" ? accentBlue : (isDarkMode ? "#34d399" : "#065f46"),
                border: `1px solid ${user?.role === "admin" ? accentBlue : (isDarkMode ? "#34d399" : "#6ee7b7")}`
              }}>
                {user?.role || "user"}
              </div>
            </div>
          </div>
        </div>

        {/* Change password card */}
        <div style={{ background: colors.panelBackground, border: `1px solid ${colors.panelBorder}`, borderRadius: 14, padding: 24, display: "flex", flexDirection: "column", gap: 14 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <KeyRound size={15} color={accentBlue} strokeWidth={2} />
            <div style={{ fontSize: 11, fontWeight: 700, color: colors.mutedText, textTransform: "uppercase", letterSpacing: "0.07em" }}>Change password</div>
          </div>

          {error && (
            <div style={{ padding: "10px 14px", background: colors.dangerBackground, border: `1px solid ${colors.dangerBorder}`, borderRadius: 8, color: colors.dangerText, fontSize: 13 }}>
              {error}
            </div>
          )}
          {message && (
            <div style={{ padding: "10px 14px", background: colors.successBackground, borderRadius: 8, color: colors.successText, fontSize: 13, fontWeight: 500 }}>
              {message}
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: "grid", gap: 12 }}>
            <label style={{ display: "grid", gap: 5, fontSize: 12, color: colors.mutedText }}>
              Current password
              <div style={{ position: "relative" }}>
                <input type={showCurrent ? "text" : "password"} value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)} required
                  style={{ ...iStyle(colors), paddingRight: 36 }} />
                <button type="button" style={toggleStyle} onClick={() => setShowCurrent((v) => !v)} tabIndex={-1}>
                  {showCurrent ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </label>

            <label style={{ display: "grid", gap: 5, fontSize: 12, color: colors.mutedText }}>
              New password
              <div style={{ position: "relative" }}>
                <input type={showNew ? "text" : "password"} value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)} required
                  style={{ ...iStyle(colors), paddingRight: 36 }} />
                <button type="button" style={toggleStyle} onClick={() => setShowNew((v) => !v)} tabIndex={-1}>
                  {showNew ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
              {newPassword.length > 0 && newPassword.length < 6 && (
                <span style={{ fontSize: 11, color: isDarkMode ? "#fca5a5" : "#b91c1c", display: "flex", alignItems: "center", gap: 4, marginTop: 2 }}>
                  <Lock size={10} /> At least 6 characters required
                </span>
              )}
            </label>

            <label style={{ display: "grid", gap: 5, fontSize: 12, color: colors.mutedText }}>
              Confirm new password
              <div style={{ position: "relative" }}>
                <input type={showConfirm ? "text" : "password"} value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)} required
                  style={{ ...iStyle(colors), paddingRight: 36, borderColor: confirmPassword && confirmPassword !== newPassword ? (isDarkMode ? "#fca5a5" : "#b91c1c") : colors.inputBorder }} />
                <button type="button" style={toggleStyle} onClick={() => setShowConfirm((v) => !v)} tabIndex={-1}>
                  {showConfirm ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
              {confirmPassword && confirmPassword !== newPassword && (
                <span style={{ fontSize: 11, color: isDarkMode ? "#fca5a5" : "#b91c1c", marginTop: 2 }}>Passwords do not match</span>
              )}
            </label>

            <button type="submit" disabled={submitting} style={{
              marginTop: 4, padding: "10px 20px", borderRadius: 10, border: "none",
              background: submitting ? colors.buttonDisabledBackground : (isDarkMode ? "#0ea5e9" : "#0284c7"),
              color: "#fff", fontWeight: 700, fontSize: 14,
              cursor: submitting ? "not-allowed" : "pointer", alignSelf: "flex-start"
            }}>
              {submitting ? "Updating\u2026" : "Update password"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default AccountPage;
