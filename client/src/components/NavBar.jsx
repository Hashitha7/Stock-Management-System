import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  Truck,
  CreditCard,
  BarChart2,
  UserCircle,
  Users,
  ChevronRight
} from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";

const mainLinks = [
  { to: "/", label: "Dashboard", Icon: LayoutDashboard },
  { to: "/inventory", label: "Inventory", Icon: Package },
  { to: "/purchases", label: "Purchases", Icon: ShoppingCart },
  { to: "/suppliers", label: "Suppliers", Icon: Truck },
  { to: "/sales", label: "Sales", Icon: CreditCard },
  { to: "/reports", label: "Reports", Icon: BarChart2 }
];

const accountLinks = [
  { to: "/account", label: "Account", Icon: UserCircle },
  { to: "/users", label: "Users", Icon: Users, adminOnly: true }
];

const NavBar = () => {
  const { user } = useAuth();
  const { isDarkMode } = useTheme();

  const border = isDarkMode ? "1px solid rgba(51,65,85,0.8)" : "1px solid rgba(148,163,184,0.7)";
  const sectionLabel = {
    fontSize: 10,
    fontWeight: 700,
    letterSpacing: "0.1em",
    textTransform: "uppercase",
    color: isDarkMode ? "#94a3b8" : "#475569",
    padding: "0 10px",
    marginBottom: 4,
    marginTop: 4
  };

  const renderLink = ({ to, label, Icon }) => (
    <li key={to}>
      <NavLink
        to={to}
        end={to === "/"}
        style={({ isActive }) => ({
          display: "flex",
          alignItems: "center",
          gap: 10,
          borderRadius: 10,
          padding: "9px 10px",
          textDecoration: "none",
          fontSize: 14,
          fontWeight: isActive ? 700 : 500,
          color: isActive
            ? isDarkMode ? "#f0f9ff" : "#0c4a6e"
            : isDarkMode ? "#94a3b8" : "#475569",
          background: isActive
            ? isDarkMode ? "rgba(14,165,233,0.15)" : "rgba(2,132,199,0.1)"
            : "transparent",
          borderLeft: isActive
            ? `3px solid ${isDarkMode ? "#38bdf8" : "#0284c7"}`
            : "3px solid transparent",
          transition: "all 0.15s ease"
        })}
      >
        {({ isActive }) => (
          <>
            <Icon
              size={16}
              strokeWidth={isActive ? 2.5 : 1.75}
              color={isActive ? (isDarkMode ? "#38bdf8" : "#fcfcfc") : (isDarkMode ? "#94a3b8" : "#475569")}
            />
            <span style={{ flex: 1 }}>{label}</span>
            {isActive && <ChevronRight size={12} strokeWidth={2.5} style={{ opacity: 0.5 }} />}
          </>
        )}
      </NavLink>
    </li>
  );

  const visibleAccountLinks = accountLinks.filter(
    (l) => !l.adminOnly || user?.role === "admin"
  );

  return (
    <nav style={{
      width: 220,
      flexShrink: 0,
      display: "flex",
      flexDirection: "column",
      padding: "16px 12px",
      gap: 0,
      background: isDarkMode ? "rgba(14, 116, 144, 0.35)" : "rgba(1, 97, 126, 0.75)",
      backdropFilter: "blur(8px)",
      borderRight: border,
      boxShadow: isDarkMode
        ? "0 16px 40px rgba(2,6,23,0.45)"
        : "0 16px 40px rgba(148,163,184,0.35)"
    }}>
      {/* Logo */}
      <div style={{ padding: "4px 6px 16px", borderBottom: border }}>
        <img
          src="/logo.png"
          alt="Rohitha Suppliers & Hardware"
          style={{ width: "100%", maxWidth: 180, borderRadius: 10 }}
          fetchPriority="high"
        />
      </div>

      {/* Main nav */}
      <div style={{ flex: 1, paddingTop: 14, display: "flex", flexDirection: "column", gap: 2 }}>
        <div style={sectionLabel}>Main</div>
        <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "flex", flexDirection: "column", gap: 2 }}>
          {mainLinks.map(renderLink)}
        </ul>

        {/* Account section */}
        <div style={{ ...sectionLabel, marginTop: 16 }}>Account</div>
        <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "flex", flexDirection: "column", gap: 2 }}>
          {visibleAccountLinks.map(renderLink)}
        </ul>
      </div>

      {/* User badge */}
      {user && (
        <div style={{
          marginTop: 12,
          paddingTop: 12,
          borderTop: border,
          display: "flex",
          alignItems: "center",
          gap: 10,
          padding: "10px 8px"
        }}>
          <div style={{
            width: 32,
            height: 32,
            borderRadius: "50%",
            background: isDarkMode ? "rgba(14,165,233,0.2)" : "rgba(2,132,199,0.15)",
            border: `1px solid ${isDarkMode ? "#38bdf8" : "#fcfcfc"}`,
            display: "grid",
            placeItems: "center",
            flexShrink: 0
          }}>
            <UserCircle size={18} color={isDarkMode ? "#38bdf8" : "#fcfcfc"} strokeWidth={1.75} />
          </div>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: isDarkMode ? "#f1f5f9" : "#0f172a", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
              {user.username || user.email || "User"}
            </div>
            <div style={{ fontSize: 11, color: isDarkMode ? "#94a3b8" : "#fcfcfc", textTransform: "capitalize" }}>
              {user.role || "staff"}
            </div>
          </div>
        </div>
      )}
    </nav>
  );
};

export default NavBar;
