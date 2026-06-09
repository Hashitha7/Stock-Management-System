import { useEffect, useMemo, useState } from "react";
import { NavLink } from "react-router-dom";
import { AlertTriangle, BarChart2, CheckCircle, CreditCard, Package, ShoppingCart } from "lucide-react";
import api from "../services/api.js";
import { useTheme } from "../context/ThemeContext.jsx";
import { getThemeColors } from "../theme/colors.js";

const quickLinks = [
  { to: "/inventory", label: "Manage Inventory", Icon: Package, desc: "View and edit stock levels" },
  { to: "/purchases", label: "Record Purchase", Icon: ShoppingCart, desc: "Add a new supplier order" },
  { to: "/sales", label: "Record Sale", Icon: CreditCard, desc: "Issue items to customers" },
  { to: "/reports", label: "View Reports", Icon: BarChart2, desc: "Analyse trends and totals" }
];

const currencyFormatter = new Intl.NumberFormat("en-LK", {
  style: "currency",
  currency: "LKR",
  maximumFractionDigits: 0
});

const formatCurrency = (value) => currencyFormatter.format(value || 0);
const formatDate = (iso) =>
  iso
    ? new Date(iso).toLocaleString("en-LK", { day: "2-digit", month: "short", year: "numeric" })
    : "—";
const shortId = (id) => (id ? `…${String(id).slice(-8)}` : "—");

