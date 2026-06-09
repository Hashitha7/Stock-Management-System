import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Calendar,
  CreditCard,
  Download,
  Package,
  Printer,
  RefreshCw,
  ShoppingCart,
  TrendingUp,
  Wallet
} from "lucide-react";
import api from "../services/api.js";
import { useTheme } from "../context/ThemeContext.jsx";
import { getThemeColors } from "../theme/colors.js";

const currencyFormatter = new Intl.NumberFormat("en-LK", {
  style: "currency",
  currency: "LKR",
  maximumFractionDigits: 0
});

const numberFormatter = new Intl.NumberFormat("en-LK");

const periodOptions = [
  { value: 7, label: "Last 7 days" },
  { value: 30, label: "Last 30 days" },
  { value: 90, label: "Last 90 days" }
];

const formatCurrency = (value) => currencyFormatter.format(Number(value || 0));
const formatNumber = (value) => numberFormatter.format(Number(value || 0));
const formatDateTime = (value) =>
  value
    ? new Date(value).toLocaleString("en-LK", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
      })
    : "—";
const formatShortDate = (value) =>
  value
    ? new Date(value).toLocaleDateString("en-LK", {
        day: "2-digit",
        month: "short",
        year: "numeric"
      })
    : "—";
const pad2 = (value) => String(value).padStart(2, "0");
const toDateInputValue = (value) => {
  const date = new Date(value);
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
};

const iStyle = (colors) => ({
  padding: "8px 10px",
  borderRadius: 8,
  border: `1px solid ${colors.inputBorder}`,
  background: colors.inputBackground,
  color: colors.inputText,
  boxSizing: "border-box"
});

const sectionStyle = (colors) => ({
  background: colors.panelBackground,
  border: `1px solid ${colors.panelBorder}`,
  borderRadius: 14,
  padding: 20,
  boxShadow: colors.panelShadow,
  display: "flex",
  flexDirection: "column",
  gap: 14,
  minWidth: 0
});

const headerCellStyle = (colors) => ({
  padding: "11px 14px",
  color: colors.mutedText,
  fontSize: 11,
  fontWeight: 700,
  textTransform: "uppercase",
  letterSpacing: "0.06em",
  whiteSpace: "nowrap",
  background: colors.tableHeaderBackground,
  textAlign: "left"
});

const bodyCellStyle = (colors) => ({
  padding: "12px 14px",
  color: colors.bodyText,
  fontSize: 13,
  borderTop: `1px solid ${colors.tableRowBorder}`,
  verticalAlign: "top"
});

const actionButtonStyle = (colors, variant = "default") => ({
  display: "inline-flex",
  alignItems: "center",
  gap: 8,
  padding: "9px 14px",
  borderRadius: 8,
  border: `1px solid ${variant === "primary" ? (colors.inputBorder) : colors.inputBorder}`,
  background: variant === "primary" ? (colors.linkBackground) : colors.buttonBackground,
  color: colors.buttonText,
  cursor: "pointer",
  fontWeight: 600,
  fontSize: 13,
  whiteSpace: "nowrap"
});

