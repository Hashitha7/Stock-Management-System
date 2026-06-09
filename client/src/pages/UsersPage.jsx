import { useEffect, useState } from "react";
import { Eye, EyeOff, KeyRound, Shield, UserCircle, UserPlus, Users } from "lucide-react";
import api from "../services/api.js";
import { useTheme } from "../context/ThemeContext.jsx";
import { getThemeColors } from "../theme/colors.js";

const iStyle = (c) => ({
  borderRadius: 10,
  border: `1px solid ${c.inputBorder}`,
  padding: "9px 11px",
  fontSize: 13,
  background: c.inputBackground,
  color: c.inputText,
  width: "100%",
  boxSizing: "border-box",
  outline: "none"
});

const UsersPage = () => {
  const { isDarkMode } = useTheme();
  const colors = getThemeColors(isDarkMode);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [newUser, setNewUser] = useState({ name: "", email: "", role: "user", password: "" });
  const [showNewPw, setShowNewPw] = useState(false);
  const [creating, setCreating] = useState(false);
  const [resetPasswords, setResetPasswords] = useState({});
  const [showResetPw, setShowResetPw] = useState({});

  const showSuccess = (msg) => { setSuccessMsg(msg); setTimeout(() => setSuccessMsg(""), 3500); };

  const loadUsers = async () => {
    setLoading(true);
    setError("");
    try {
      const { data } = await api.get("/users");
      setUsers(data.users || []);
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to load users");
    } finally {
      setLoading(false);
    }
  };

  const updateUser = async (id, payload) => {
    try {
      await api.patch(`/users/${id}`, payload);
      await loadUsers();
      showSuccess("User updated.");
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to update user");
    }
  };

  const handleCreateUser = async (event) => {
    event.preventDefault();
    setCreating(true);
    setError("");
    try {
      await api.post("/users", newUser);
      setNewUser({ name: "", email: "", role: "user", password: "" });
      await loadUsers();
      showSuccess("User created successfully.");
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to create user");
    } finally {
      setCreating(false);
    }
  };

  const handleResetPassword = async (id) => {
    const password = resetPasswords[id];
    if (!password) return;
    setError("");
    try {
      await api.patch(`/users/${id}/password`, { password });
      setResetPasswords((prev) => ({ ...prev, [id]: "" }));
      showSuccess("Password reset successfully.");
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to reset password");
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const accentBlue = isDarkMode ? "#38bdf8" : "#0284c7";
  const toggleStyle = (id) => ({
    position: "absolute", right: 8, top: "50%", transform: "translateY(-50%)",
    background: "none", border: "none", cursor: "pointer", color: colors.mutedText,
    display: "flex", alignItems: "center", padding: 0
  });

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 24, paddingBottom: 32 }}>
      <header style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: 8 }}>
        <div>
          <h1 style={{ margin: 0, color: colors.strongText, fontSize: 26, fontWeight: 700 }}>Users</h1>
          <p style={{ margin: "4px 0 0", color: colors.mutedText, fontSize: 13 }}>Manage user accounts and access levels.</p>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 8, color: colors.mutedText, fontSize: 13 }}>
          <Users size={15} />
          <span>{users.length} user{users.length !== 1 ? "s" : ""}</span>
        </div>
      </header>

      {error && (
        <div style={{ padding: "12px 16px", background: colors.dangerBackground, border: `1px solid ${colors.dangerBorder}`, borderRadius: 8, color: colors.dangerText, fontSize: 13 }}>
          {error}
        </div>
      )}
      {successMsg && (
        <div style={{ padding: "12px 16px", background: colors.successBackground, borderRadius: 8, color: colors.successText, fontSize: 13, fontWeight: 500 }}>
          {successMsg}
        </div>
      )}

      {/* Create user form */}
      <div style={{ background: colors.panelBackground, border: `1px solid ${colors.panelBorder}`, borderRadius: 14, padding: 24, display: "flex", flexDirection: "column", gap: 16 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <UserPlus size={15} color={accentBlue} strokeWidth={2} />
          <div style={{ fontSize: 11, fontWeight: 700, color: colors.mutedText, textTransform: "uppercase", letterSpacing: "0.07em" }}>Create new user</div>
        </div>
        <form onSubmit={handleCreateUser} style={{ display: "grid", gap: 12 }}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 10 }}>
            <label style={{ display: "grid", gap: 5, fontSize: 12, color: colors.mutedText }}>
              Full name *
              <input value={newUser.name} onChange={(e) => setNewUser((p) => ({ ...p, name: e.target.value }))} required style={iStyle(colors)} placeholder="Jane Doe" />
            </label>
            <label style={{ display: "grid", gap: 5, fontSize: 12, color: colors.mutedText }}>
              Email address *
              <input type="email" value={newUser.email} onChange={(e) => setNewUser((p) => ({ ...p, email: e.target.value }))} required style={iStyle(colors)} placeholder="jane@example.com" />
            </label>
            <label style={{ display: "grid", gap: 5, fontSize: 12, color: colors.mutedText }}>
              Role
              <select value={newUser.role} onChange={(e) => setNewUser((p) => ({ ...p, role: e.target.value }))} style={iStyle(colors)}>
                <option value="user">User</option>
                <option value="admin">Admin</option>
              </select>
            </label>
            <label style={{ display: "grid", gap: 5, fontSize: 12, color: colors.mutedText }}>
              Password *
              <div style={{ position: "relative" }}>
                <input type={showNewPw ? "text" : "password"} value={newUser.password} onChange={(e) => setNewUser((p) => ({ ...p, password: e.target.value }))} required style={{ ...iStyle(colors), paddingRight: 32 }} placeholder="Min. 6 characters" />
                <button type="button" style={toggleStyle()} onClick={() => setShowNewPw((v) => !v)} tabIndex={-1}>
                  {showNewPw ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
              </div>
            </label>
          </div>
          <div>
            <button type="submit" disabled={creating} style={{ padding: "9px 20px", borderRadius: 10, border: "none", background: creating ? colors.buttonDisabledBackground : (isDarkMode ? "#0ea5e9" : "#0284c7"), color: "#fff", fontWeight: 700, fontSize: 13, cursor: creating ? "not-allowed" : "pointer" }}>
              {creating ? "Creating\u2026" : "Create user"}
            </button>
          </div>
        </form>
      </div>

      {/* Users list */}
      {loading ? (
        <div style={{ padding: "32px 0", textAlign: "center", color: colors.mutedText, fontSize: 14 }}>Loading users\u2026</div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {users.map((u) => {
            const uid = u._id || u.id;
            const isAdmin = u.role === "admin";
            return (
              <div key={uid} style={{ background: colors.panelBackground, border: `1px solid ${colors.panelBorder}`, borderRadius: 14, overflow: "hidden" }}>
                {/* User header */}
                <div style={{ padding: "14px 18px", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap", borderBottom: `1px solid ${colors.tableRowBorder}` }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                    <div style={{
                      width: 40, height: 40, borderRadius: "50%", flexShrink: 0, display: "grid", placeItems: "center",
                      background: isAdmin ? (isDarkMode ? "rgba(14,165,233,0.15)" : "rgba(2,132,199,0.1)") : (isDarkMode ? "rgba(16,185,129,0.15)" : "rgba(5,150,105,0.1)"),
                      border: `1.5px solid ${isAdmin ? accentBlue : (isDarkMode ? "#34d399" : "#059669")}`
                    }}>
                      <UserCircle size={22} color={isAdmin ? accentBlue : (isDarkMode ? "#34d399" : "#059669")} strokeWidth={1.5} />
                    </div>
                    <div>
                      <div style={{ fontWeight: 700, color: colors.strongText, fontSize: 14 }}>{u.name || u.email}</div>
                      <div style={{ color: colors.mutedText, fontSize: 12 }}>{u.email}</div>
                    </div>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    {/* Status badge */}
                    <span style={{ padding: "2px 10px", borderRadius: 20, fontSize: 11, fontWeight: 700, background: u.isActive ? (isDarkMode ? "rgba(16,185,129,0.2)" : "rgba(5,150,105,0.1)") : (isDarkMode ? "rgba(100,116,139,0.2)" : "rgba(100,116,139,0.1)"), color: u.isActive ? (isDarkMode ? "#34d399" : "#065f46") : colors.mutedText, border: `1px solid ${u.isActive ? (isDarkMode ? "#34d399" : "#6ee7b7") : colors.panelBorder}` }}>
                      {u.isActive ? "Active" : "Inactive"}
                    </span>
                    {/* Role badge */}
                    <span style={{ display: "flex", alignItems: "center", gap: 4, padding: "2px 10px", borderRadius: 20, fontSize: 11, fontWeight: 700, background: isAdmin ? (isDarkMode ? "rgba(14,165,233,0.15)" : "rgba(2,132,199,0.1)") : (isDarkMode ? "rgba(16,185,129,0.15)" : "rgba(5,150,105,0.08)"), color: isAdmin ? accentBlue : (isDarkMode ? "#34d399" : "#065f46"), border: `1px solid ${isAdmin ? accentBlue : (isDarkMode ? "#34d399" : "#6ee7b7")}` }}>
                      <Shield size={10} strokeWidth={2.5} />
                      {u.role}
                    </span>
                  </div>
                </div>

                {/* Controls */}
                <div style={{ padding: "12px 18px", display: "flex", gap: 16, flexWrap: "wrap", alignItems: "flex-end" }}>
                  {/* Role select */}
                  <label style={{ display: "grid", gap: 4, fontSize: 11, color: colors.mutedText, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em" }}>
                    Role
                    <select value={u.role} onChange={(e) => updateUser(uid, { role: e.target.value })} style={{ ...iStyle(colors), width: "auto", minWidth: 100 }}>
                      <option value="user">User</option>
                      <option value="admin">Admin</option>
                    </select>
                  </label>

                  {/* Active toggle */}
                  <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, color: colors.bodyText, cursor: "pointer", paddingBottom: 2 }}>
                    <div
                      onClick={() => updateUser(uid, { isActive: !u.isActive })}
                      style={{
                        width: 38, height: 22, borderRadius: 11, position: "relative", cursor: "pointer",
                        background: u.isActive ? (isDarkMode ? "#0ea5e9" : "#0284c7") : (isDarkMode ? "#334155" : "#cbd5e1"),
                        transition: "background 0.2s", flexShrink: 0
                      }}
                    >
                      <div style={{ position: "absolute", top: 3, left: u.isActive ? 19 : 3, width: 16, height: 16, borderRadius: "50%", background: "#fff", transition: "left 0.2s" }} />
                    </div>
                    Active
                  </label>

                  {/* Password reset */}
                  <div style={{ display: "flex", alignItems: "flex-end", gap: 8, flex: 1, minWidth: 240 }}>
                    <label style={{ display: "grid", gap: 4, fontSize: 11, color: colors.mutedText, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", flex: 1 }}>
                      <span style={{ display: "flex", alignItems: "center", gap: 4 }}>
                        <KeyRound size={10} strokeWidth={2.5} /> Reset password
                      </span>
                      <div style={{ position: "relative" }}>
                        <input
                          type={showResetPw[uid] ? "text" : "password"}
                          placeholder="New password"
                          value={resetPasswords[uid] || ""}
                          onChange={(e) => setResetPasswords((p) => ({ ...p, [uid]: e.target.value }))}
                          style={{ ...iStyle(colors), paddingRight: 32 }}
                        />
                        <button type="button" style={{ ...toggleStyle(uid), right: 8 }} onClick={() => setShowResetPw((p) => ({ ...p, [uid]: !p[uid] }))} tabIndex={-1}>
                          {showResetPw[uid] ? <EyeOff size={13} /> : <Eye size={13} />}
                        </button>
                      </div>
                    </label>
                    <button
                      type="button"
                      onClick={() => handleResetPassword(uid)}
                      disabled={!resetPasswords[uid]}
                      style={{ padding: "9px 14px", borderRadius: 10, border: `1px solid ${colors.panelBorder}`, background: resetPasswords[uid] ? (isDarkMode ? "#0ea5e9" : "#0284c7") : colors.buttonDisabledBackground, color: resetPasswords[uid] ? "#fff" : colors.mutedText, fontWeight: 600, fontSize: 12, cursor: resetPasswords[uid] ? "pointer" : "not-allowed", whiteSpace: "nowrap", flexShrink: 0 }}
                    >
                      Reset
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default UsersPage;