const DashboardPage = () => {
  const { isDarkMode } = useTheme();
  const colors = getThemeColors(isDarkMode);
  const [inventory, setInventory] = useState([]);
  const [lowStock, setLowStock] = useState([]);
  const [purchases, setPurchases] = useState([]);
  const [sales, setSales] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        setLoading(true);
        const [inventoryRes, lowStockRes, purchasesRes, salesRes] =
          await Promise.all([
            api.get("/inventory"),
            api.get("/alerts/low-stock"),
            api.get("/purchases"),
            api.get("/sales")
          ]);

        if (!active) return;
        setInventory(inventoryRes.data || []);
        setLowStock(lowStockRes.data || []);
        setPurchases(purchasesRes.data || []);
        setSales(salesRes.data || []);
        setError("");
      } catch (err) {
        if (!active) return;
        setError(err?.response?.data?.message || "Failed to load dashboard data");
      } finally {
        if (active) setLoading(false);
      }
    };

    load();
    return () => {
      active = false;
    };
  }, []);

  const {
    totalUnits,
    lowStockCount,
    purchases30dCount,
    purchases30dTotal,
    sales30dCount,
    sales30dTotal
  } = useMemo(() => {
    const totalUnitsValue = inventory.reduce(
      (sum, item) => sum + (item.quantityOnHand || 0),
      0
    );
    const lowStockValue = lowStock.length;
    const now = Date.now();
    const cutoff = now - 30 * 24 * 60 * 60 * 1000;

    const recentPurchases = purchases.filter(
      (purchase) => new Date(purchase.createdAt).getTime() >= cutoff
    );
    const recentSales = sales.filter(
      (sale) => new Date(sale.createdAt).getTime() >= cutoff
    );

    return {
      totalUnits: totalUnitsValue,
      lowStockCount: lowStockValue,
      purchases30dCount: recentPurchases.length,
      purchases30dTotal: recentPurchases.reduce(
        (sum, purchase) => sum + (purchase.totalCost || 0),
        0
      ),
      sales30dCount: recentSales.length,
      sales30dTotal: recentSales.reduce(
        (sum, sale) => sum + (sale.totalPrice || 0),
        0
      )
    };
  }, [inventory, lowStock, purchases, sales]);

  const summaryCards = [
    {
      label: "Units in stock",
      value: totalUnits.toLocaleString(),
      helper: "Total on hand",
      Icon: Package,
      accent: isDarkMode ? "#38bdf8" : "#0284c7"
    },
    {
      label: "Low-stock items",
      value: lowStockCount.toLocaleString(),
      helper: lowStockCount === 0 ? "All levels healthy" : "Need reorder",
      Icon: AlertTriangle,
      accent:
        lowStockCount > 0
          ? isDarkMode
            ? "#fca5a5"
            : "#b91c1c"
          : isDarkMode
          ? "#86efac"
          : "#166534"
    },
    {
      label: "Purchases (30d)",
      value: purchases30dCount.toLocaleString(),
      helper: formatCurrency(purchases30dTotal),
      Icon: ShoppingCart,
      accent: isDarkMode ? "#86efac" : "#166534"
    },
    {
      label: "Sales (30d)",
      value: sales30dCount.toLocaleString(),
      helper: formatCurrency(sales30dTotal),
      Icon: CreditCard,
      accent: isDarkMode ? "#c084fc" : "#7c3aed"
    }
  ];

  const recentPurchases = purchases.slice(0, 5);
  const recentSales = sales.slice(0, 5);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 24, paddingBottom: 32 }}>
      <header style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: 8 }}>
        <div>
          <h1 style={{ margin: 0, color: colors.strongText, fontSize: 26, fontWeight: 700 }}>Dashboard</h1>
          <div style={{ color: colors.mutedText, fontSize: 13, marginTop: 4 }}>
            {new Date().toLocaleDateString("en-LK", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
          </div>
        </div>
      </header>

      {error && (
        <div style={{ padding: "12px 16px", background: colors.dangerBackground, border: `1px solid ${colors.dangerBorder}`, borderRadius: 8, color: colors.dangerText, fontSize: 14 }}>
          {error}
        </div>
      )}

      {loading ? (
        <div style={{ padding: "48px 0", textAlign: "center", color: colors.mutedText, fontSize: 15 }}>
          Loading dashboard data…
        </div>
      ) : (
        <>
          {/* KPI cards */}
          <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 16 }}>
            {summaryCards.map((card) => (
              <div
                key={card.label}
                style={{
                  background: colors.panelBackground,
                  border: `1px solid ${colors.panelBorder}`,
                  borderLeft: `4px solid ${card.accent}`,
                  borderRadius: 12,
                  padding: "16px 20px",
                  display: "flex",
                  flexDirection: "column",
                  gap: 4
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div style={{ color: colors.mutedText, fontSize: 11, textTransform: "uppercase", letterSpacing: "0.07em", fontWeight: 600 }}>{card.label}</div>
                  <card.Icon size={16} color={card.accent} strokeWidth={2} />
                </div>
                <div style={{ fontSize: 30, fontWeight: 700, color: card.accent, lineHeight: 1.1, marginTop: 4 }}>{card.value}</div>
                <div style={{ color: colors.softText, fontSize: 12 }}>{card.helper}</div>
              </div>
            ))}
          </section>

          {/* Quick actions + Low-stock */}
          <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 16 }}>

            {/* Quick actions */}
            <div style={{ background: colors.panelBackground, border: `1px solid ${colors.panelBorder}`, borderRadius: 12, padding: 20, display: "flex", flexDirection: "column", gap: 14 }}>
              <h2 style={{ margin: 0, color: colors.strongText, fontSize: 16, fontWeight: 700 }}>Quick actions</h2>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                {quickLinks.map((link) => (
                  <NavLink key={link.to} to={link.to} style={{ textDecoration: "none" }}>
                    {({ isActive }) => (
                      <div style={{
                        padding: "12px 14px",
                        borderRadius: 10,
                        border: `1px solid ${isActive ? colors.inputBorder : colors.panelBorder}`,
                        background: isActive ? colors.linkBackground : colors.inputBackground,
                        cursor: "pointer",
                        display: "flex",
                        flexDirection: "column",
                        gap: 4
                      }}>
                        <link.Icon size={20} color={colors.mutedText} strokeWidth={1.5} />
                        <div style={{ color: colors.strongText, fontSize: 13, fontWeight: 600, marginTop: 2 }}>{link.label}</div>
                        <div style={{ color: colors.mutedText, fontSize: 11 }}>{link.desc}</div>
                      </div>
                    )}
                  </NavLink>
                ))}
              </div>
            </div>

            {/* Low-stock alerts */}
            <div style={{ background: colors.panelBackground, border: `1px solid ${colors.panelBorder}`, borderRadius: 12, padding: 20, display: "flex", flexDirection: "column", gap: 12 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <h2 style={{ margin: 0, color: colors.strongText, fontSize: 16, fontWeight: 700 }}>Low-stock alerts</h2>
                {lowStock.length > 0 && (
                  <span style={{ padding: "2px 10px", borderRadius: 20, background: colors.dangerBackground, color: colors.dangerText, fontSize: 12, fontWeight: 700, border: `1px solid ${colors.dangerBorder}` }}>
                    {lowStock.length} item{lowStock.length !== 1 ? "s" : ""}
                  </span>
                )}
              </div>
              {lowStock.length === 0 ? (
                <div style={{ display: "flex", alignItems: "center", gap: 8, color: colors.mutedText, fontSize: 13, padding: "12px 0" }}>
                  <CheckCircle size={16} color={isDarkMode ? "#86efac" : "#166534"} strokeWidth={2} /> All stock levels healthy
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column" }}>
                  {lowStock.slice(0, 5).map((item, i) => (
                    <div key={item._id} style={{
                      display: "flex", justifyContent: "space-between", alignItems: "center",
                      padding: "10px 0",
                      borderBottom: i < Math.min(lowStock.length, 5) - 1 ? `1px solid ${colors.tableRowBorder}` : "none"
                    }}>
                      <div>
                        <div style={{ fontWeight: 600, color: colors.bodyText, fontSize: 13 }}>{item.name}</div>
                        <div style={{ color: colors.mutedText, fontSize: 11 }}>{item.sku}</div>
                      </div>
                      <div style={{ textAlign: "right" }}>
                        <div style={{ fontWeight: 700, fontSize: 14, color: item.quantityOnHand <= Math.floor((item.reorderPoint || 1) / 2) ? colors.accentDanger : colors.softText }}>
                          {item.quantityOnHand} left
                        </div>
                        <div style={{ fontSize: 11, color: colors.mutedText }}>reorder @ {item.reorderPoint}</div>
                      </div>
                    </div>
                  ))}
                  {lowStock.length > 5 && (
                    <NavLink to="/alerts" style={{ textDecoration: "none", color: isDarkMode ? "#38bdf8" : "#0284c7", fontSize: 13, marginTop: 10 }}>
                      +{lowStock.length - 5} more →
                    </NavLink>
                  )}
                </div>
              )}
            </div>
          </section>

          {/* Recent activity */}
          <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 16 }}>

            {/* Recent purchases */}
            <div style={{ background: colors.panelBackground, border: `1px solid ${colors.panelBorder}`, borderRadius: 12, padding: 20, display: "flex", flexDirection: "column", gap: 12 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <h2 style={{ margin: 0, color: colors.strongText, fontSize: 16, fontWeight: 700 }}>Recent purchases</h2>
                <NavLink to="/purchases" style={{ textDecoration: "none", color: isDarkMode ? "#38bdf8" : "#0284c7", fontSize: 13 }}>View all →</NavLink>
              </div>
              {recentPurchases.length === 0 ? (
                <div style={{ color: colors.mutedText, fontSize: 13, padding: "12px 0" }}>No purchases recorded yet.</div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column" }}>
                  {recentPurchases.map((purchase, i) => (
                    <div key={purchase._id} style={{
                      display: "flex", justifyContent: "space-between", alignItems: "center",
                      padding: "10px 0",
                      borderBottom: i < recentPurchases.length - 1 ? `1px solid ${colors.tableRowBorder}` : "none"
                    }}>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontWeight: 600, color: colors.bodyText, fontSize: 13 }}>
                          {purchase.supplier?.name || "Unknown supplier"}
                          <span style={{ fontWeight: 400, color: colors.mutedText }}> · {purchase.items?.length || 0} item{purchase.items?.length !== 1 ? "s" : ""}</span>
                        </div>
                        <div style={{ color: colors.mutedText, fontSize: 11, fontFamily: "monospace" }}>
                          {shortId(purchase._id)} · {formatDate(purchase.createdAt)}
                        </div>
                      </div>
                      <div style={{ fontWeight: 700, color: colors.strongText, fontSize: 14, whiteSpace: "nowrap", marginLeft: 12 }}>
                        {formatCurrency(purchase.totalCost)}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Recent sales */}
            <div style={{ background: colors.panelBackground, border: `1px solid ${colors.panelBorder}`, borderRadius: 12, padding: 20, display: "flex", flexDirection: "column", gap: 12 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <h2 style={{ margin: 0, color: colors.strongText, fontSize: 16, fontWeight: 700 }}>Recent sales</h2>
                <NavLink to="/sales" style={{ textDecoration: "none", color: isDarkMode ? "#38bdf8" : "#0284c7", fontSize: 13 }}>View all →</NavLink>
              </div>
              {recentSales.length === 0 ? (
                <div style={{ color: colors.mutedText, fontSize: 13, padding: "12px 0" }}>No sales recorded yet.</div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column" }}>
                  {recentSales.map((sale, i) => (
                    <div key={sale._id} style={{
                      display: "flex", justifyContent: "space-between", alignItems: "center",
                      padding: "10px 0",
                      borderBottom: i < recentSales.length - 1 ? `1px solid ${colors.tableRowBorder}` : "none"
                    }}>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontWeight: 600, color: colors.bodyText, fontSize: 13 }}>
                          {sale.issuedTo || "General sale"}
                          <span style={{ fontWeight: 400, color: colors.mutedText }}> · {sale.items?.length || 0} item{sale.items?.length !== 1 ? "s" : ""}</span>
                        </div>
                        <div style={{ color: colors.mutedText, fontSize: 11, fontFamily: "monospace" }}>
                          {shortId(sale._id)} · {formatDate(sale.createdAt)}
                        </div>
                      </div>
                      <div style={{ fontWeight: 700, color: colors.strongText, fontSize: 14, whiteSpace: "nowrap", marginLeft: 12 }}>
                        {formatCurrency(sale.totalPrice)}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        </>
      )}
    </div>
  );
};

export default DashboardPage;