const escapeCsv = (value) => {
  const stringValue = value == null ? "" : String(value);
  if (/[",\n]/.test(stringValue)) {
    return `"${stringValue.replace(/"/g, '""')}"`;
  }
  return stringValue;
};

const downloadCsv = (fileName, rows) => {
  const csv = rows.map((row) => row.map(escapeCsv).join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
};

const openPrintWindow = ({ title, subtitle, summaryCards, tables }) => {
  const popup = window.open("", "_blank", "width=1100,height=760");
  if (!popup) {
    return false;
  }

  const summaryHtml = (summaryCards || [])
    .map(
      (card) => `
        <div class="card">
          <div class="label">${card.label}</div>
          <div class="value">${card.value}</div>
          <div class="helper">${card.helper || ""}</div>
        </div>
      `
    )
    .join("");

  const tablesHtml = (tables || [])
    .map(
      (table) => `
        <section class="section">
          <h2>${table.title}</h2>
          ${table.description ? `<p class="desc">${table.description}</p>` : ""}
          <table>
            <thead>
              <tr>${table.columns.map((column) => `<th>${column}</th>`).join("")}</tr>
            </thead>
            <tbody>
              ${
                table.rows.length
                  ? table.rows
                      .map((row) => `<tr>${row.map((cell) => `<td>${cell}</td>`).join("")}</tr>`)
                      .join("")
                  : `<tr><td colspan="${table.columns.length}">No data available</td></tr>`
              }
            </tbody>
          </table>
        </section>
      `
    )
    .join("");

  popup.document.open();
  popup.document.write(`
    <!doctype html>
    <html>
      <head>
        <meta charset="utf-8" />
        <title>${title}</title>
        <style>
          body { font-family: Arial, sans-serif; color: #0f172a; margin: 28px; }
          h1 { margin: 0 0 6px 0; font-size: 28px; }
          .subtitle { margin: 0 0 20px 0; color: #475569; font-size: 14px; }
          .summary { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 12px; margin: 18px 0 26px; }
          .card { border: 1px solid #cbd5e1; border-radius: 12px; padding: 14px 16px; }
          .label { font-size: 11px; text-transform: uppercase; letter-spacing: 0.08em; color: #64748b; font-weight: 700; }
          .value { font-size: 24px; font-weight: 700; margin-top: 6px; }
          .helper { font-size: 12px; color: #475569; margin-top: 4px; }
          .section { margin-top: 18px; }
          .section h2 { margin: 0 0 4px; font-size: 18px; }
          .desc { margin: 0 0 12px; color: #475569; font-size: 13px; }
          table { width: 100%; border-collapse: collapse; margin-top: 8px; }
          th, td { border: 1px solid #cbd5e1; padding: 8px 10px; text-align: left; font-size: 13px; }
          th { background: #f1f5f9; text-transform: uppercase; letter-spacing: 0.04em; font-size: 11px; }
          @media print { body { margin: 0.5in; } }
        </style>
      </head>
      <body>
        <h1>${title}</h1>
        <p class="subtitle">${subtitle}</p>
        <section class="summary">${summaryHtml}</section>
        ${tablesHtml}
      </body>
    </html>
  `);
  popup.document.close();
  popup.focus();
  setTimeout(() => popup.print(), 250);
  return true;
};

const StatCard = ({ colors, title, value, helper, accent, Icon }) => (
  <div
    style={{
      background: colors.panelBackground,
      border: `1px solid ${colors.panelBorder}`,
      borderLeft: `4px solid ${accent}`,
      borderRadius: 12,
      padding: "16px 18px",
      display: "flex",
      flexDirection: "column",
      gap: 4,
      minWidth: 0
    }}
  >
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
      <div style={{ color: colors.mutedText, fontSize: 11, textTransform: "uppercase", letterSpacing: "0.06em", fontWeight: 700 }}>
        {title}
      </div>
      <Icon size={16} color={accent} strokeWidth={2.1} />
    </div>
    <div style={{ fontSize: 28, lineHeight: 1.1, fontWeight: 700, color: colors.strongText }}>{value}</div>
    <div style={{ color: colors.softText, fontSize: 12 }}>{helper}</div>
  </div>
);

const SectionHeader = ({ colors, title, description, actions }) => (
  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap" }}>
    <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
      <h2 style={{ margin: 0, color: colors.strongText, fontSize: 17, fontWeight: 700 }}>{title}</h2>
      {description && <p style={{ margin: 0, color: colors.mutedText, fontSize: 13 }}>{description}</p>}
    </div>
    {actions ? <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>{actions}</div> : null}
  </div>
);

const HighlightCard = ({ colors, eyebrow, title, helper }) => (
  <div
    style={{
      background: colors.inputBackground,
      border: `1px solid ${colors.panelBorder}`,
      borderRadius: 12,
      padding: "14px 16px",
      display: "flex",
      flexDirection: "column",
      gap: 6,
      minWidth: 0
    }}
  >
    <div style={{ color: colors.mutedText, fontSize: 11, textTransform: "uppercase", letterSpacing: "0.06em", fontWeight: 700 }}>
      {eyebrow}
    </div>
    <div style={{ color: colors.strongText, fontSize: 17, fontWeight: 700 }}>{title}</div>
    <div style={{ color: colors.softText, fontSize: 12 }}>{helper}</div>
  </div>
);

const ReportsPage = () => {
  const { isDarkMode } = useTheme();
  const colors = getThemeColors(isDarkMode);
  const initialEndDate = toDateInputValue(new Date());
  const initialStartDate = toDateInputValue(new Date(Date.now() - 29 * 24 * 60 * 60 * 1000));

  const [rangeMode, setRangeMode] = useState("preset");
  const [days, setDays] = useState(30);
  const [customStartDate, setCustomStartDate] = useState(initialStartDate);
  const [customEndDate, setCustomEndDate] = useState(initialEndDate);
  const [loading, setLoading] = useState(true);
  const [refreshIndex, setRefreshIndex] = useState(0);
  const [error, setError] = useState("");
  const [operational, setOperational] = useState(null);
  const [stock, setStock] = useState(null);

  useEffect(() => {
    let active = true;

    const load = async () => {
      try {
        setLoading(true);
        const reportParams =
          rangeMode === "custom"
            ? { startDate: customStartDate, endDate: customEndDate }
            : { days };

        const [operationalRes, stockRes] = await Promise.all([
          api.get("/reports/operational", { params: reportParams }),
          api.get("/reports/stock")
        ]);

        if (!active) return;
        setOperational(operationalRes.data || null);
        setStock(stockRes.data || null);
        setError("");
      } catch (err) {
        if (!active) return;
        setError(err?.response?.data?.message || "Failed to load reports");
      } finally {
        if (active) setLoading(false);
      }
    };

    if (rangeMode === "custom" && (!customStartDate || !customEndDate)) {
      return undefined;
    }

    load();
    return () => {
      active = false;
    };
  }, [customEndDate, customStartDate, days, rangeMode, refreshIndex]);

  const rangeLabel = operational?.range?.label || (rangeMode === "custom" ? `${customStartDate} - ${customEndDate}` : `Last ${days} days`);

  const overviewCards = useMemo(() => {
    const totals = operational?.totals || {};
    const summary = stock?.summary || {};

    return [
      {
        title: "Sales revenue",
        value: formatCurrency(totals.salesValue),
        helper: `${formatNumber(totals.salesCount)} sale${Number(totals.salesCount || 0) === 1 ? "" : "s"}`,
        accent: isDarkMode ? "#38bdf8" : "#0284c7",
        Icon: CreditCard
      },
      {
        title: "Purchase spend",
        value: formatCurrency(totals.purchaseValue),
        helper: `${formatNumber(totals.purchaseCount)} purchase${Number(totals.purchaseCount || 0) === 1 ? "" : "s"}`,
        accent: isDarkMode ? "#86efac" : "#166534",
        Icon: ShoppingCart
      },
      {
        title: "Gross profit",
        value: formatCurrency(totals.grossProfitValue),
        helper: `${Number(totals.grossMarginPct || 0).toFixed(1)}% gross margin`,
        accent: Number(totals.grossProfitValue || 0) >= 0 ? (isDarkMode ? "#f59e0b" : "#b45309") : (isDarkMode ? "#fca5a5" : "#b91c1c"),
        Icon: Wallet
      },
      {
        title: "Gross margin",
        value: `${Number(totals.grossMarginPct || 0).toFixed(1)}%`,
        helper: `Net movement ${formatCurrency(totals.balanceValue)}`,
        accent: Number(totals.grossMarginPct || 0) >= 0 ? (isDarkMode ? "#a78bfa" : "#7c3aed") : (isDarkMode ? "#fca5a5" : "#b91c1c"),
        Icon: TrendingUp
      },
      {
        title: "Stock on hand",
        value: formatNumber(summary.totalUnits),
        helper: `${formatNumber(summary.totalSkus)} inventory SKU${Number(summary.totalSkus || 0) === 1 ? "" : "s"}`,
        accent: isDarkMode ? "#60a5fa" : "#2563eb",
        Icon: Package
      },
      {
        title: "Low-stock items",
        value: formatNumber(summary.lowStockCount),
        helper: `${formatNumber(summary.outOfStockCount)} out of stock · Stock value ${formatCurrency(summary.stockValueRetail)}`,
        accent: isDarkMode ? "#fca5a5" : "#b91c1c",
        Icon: AlertTriangle
      }
    ];
  }, [isDarkMode, operational, stock]);

  const peakTrendValue = useMemo(() => {
    const trends = operational?.trends || [];
    const peak = trends.reduce(
      (max, entry) => Math.max(max, Number(entry.salesValue || 0), Number(entry.purchaseValue || 0)),
      0
    );
    return peak || 1;
  }, [operational]);

  const topSeller = operational?.topSellingItems?.[0] || null;
  const topSupplier = operational?.supplierBreakdown?.[0] || null;
  const bestSalesDay = useMemo(() => {
    const trends = operational?.trends || [];
    if (!trends.length) return null;

    return trends.reduce((best, entry) => {
      if (!best) return entry;
      return Number(entry.salesValue || 0) > Number(best.salesValue || 0) ? entry : best;
    }, null);
  }, [operational]);

  const topCategories = useMemo(
    () => (stock?.categoryBreakdown || []).slice(0, 4),
    [stock]
  );

  const exportSalesCsv = () => {
    downloadCsv("sales-report.csv", [
      ["Range", rangeLabel],
      ["Generated At", formatDateTime(operational?.generatedAt)],
      [],
      ["Top Selling Items"],
      ["Item", "SKU", "Quantity Sold", "Revenue", "Gross Profit"],
      ...(operational?.topSellingItems || []).map((item) => [
        item.name,
        item.sku,
        item.quantitySold,
        item.revenue,
        item.grossProfit
      ]),
      [],
      ["Recent Sales"],
      ["Issued To", "Items", "Quantity", "Total", "Created At"],
      ...(operational?.recentSales || []).map((sale) => [
        sale.issuedTo,
        sale.itemCount,
        sale.quantityDisplay ?? sale.quantity,
        sale.totalPrice,
        formatDateTime(sale.createdAt)
      ])
    ]);
  };

  const exportSupplierCsv = () => {
    downloadCsv("supplier-report.csv", [
      ["Range", rangeLabel],
      ["Generated At", formatDateTime(operational?.generatedAt)],
      [],
      ["Supplier", "Purchases", "Units Purchased", "Total Cost", "Last Purchase"],
      ...(operational?.supplierBreakdown || []).map((supplier) => [
        supplier.supplierName,
        supplier.purchaseCount,
        supplier.quantityPurchasedDisplay ?? supplier.quantityPurchased,
        supplier.totalCost,
        formatDateTime(supplier.lastPurchaseAt)
      ])
    ]);
  };

  const exportProfitCsv = () => {
    downloadCsv("profit-report.csv", [
      ["Range", rangeLabel],
      ["Gross Revenue", operational?.totals?.grossRevenueValue || 0],
      ["Gross Cost", operational?.totals?.grossCostValue || 0],
      ["Gross Profit", operational?.totals?.grossProfitValue || 0],
      ["Gross Margin %", Number(operational?.totals?.grossMarginPct || 0).toFixed(2)],
      [],
      ["Item", "SKU", "Category", "Quantity Sold", "Revenue", "Cost", "Gross Profit", "Margin %"],
      ...(operational?.profitByItem || []).map((item) => [
        item.name,
        item.sku,
        item.category,
        item.quantitySold,
        item.revenue,
        item.cost,
        item.grossProfit,
        Number(item.marginPct || 0).toFixed(2)
      ])
    ]);
  };

  const printSalesReport = () => {
    openPrintWindow({
      title: "Sales Report",
      subtitle: `${rangeLabel} · Generated ${formatDateTime(operational?.generatedAt)}`,
      summaryCards: [
        { label: "Sales value", value: formatCurrency(operational?.totals?.salesValue), helper: `${formatNumber(operational?.totals?.salesCount)} sales` },
        { label: "Gross profit", value: formatCurrency(operational?.totals?.grossProfitValue), helper: `${Number(operational?.totals?.grossMarginPct || 0).toFixed(1)}% margin` },
        { label: "Top line delta", value: formatCurrency(operational?.totals?.balanceValue), helper: "Sales minus purchases" }
      ],
      tables: [
        {
          title: "Daily trend",
          description: "Daily sales and purchase values in the selected range.",
          columns: ["Date", "Sales Count", "Sales Value", "Purchase Count", "Purchase Value"],
          rows: (operational?.trends || []).map((entry) => [
            entry.label,
            formatNumber(entry.salesCount),
            formatCurrency(entry.salesValue),
            formatNumber(entry.purchaseCount),
            formatCurrency(entry.purchaseValue)
          ])
        },
        {
          title: "Top selling items",
          columns: ["Item", "SKU", "Qty Sold", "Revenue", "Gross Profit"],
          rows: (operational?.topSellingItems || []).map((item) => [
            item.name,
            item.sku,
            formatNumber(item.quantitySold),
            formatCurrency(item.revenue),
            formatCurrency(item.grossProfit)
          ])
        },
        {
          title: "Recent sales",
          columns: ["Issued To", "Items", "Quantity", "Total", "Created"],
          rows: (operational?.recentSales || []).map((sale) => [
            sale.issuedTo,
            formatNumber(sale.itemCount),
            sale.quantityDisplay ?? formatNumber(sale.quantity),
            formatCurrency(sale.totalPrice),
            formatDateTime(sale.createdAt)
          ])
        }
      ]
    });
  };

  const printSupplierReport = () => {
    openPrintWindow({
      title: "Supplier Report",
      subtitle: `${rangeLabel} · Generated ${formatDateTime(operational?.generatedAt)}`,
      summaryCards: [
        { label: "Purchases", value: formatCurrency(operational?.totals?.purchaseValue), helper: `${formatNumber(operational?.totals?.purchaseCount)} purchase records` },
        { label: "Active suppliers", value: formatNumber((operational?.supplierBreakdown || []).length), helper: "Suppliers in selected range" }
      ],
      tables: [
        {
          title: "Supplier purchase breakdown",
          columns: ["Supplier", "Purchases", "Units Purchased", "Total Cost", "Last Purchase"],
          rows: (operational?.supplierBreakdown || []).map((supplier) => [
            supplier.supplierName,
            formatNumber(supplier.purchaseCount),
            supplier.quantityPurchasedDisplay ?? formatNumber(supplier.quantityPurchased),
            formatCurrency(supplier.totalCost),
            formatDateTime(supplier.lastPurchaseAt)
          ])
        }
      ]
    });
  };

  const printProfitReport = () => {
    openPrintWindow({
      title: "Profit Report",
      subtitle: `${rangeLabel} · Generated ${formatDateTime(operational?.generatedAt)}`,
      summaryCards: [
        { label: "Gross revenue", value: formatCurrency(operational?.totals?.grossRevenueValue), helper: "Revenue from sales in range" },
        { label: "Gross cost", value: formatCurrency(operational?.totals?.grossCostValue), helper: "Estimated cost of sold items" },
        { label: "Gross profit", value: formatCurrency(operational?.totals?.grossProfitValue), helper: `${Number(operational?.totals?.grossMarginPct || 0).toFixed(1)}% margin` }
      ],
      tables: [
        {
          title: "Profit by item",
          columns: ["Item", "SKU", "Category", "Qty Sold", "Revenue", "Cost", "Gross Profit", "Margin %"],
          rows: (operational?.profitByItem || []).map((item) => [
            item.name,
            item.sku,
            item.category,
            formatNumber(item.quantitySold),
            formatCurrency(item.revenue),
            formatCurrency(item.cost),
            formatCurrency(item.grossProfit),
            `${Number(item.marginPct || 0).toFixed(1)}%`
          ])
        }
      ]
    });
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 22, paddingBottom: 32 }}>
      <header style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: 12 }}>
        <div>
          <h1 style={{ margin: 0, color: colors.strongText, fontSize: 26, fontWeight: 700 }}>Reports</h1>
          <p style={{ margin: "4px 0 0", color: colors.mutedText, fontSize: 13 }}>
            Monitor sales, purchases, supplier activity, profit, and stock risk from one place.
          </p>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          <button type="button" onClick={() => setRefreshIndex((value) => value + 1)} style={actionButtonStyle(colors)}>
            <RefreshCw size={15} strokeWidth={2.1} /> Refresh
          </button>
        </div>
      </header>

      <section style={{ ...sectionStyle(colors), gap: 16 }}>
        <SectionHeader
          colors={colors}
          title="Report filters"
          description="Use preset periods or define an exact start and end date for operational, supplier, and profit reports."
        />
        <div style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center" }}>
          <button
            type="button"
            onClick={() => setRangeMode("preset")}
            style={{
              ...actionButtonStyle(colors, rangeMode === "preset" ? "primary" : "default"),
              background: rangeMode === "preset" ? colors.linkBackground : colors.buttonBackground
            }}
          >
            <Calendar size={15} strokeWidth={2} /> Preset range
          </button>
          <button
            type="button"
            onClick={() => setRangeMode("custom")}
            style={{
              ...actionButtonStyle(colors, rangeMode === "custom" ? "primary" : "default"),
              background: rangeMode === "custom" ? colors.linkBackground : colors.buttonBackground
            }}
          >
            <Calendar size={15} strokeWidth={2} /> Custom range
          </button>
        </div>
        {rangeMode === "preset" ? (
          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            <select value={days} onChange={(event) => setDays(Number(event.target.value))} style={{ ...iStyle(colors), minWidth: 180 }}>
              {periodOptions.map((option) => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>
            <div style={{ color: colors.mutedText, fontSize: 13 }}>Current range: {rangeLabel}</div>
          </div>
        ) : (
          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            <input type="date" value={customStartDate} onChange={(event) => setCustomStartDate(event.target.value)} style={iStyle(colors)} />
            <input type="date" value={customEndDate} onChange={(event) => setCustomEndDate(event.target.value)} style={iStyle(colors)} />
            <div style={{ color: colors.mutedText, fontSize: 13 }}>Current range: {rangeLabel}</div>
          </div>
        )}
      </section>

      {error && (
        <div style={{ padding: "12px 16px", background: colors.dangerBackground, border: `1px solid ${colors.dangerBorder}`, borderRadius: 8, color: colors.dangerText, fontSize: 14 }}>
          {error}
        </div>
      )}

      {loading ? (
        <div style={{ padding: "56px 0", textAlign: "center", color: colors.mutedText, fontSize: 15 }}>
          Loading reports…
        </div>
      ) : (
        <>
          <section style={{ ...sectionStyle(colors), gap: 18 }}>
            <SectionHeader
              colors={colors}
              title="At a glance"
              description={`Showing ${rangeLabel}. Generated ${formatDateTime(operational?.generatedAt || stock?.generatedAt)}.`}
            />
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 14 }}>
              {overviewCards.map((card) => (
                <StatCard key={card.title} colors={colors} {...card} />
              ))}
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12 }}>
              <HighlightCard
                colors={colors}
                eyebrow="Best seller"
                title={topSeller ? topSeller.name : "No sales yet"}
                helper={topSeller ? `${formatNumber(topSeller.quantitySold)} sold · ${formatCurrency(topSeller.revenue)}` : "Add sales in the selected range to see your top item."}
              />
              <HighlightCard
                colors={colors}
                eyebrow="Top supplier"
                title={topSupplier ? topSupplier.supplierName : "No supplier activity"}
                helper={topSupplier ? `${formatCurrency(topSupplier.totalCost)} spent · Last order ${formatShortDate(topSupplier.lastPurchaseAt)}` : "Supplier activity will appear here for the selected period."}
              />
              <HighlightCard
                colors={colors}
                eyebrow="Best sales day"
                title={bestSalesDay ? `${bestSalesDay.label} · ${formatCurrency(bestSalesDay.salesValue)}` : "No sales trend yet"}
                helper={bestSalesDay ? `${formatNumber(bestSalesDay.salesCount)} sale${Number(bestSalesDay.salesCount || 0) === 1 ? "" : "s"} on the strongest day` : "Daily sales peaks will appear once data is available."}
              />
            </div>
          </section>

          <section style={sectionStyle(colors)}>
            <SectionHeader
              colors={colors}
              title="Sales performance"
              description={`Daily movement and best-selling items for ${rangeLabel}.`}
              actions={[
                <button key="sales-csv" type="button" onClick={exportSalesCsv} style={actionButtonStyle(colors)}>
                  <Download size={15} strokeWidth={2} /> CSV
                </button>,
                <button key="sales-print" type="button" onClick={printSalesReport} style={actionButtonStyle(colors)}>
                  <Printer size={15} strokeWidth={2} /> Print / PDF
                </button>
              ]}
            />
            {(operational?.trends || []).length === 0 ? (
              <div style={{ color: colors.mutedText, fontSize: 13 }}>No trend data available.</div>
            ) : (
              <>
                <div style={{ display: "flex", gap: 16, flexWrap: "wrap", color: colors.mutedText, fontSize: 12 }}>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><span style={{ width: 10, height: 10, borderRadius: 999, background: isDarkMode ? "#38bdf8" : "#0284c7" }} /> Sales</span>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><span style={{ width: 10, height: 10, borderRadius: 999, background: isDarkMode ? "#86efac" : "#16a34a" }} /> Purchases</span>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(40px, 1fr))", gap: 10, alignItems: "end", minHeight: 220 }}>
                  {(operational?.trends || []).map((entry) => {
                    const salesHeight = `${Math.max((Number(entry.salesValue || 0) / peakTrendValue) * 150, entry.salesValue ? 10 : 4)}px`;
                    const purchaseHeight = `${Math.max((Number(entry.purchaseValue || 0) / peakTrendValue) * 150, entry.purchaseValue ? 10 : 4)}px`;

                    return (
                      <div key={entry.date} style={{ display: "flex", flexDirection: "column", justifyContent: "end", gap: 8, minWidth: 0 }}>
                        <div style={{ display: "flex", alignItems: "end", justifyContent: "center", gap: 4, minHeight: 160 }}>
                          <div title={`Sales ${formatCurrency(entry.salesValue)}`} style={{ width: 12, height: salesHeight, borderRadius: 999, background: isDarkMode ? "#38bdf8" : "#0284c7" }} />
                          <div title={`Purchases ${formatCurrency(entry.purchaseValue)}`} style={{ width: 12, height: purchaseHeight, borderRadius: 999, background: isDarkMode ? "#86efac" : "#16a34a" }} />
                        </div>
                        <div style={{ textAlign: "center", fontSize: 11, color: colors.mutedText }}>{entry.label}</div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: 16 }}>
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 420 }}>
                  <thead>
                    <tr>
                      <th style={headerCellStyle(colors)}>Item</th>
                      <th style={headerCellStyle(colors)}>SKU</th>
                      <th style={headerCellStyle(colors)}>Qty sold</th>
                      <th style={headerCellStyle(colors)}>Revenue</th>
                      <th style={headerCellStyle(colors)}>Gross profit</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(operational?.topSellingItems || []).length === 0 ? (
                      <tr>
                        <td colSpan={5} style={bodyCellStyle(colors)}>No sales recorded in this period.</td>
                      </tr>
                    ) : (
                      (operational?.topSellingItems || []).map((item) => (
                        <tr key={item.inventoryItemId}>
                          <td style={bodyCellStyle(colors)}>{item.name}</td>
                          <td style={bodyCellStyle(colors)}>{item.sku || "—"}</td>
                          <td style={bodyCellStyle(colors)}>{formatNumber(item.quantitySold)}</td>
                          <td style={bodyCellStyle(colors)}>{formatCurrency(item.revenue)}</td>
                          <td style={bodyCellStyle(colors)}>{formatCurrency(item.grossProfit)}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 380 }}>
                  <thead>
                    <tr>
                      <th style={headerCellStyle(colors)}>Customer</th>
                      <th style={headerCellStyle(colors)}>Items</th>
                      <th style={headerCellStyle(colors)}>Quantity</th>
                      <th style={headerCellStyle(colors)}>Total</th>
                      <th style={headerCellStyle(colors)}>Created</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(operational?.recentSales || []).length === 0 ? (
                      <tr>
                        <td colSpan={5} style={bodyCellStyle(colors)}>No recent sales in this period.</td>
                      </tr>
                    ) : (
                      (operational?.recentSales || []).map((sale) => (
                        <tr key={sale.id}>
                          <td style={bodyCellStyle(colors)}>{sale.issuedTo}</td>
                          <td style={bodyCellStyle(colors)}>{formatNumber(sale.itemCount)}</td>
                          <td style={bodyCellStyle(colors)}>{sale.quantityDisplay ?? formatNumber(sale.quantity)}</td>
                          <td style={bodyCellStyle(colors)}>{formatCurrency(sale.totalPrice)}</td>
                          <td style={bodyCellStyle(colors)}>{formatDateTime(sale.createdAt)}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </section>

          <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(360px, 1fr))", gap: 16 }}>
            <div style={sectionStyle(colors)}>
              <SectionHeader
                colors={colors}
                title="Supplier activity"
                description="Where purchase spend is concentrated in the selected range."
                actions={[
                  <button key="supplier-csv" type="button" onClick={exportSupplierCsv} style={actionButtonStyle(colors)}>
                    <Download size={15} strokeWidth={2} /> CSV
                  </button>,
                  <button key="supplier-print" type="button" onClick={printSupplierReport} style={actionButtonStyle(colors)}>
                    <Printer size={15} strokeWidth={2} /> Print / PDF
                  </button>
                ]}
              />
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 520 }}>
                  <thead>
                    <tr>
                      <th style={headerCellStyle(colors)}>Supplier</th>
                      <th style={headerCellStyle(colors)}>Purchases</th>
                      <th style={headerCellStyle(colors)}>Units purchased</th>
                      <th style={headerCellStyle(colors)}>Total cost</th>
                      <th style={headerCellStyle(colors)}>Last purchase</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(operational?.supplierBreakdown || []).length === 0 ? (
                      <tr>
                        <td colSpan={5} style={bodyCellStyle(colors)}>No supplier purchases in this period.</td>
                      </tr>
                    ) : (
                      (operational?.supplierBreakdown || []).map((supplier) => (
                        <tr key={supplier.supplierId}>
                          <td style={bodyCellStyle(colors)}>{supplier.supplierName}</td>
                          <td style={bodyCellStyle(colors)}>{formatNumber(supplier.purchaseCount)}</td>
                          <td style={bodyCellStyle(colors)}>{supplier.quantityPurchasedDisplay ?? formatNumber(supplier.quantityPurchased)}</td>
                          <td style={bodyCellStyle(colors)}>{formatCurrency(supplier.totalCost)}</td>
                          <td style={bodyCellStyle(colors)}>{formatDateTime(supplier.lastPurchaseAt)}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div style={sectionStyle(colors)}>
              <SectionHeader
                colors={colors}
                title="Profit by item"
                description="Gross profit uses captured item cost on each sale line, with a fallback to current item cost for older records."
                actions={[
                  <button key="profit-csv" type="button" onClick={exportProfitCsv} style={actionButtonStyle(colors)}>
                    <Download size={15} strokeWidth={2} /> CSV
                  </button>,
                  <button key="profit-print" type="button" onClick={printProfitReport} style={actionButtonStyle(colors)}>
                    <Printer size={15} strokeWidth={2} /> Print / PDF
                  </button>
                ]}
              />
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 680 }}>
                  <thead>
                    <tr>
                      <th style={headerCellStyle(colors)}>Item</th>
                      <th style={headerCellStyle(colors)}>Category</th>
                      <th style={headerCellStyle(colors)}>Qty sold</th>
                      <th style={headerCellStyle(colors)}>Revenue</th>
                      <th style={headerCellStyle(colors)}>Cost</th>
                      <th style={headerCellStyle(colors)}>Gross profit</th>
                      <th style={headerCellStyle(colors)}>Margin</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(operational?.profitByItem || []).length === 0 ? (
                      <tr>
                        <td colSpan={7} style={bodyCellStyle(colors)}>No profit data available in this period.</td>
                      </tr>
                    ) : (
                      (operational?.profitByItem || []).map((item) => (
                        <tr key={item.inventoryItemId}>
                          <td style={bodyCellStyle(colors)}>
                            <div style={{ fontWeight: 600 }}>{item.name}</div>
                            <div style={{ color: colors.mutedText, fontSize: 12 }}>{item.sku}</div>
                          </td>
                          <td style={bodyCellStyle(colors)}>{item.category}</td>
                          <td style={bodyCellStyle(colors)}>{formatNumber(item.quantitySold)}</td>
                          <td style={bodyCellStyle(colors)}>{formatCurrency(item.revenue)}</td>
                          <td style={bodyCellStyle(colors)}>{formatCurrency(item.cost)}</td>
                          <td style={bodyCellStyle(colors)}>{formatCurrency(item.grossProfit)}</td>
                          <td style={bodyCellStyle(colors)}>{Number(item.marginPct || 0).toFixed(1)}%</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </section>

          <section style={sectionStyle(colors)}>
            <SectionHeader
              colors={colors}
              title="Stock health"
              description="Low-stock items are surfaced first so the page stays focused on replenishment risk."
            />
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 12 }}>
              <HighlightCard
                colors={colors}
                eyebrow="Retail stock value"
                title={formatCurrency(stock?.summary?.stockValueRetail)}
                helper={`Cost value ${formatCurrency(stock?.summary?.stockValueCost)}`}
              />
              <HighlightCard
                colors={colors}
                eyebrow="Top category"
                title={topCategories[0] ? topCategories[0].category : "No category data"}
                helper={topCategories[0] ? `${formatCurrency(topCategories[0].retailValue)} retail value` : "Category totals will appear when inventory categories are available."}
              />
              <HighlightCard
                colors={colors}
                eyebrow="Attention needed"
                title={`${formatNumber(stock?.summary?.lowStockCount)} low-stock item${Number(stock?.summary?.lowStockCount || 0) === 1 ? "" : "s"}`}
                helper={`${formatNumber(stock?.summary?.outOfStockCount)} out of stock right now`}
              />
            </div>

            {topCategories.length > 0 ? (
              <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
                {topCategories.map((entry) => (
                  <div
                    key={entry.category}
                    style={{
                      padding: "10px 12px",
                      borderRadius: 999,
                      border: `1px solid ${colors.panelBorder}`,
                      background: colors.inputBackground,
                      color: colors.bodyText,
                      fontSize: 12
                    }}
                  >
                    <strong>{entry.category}</strong> · {formatCurrency(entry.retailValue)} · {formatNumber(entry.lowStockCount)} low stock
                  </div>
                ))}
              </div>
            ) : null}

            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 640 }}>
                <thead>
                  <tr>
                    <th style={headerCellStyle(colors)}>Item</th>
                    <th style={headerCellStyle(colors)}>SKU</th>
                    <th style={headerCellStyle(colors)}>Category</th>
                    <th style={headerCellStyle(colors)}>On hand</th>
                    <th style={headerCellStyle(colors)}>Reorder at</th>
                    <th style={headerCellStyle(colors)}>Location</th>
                  </tr>
                </thead>
                <tbody>
                  {(stock?.lowStockItems || []).length === 0 ? (
                    <tr>
                      <td colSpan={6} style={bodyCellStyle(colors)}>All inventory is currently above reorder levels.</td>
                    </tr>
                  ) : (
                    (stock?.lowStockItems || []).slice(0, 12).map((item) => (
                      <tr key={item._id}>
                        <td style={bodyCellStyle(colors)}>{item.name}</td>
                        <td style={bodyCellStyle(colors)}>{item.sku}</td>
                        <td style={bodyCellStyle(colors)}>{item.category}</td>
                        <td style={{ ...bodyCellStyle(colors), color: Number(item.quantityOnHand || 0) === 0 ? colors.accentDanger : colors.bodyText, fontWeight: 700 }}>
                          {formatNumber(item.quantityOnHand)} {item.unit}
                        </td>
                        <td style={bodyCellStyle(colors)}>{formatNumber(item.reorderPoint)} {item.unit}</td>
                        <td style={bodyCellStyle(colors)}>{item.location}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>

          <div style={{ color: colors.mutedText, fontSize: 12 }}>
            Report range {rangeLabel}. Use the CSV actions for spreadsheet work and Print / PDF for a cleaner handoff view.
          </div>
        </>
      )}
    </div>
  );
};

export default ReportsPage;
