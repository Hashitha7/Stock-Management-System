import { useEffect, useMemo, useState } from "react";
import api from "../services/api.js";
import { useTheme } from "../context/ThemeContext.jsx";
import { getThemeColors } from "../theme/colors.js";

const currencyFormatter = new Intl.NumberFormat("en-LK", {
  style: "currency",
  currency: "LKR",
  maximumFractionDigits: 0
});

const formatDate = (iso) =>
  iso
    ? new Date(iso).toLocaleString("en-LK", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
      })
    : "—";

const StatusBadge = ({ status }) => {
  const { isDarkMode } = useTheme();
  const map = isDarkMode
    ? {
        received: { bg: "rgba(20,83,45,0.3)",   color: "#86efac", border: "1px solid #166534" },
        pending:  { bg: "rgba(120,53,15,0.3)",   color: "#fcd34d", border: "1px solid #92400e" }
      }
    : {
        received: { bg: "rgba(5,150,105,0.1)",   color: "#065f46", border: "1px solid #6ee7b7" },
        pending:  { bg: "rgba(251,191,36,0.15)",  color: "#78350f", border: "1px solid #fbbf24" }
      };
  const s = map[status] || (
    isDarkMode
      ? { bg: "rgba(30,41,59,0.4)",  color: "#94a3b8", border: "1px solid #334155" }
      : { bg: "rgba(100,116,139,0.1)", color: "#475569", border: "1px solid #cbd5e1" }
  );
  return (
    <span style={{ background: s.bg, color: s.color, border: s.border, padding: "2px 10px", borderRadius: 20, fontSize: 12, fontWeight: 600, whiteSpace: "nowrap" }}>
      {status || "—"}
    </span>
  );
};

const iStyle = (c) => ({
  padding: "8px 10px", borderRadius: 8, border: `1px solid ${c.inputBorder}`,
  background: c.inputBackground, color: c.inputText, width: "100%", boxSizing: "border-box"
});

const PurchasesPage = () => {
  const { isDarkMode } = useTheme();
  const colors = getThemeColors(isDarkMode);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [hoveredRow, setHoveredRow] = useState(null);

  const [suppliers, setSuppliers] = useState([]);
  const [inventoryItems, setInventoryItems] = useState([]);
  const [purchases, setPurchases] = useState([]);
  const [selectedPurchase, setSelectedPurchase] = useState(null);
  const [historySearchQuery, setHistorySearchQuery] = useState("");
  const [historyStatusFilter, setHistoryStatusFilter] = useState("all");

  const [supplierId, setSupplierId] = useState("");
  const [status, setStatus] = useState("received");
  const [lineItems, setLineItems] = useState([]);
  const [draftItem, setDraftItem] = useState({
    inventoryItem: "",
    quantity: "1",
    unitCost: "0"
  });

  useEffect(() => {
    let active = true;

    const load = async () => {
      try {
        setLoading(true);
        const [suppliersRes, inventoryRes, purchasesRes] = await Promise.all([
          api.get("/suppliers"),
          api.get("/inventory"),
          api.get("/purchases")
        ]);

        if (!active) return;
        setSuppliers(suppliersRes.data || []);
        setInventoryItems(inventoryRes.data || []);
        setPurchases(purchasesRes.data || []);
        setError("");
      } catch (err) {
        if (!active) return;
        setError(err?.response?.data?.message || "Failed to load purchases data");
      } finally {
        if (active) setLoading(false);
      }
    };

    load();
    return () => {
      active = false;
    };
  }, []);

  const lineTotal = useMemo(
    () =>
      lineItems.reduce(
        (sum, item) => sum + Number(item.quantity || 0) * Number(item.unitCost || 0),
        0
      ),
    [lineItems]
  );

  const filteredPurchases = useMemo(() => {
    const normalizedQuery = historySearchQuery.trim().toLowerCase();

    return purchases.filter((purchase) => {
      const matchesSearch =
        !normalizedQuery ||
        [purchase._id, purchase.supplier?.name, purchase.status]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(normalizedQuery));

      const matchesStatus =
        historyStatusFilter === "all" || purchase.status === historyStatusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [purchases, historySearchQuery, historyStatusFilter]);

  const clearHistoryFilters = () => {
    setHistorySearchQuery("");
    setHistoryStatusFilter("all");
  };

  const handleItemSelect = (id) => {
    const found = inventoryItems.find((item) => item._id === id);
    setDraftItem((prev) => ({
      ...prev,
      inventoryItem: id,
      unitCost: found ? String(found.costPrice ?? "0") : "0"
    }));
  };

  const addLineItem = () => {
    if (!draftItem.inventoryItem) {
      setError("Please select an inventory item");
      return;
    }

    const quantity = Number(draftItem.quantity);
    const unitCost = Number(draftItem.unitCost);

    if (!Number.isFinite(quantity) || quantity <= 0) {
      setError("Quantity must be greater than zero");
      return;
    }

    if (!Number.isFinite(unitCost) || unitCost < 0) {
      setError("Unit cost must be zero or greater");
      return;
    }

    const selectedInventoryItem = inventoryItems.find(
      (item) => item._id === draftItem.inventoryItem
    );

    setLineItems((prev) => [
      ...prev,
      {
        inventoryItem: draftItem.inventoryItem,
        quantity,
        unitCost,
        inventoryName: selectedInventoryItem?.name || "Unknown item",
        inventorySku: selectedInventoryItem?.sku || ""
      }
    ]);
    setDraftItem({ inventoryItem: "", quantity: "1", unitCost: "0" });
    setError("");
  };

  const removeLineItem = (index) => {
    setLineItems((prev) => prev.filter((_, lineIndex) => lineIndex !== index));
  };

  const resetForm = () => {
    setSupplierId("");
    setStatus("received");
    setLineItems([]);
    setDraftItem({ inventoryItem: "", quantity: "1", unitCost: "0" });
  };

  const handleCreatePurchase = async (event) => {
    event.preventDefault();

    if (!supplierId) {
      setError("Please select a supplier");
      return;
    }

    if (!lineItems.length) {
      setError("Add at least one purchase item");
      return;
    }

    try {
      setSaving(true);
      const payload = {
        supplier: supplierId,
        status,
        items: lineItems.map((item) => ({
          inventoryItem: item.inventoryItem,
          quantity: Number(item.quantity),
          unitCost: Number(item.unitCost)
        }))
      };

      const { data } = await api.post("/purchases", payload);
      setPurchases((prev) => [data, ...prev]);
      resetForm();
      setError("");
      setSuccessMsg("Purchase created successfully.");
      setTimeout(() => setSuccessMsg(""), 3500);
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to create purchase");
    } finally {
      setSaving(false);
    }
  };

  const openPurchaseDetails = (purchase) => {
    setSelectedPurchase(purchase);
  };

  const closePurchaseDetails = () => {
    setSelectedPurchase(null);
  };

  const handlePrintInvoice = (purchase) => {
    if (!purchase) return;

    const supplierName = purchase.supplier?.name || "—";
    const createdAt = purchase.createdAt
      ? new Date(purchase.createdAt).toLocaleString()
      : "—";
    const rowsHtml = (purchase.items || [])
      .map((item) => {
        const quantity = Number(item.quantity || 0);
        const unitCost = Number(item.unitCost || 0);
        const lineTotalAmount = quantity * unitCost;
        const itemName = `${item.inventoryItem?.sku || ""} ${item.inventoryItem?.name || "Unknown item"}`.trim();

        return `
          <tr>
            <td>${itemName || "Unknown item"}</td>
            <td style="text-align:right">${quantity}</td>
            <td style="text-align:right">${currencyFormatter.format(unitCost)}</td>
            <td style="text-align:right">${currencyFormatter.format(lineTotalAmount)}</td>
          </tr>
        `;
      })
      .join("");

    const invoiceWindow = window.open("", "_blank", "width=980,height=720");
    if (!invoiceWindow) {
      setError("Unable to open print window. Please allow pop-ups for this site.");
      return;
    }

    const invoiceHtml = `
      <!doctype html>
      <html>
        <head>
          <meta charset="utf-8" />
          <title>Purchase Invoice - ${purchase._id}</title>
          <style>
            body { font-family: Arial, sans-serif; margin: 24px; color: #111827; }
            h1 { margin: 0 0 6px 0; font-size: 22px; }
            .meta { margin: 0 0 20px 0; color: #374151; }
            .grid { display: grid; grid-template-columns: repeat(2, minmax(220px, 1fr)); gap: 10px 20px; margin-bottom: 18px; }
            .label { font-size: 12px; color: #6b7280; text-transform: uppercase; letter-spacing: 0.05em; }
            .value { font-size: 14px; color: #111827; }
            table { width: 100%; border-collapse: collapse; margin-top: 8px; }
            th, td { border: 1px solid #d1d5db; padding: 8px 10px; font-size: 13px; }
            th { background: #f3f4f6; text-align: left; }
            .total { margin-top: 14px; text-align: right; font-size: 16px; font-weight: 700; }
            @media print {
              body { margin: 0.5in; }
            }
          </style>
        </head>
        <body>
          <h1>Purchase Invoice</h1>
          <p class="meta">Rohitha Suppliers & Hardware</p>

          <div class="grid">
            <div>
              <div class="label">Order ID</div>
              <div class="value">${purchase._id}</div>
            </div>
            <div>
              <div class="label">Date</div>
              <div class="value">${createdAt}</div>
            </div>
            <div>
              <div class="label">Supplier</div>
              <div class="value">${supplierName}</div>
            </div>
            <div>
              <div class="label">Status</div>
              <div class="value">${purchase.status || "—"}</div>
            </div>
          </div>

          <table>
            <thead>
              <tr>
                <th>Item</th>
                <th style="text-align:right">Quantity</th>
                <th style="text-align:right">Unit Cost</th>
                <th style="text-align:right">Line Total</th>
              </tr>
            </thead>
            <tbody>
              ${rowsHtml || `<tr><td colspan="4">No line items</td></tr>`}
            </tbody>
          </table>

          <div class="total">Total: ${currencyFormatter.format(purchase.totalCost || 0)}</div>
        </body>
      </html>
    `;

    invoiceWindow.document.open("text/html", "replace");
    invoiceWindow.document.write(invoiceHtml);
    invoiceWindow.document.close();

    invoiceWindow.focus();
    setTimeout(() => {
      invoiceWindow.print();
    }, 250);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <header>
        <h1 style={{ marginBottom: 4, color: colors.strongText }}>Purchases</h1>
        <p style={{ margin: 0, color: colors.mutedText }}>Record purchases and incoming stock.</p>
      </header>

      {error && (
        <div style={{ padding: "10px 14px", background: colors.dangerBackground, border: `1px solid ${colors.dangerBorder}`, borderRadius: 8, color: colors.dangerText, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span>{error}</span>
          <button type="button" onClick={() => setError("")} style={{ background: "transparent", border: "none", color: colors.dangerText, cursor: "pointer", fontSize: 18, lineHeight: 1 }}>×</button>
        </div>
      )}

      {successMsg && (
        <div style={{ padding: "10px 14px", background: colors.successBackground, border: "1px solid #166534", borderRadius: 8, color: colors.successText }}>
          {successMsg}
        </div>
      )}

      {/* ── New Purchase Form ── */}
      <section style={{ background: colors.panelBackground, border: `1px solid ${colors.panelBorder}`, borderRadius: 12, padding: "16px 20px", display: "grid", gap: 14 }}>
        <h2 style={{ margin: 0, color: colors.strongText, fontSize: 17 }}>New purchase</h2>
        <form onSubmit={handleCreatePurchase} style={{ display: "grid", gap: 14 }}>

          {/* Supplier + Status */}
          <div style={{ display: "grid", gap: 12, gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))" }}>
            <label style={{ display: "grid", gap: 5, fontSize: 12, fontWeight: 600, color: colors.mutedText }}>
              Supplier *
              <select value={supplierId} onChange={(e) => setSupplierId(e.target.value)} required style={iStyle(colors)}>
                <option value="">Select supplier</option>
                {suppliers.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}
              </select>
            </label>
            <label style={{ display: "grid", gap: 5, fontSize: 12, fontWeight: 600, color: colors.mutedText }}>
              Status
              <select value={status} onChange={(e) => setStatus(e.target.value)} style={iStyle(colors)}>
                <option value="received">Received</option>
                <option value="pending">Pending</option>
              </select>
            </label>
          </div>

          {/* Draft item row */}
          <div style={{ border: `1px solid ${colors.panelBorder}`, borderRadius: 10, padding: 14, display: "grid", gap: 10 }}>
            <div style={{ fontSize: 13, fontWeight: 600, color: colors.softText }}>Add line item</div>
            <div style={{ display: "grid", gap: 10, gridTemplateColumns: "2fr 1fr 1fr auto", alignItems: "end" }}>
              <label style={{ display: "grid", gap: 4, fontSize: 11, color: colors.mutedText }}>
                Item
                <select value={draftItem.inventoryItem} onChange={(e) => handleItemSelect(e.target.value)} style={iStyle(colors)}>
                  <option value="">Select inventory item</option>
                  {inventoryItems.map((item) => (
                    <option key={item._id} value={item._id}>{item.sku} — {item.name}</option>
                  ))}
                </select>
              </label>
              <label style={{ display: "grid", gap: 4, fontSize: 11, color: colors.mutedText }}>
                Quantity
                <input type="number" min="1" step="1" value={draftItem.quantity}
                  onChange={(e) => setDraftItem((prev) => ({ ...prev, quantity: e.target.value }))}
                  placeholder="1" style={iStyle(colors)} />
              </label>
              <label style={{ display: "grid", gap: 4, fontSize: 11, color: colors.mutedText }}>
                Unit cost (LKR)
                <input type="number" min="0" step="0.01" value={draftItem.unitCost}
                  onChange={(e) => setDraftItem((prev) => ({ ...prev, unitCost: e.target.value }))}
                  placeholder="0" style={iStyle(colors)} />
              </label>
              <button type="button" onClick={addLineItem}
                style={{ padding: "8px 14px", borderRadius: 8, border: `1px solid ${colors.panelBorder}`, background: colors.buttonBackground, color: colors.buttonText, cursor: "pointer", fontWeight: 600, alignSelf: "end" }}>
                + Add
              </button>
            </div>
          </div>

          {/* Line items table */}
          {lineItems.length > 0 && (
            <div style={{ border: `1px solid ${colors.panelBorder}`, borderRadius: 8, overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead style={{ background: colors.tableHeaderBackground, textAlign: "left" }}>
                  <tr>
                    {["Item", "Qty", "Unit cost", "Line total", ""].map((h) => (
                      <th key={h} style={{ padding: "10px 12px", color: colors.strongText, fontSize: 12, fontWeight: 600 }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {lineItems.map((item, index) => (
                    <tr key={`${item.inventoryItem}-${index}`} style={{ borderTop: `1px solid ${colors.tableRowBorder}` }}>
                      <td style={{ padding: "10px 12px" }}>
                        <span style={{ fontWeight: 600, color: colors.bodyText }}>{item.inventoryName}</span>
                        {item.inventorySku && <span style={{ marginLeft: 6, fontSize: 11, color: colors.mutedText }}>{item.inventorySku}</span>}
                      </td>
                      <td style={{ padding: "10px 12px", color: colors.bodyText }}>{item.quantity}</td>
                      <td style={{ padding: "10px 12px", color: colors.bodyText }}>{currencyFormatter.format(item.unitCost)}</td>
                      <td style={{ padding: "10px 12px", color: colors.strongText, fontWeight: 600 }}>{currencyFormatter.format(item.quantity * item.unitCost)}</td>
                      <td style={{ padding: "10px 12px" }}>
                        <button type="button" onClick={() => removeLineItem(index)}
                          style={{ padding: "4px 10px", borderRadius: 6, border: `1px solid ${colors.dangerBorder}`, background: "transparent", color: colors.dangerText, cursor: "pointer", fontSize: 12 }}>
                          Remove
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Form footer */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingTop: 4 }}>
            <div>
              <div style={{ fontSize: 12, color: colors.mutedText }}>Order total</div>
              <div style={{ color: colors.strongText, fontWeight: 700, fontSize: 18 }}>{currencyFormatter.format(lineTotal)}</div>
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <button type="button" onClick={resetForm} disabled={saving}
                style={{ padding: "9px 16px", borderRadius: 8, border: `1px solid ${colors.panelBorder}`, background: "transparent", color: colors.bodyText, cursor: "pointer" }}>
                Reset
              </button>
              <button type="submit" disabled={saving || loading}
                style={{ padding: "9px 18px", borderRadius: 8, border: "none", background: isDarkMode ? "#0ea5e9" : "#0284c7", color: "#fff", cursor: saving ? "not-allowed" : "pointer", fontWeight: 600, opacity: saving ? 0.7 : 1 }}>
                {saving ? "Saving…" : "Create purchase"}
              </button>
            </div>
          </div>
        </form>
      </section>

      {/* ── Purchase History ── */}
      <section style={{ background: colors.panelBackground, border: `1px solid ${colors.panelBorder}`, borderRadius: 12, overflow: "hidden" }}>
        <div style={{ padding: "14px 16px", borderBottom: `1px solid ${colors.panelBorder}`, display: "grid", gap: 10 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div>
              <h2 style={{ margin: 0, color: colors.strongText, fontSize: 17 }}>Purchase history</h2>
              {!loading && (
                <span style={{ fontSize: 12, color: colors.mutedText }}>
                  {filteredPurchases.length} of {purchases.length} record{purchases.length !== 1 ? "s" : ""}
                </span>
              )}
            </div>
            <button type="button" onClick={clearHistoryFilters}
              style={{ padding: "7px 12px", borderRadius: 8, border: `1px solid ${colors.panelBorder}`, background: "transparent", color: colors.bodyText, cursor: "pointer", fontSize: 13 }}>
              Clear filters
            </button>
          </div>
          <div style={{ display: "grid", gap: 10, gridTemplateColumns: "2fr 1fr" }}>
            <input value={historySearchQuery} onChange={(e) => setHistorySearchQuery(e.target.value)}
              placeholder="Search by order ID, supplier or status…" style={iStyle(colors)} />
            <select value={historyStatusFilter} onChange={(e) => setHistoryStatusFilter(e.target.value)} style={iStyle(colors)}>
              <option value="all">All statuses</option>
              <option value="received">Received</option>
              <option value="pending">Pending</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div style={{ padding: 20, color: colors.mutedText }}>Loading purchases…</div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead style={{ background: colors.tableHeaderBackground, textAlign: "left" }}>
                <tr>
                  {["Date", "Supplier", "Status", "Items", "Total", "Actions"].map((h) => (
                    <th key={h} style={{ padding: "11px 16px", color: colors.strongText, fontSize: 12, fontWeight: 600 }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filteredPurchases.length === 0 ? (
                  <tr>
                    <td colSpan={6} style={{ padding: 20, color: colors.mutedText, textAlign: "center" }}>
                      No purchases match your filters.
                    </td>
                  </tr>
                ) : (
                  filteredPurchases.map((purchase) => (
                    <tr key={purchase._id}
                      onMouseEnter={() => setHoveredRow(purchase._id)}
                      onMouseLeave={() => setHoveredRow(null)}
                      style={{ borderTop: `1px solid ${colors.tableRowBorder}`, background: hoveredRow === purchase._id ? (isDarkMode ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.02)") : "transparent", transition: "background 0.12s" }}>
                      <td style={{ padding: "11px 16px", color: colors.softText, fontSize: 13 }}>{formatDate(purchase.createdAt)}</td>
                      <td style={{ padding: "11px 16px", color: colors.bodyText, fontWeight: 600 }}>{purchase.supplier?.name || "—"}</td>
                      <td style={{ padding: "11px 16px" }}><StatusBadge status={purchase.status} /></td>
                      <td style={{ padding: "11px 16px", color: colors.bodyText }}>{purchase.items?.length || 0}</td>
                      <td style={{ padding: "11px 16px", color: colors.strongText, fontWeight: 600 }}>{currencyFormatter.format(purchase.totalCost || 0)}</td>
                      <td style={{ padding: "11px 16px" }}>
                        <div style={{ display: "flex", gap: 6 }}>
                          <button type="button" onClick={() => setSelectedPurchase(purchase)}
                            style={{ padding: "5px 10px", borderRadius: 6, border: `1px solid ${colors.panelBorder}`, background: colors.inputBackground, color: colors.inputText, cursor: "pointer", fontSize: 12 }}>
                            View
                          </button>
                          <button type="button" onClick={() => handlePrintInvoice(purchase)}
                            style={{ padding: "5px 10px", borderRadius: 6, border: `1px solid ${colors.panelBorder}`, background: colors.buttonBackground, color: colors.buttonText, cursor: "pointer", fontSize: 12 }}>
                            Print
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* ── Details Modal ── */}
      {selectedPurchase && (
        <div
          style={{ position: "fixed", inset: 0, background: colors.modalOverlay, display: "flex", alignItems: "center", justifyContent: "center", zIndex: 50 }}
          onClick={(e) => { if (e.target === e.currentTarget) setSelectedPurchase(null); }}
        >
          <div role="dialog" aria-modal="true"
            style={{ background: colors.panelBackground, borderRadius: 14, width: "min(880px, 95vw)", maxHeight: "90vh", overflowY: "auto", boxShadow: colors.panelShadow, border: `1px solid ${colors.panelBorder}` }}>

            <div style={{ padding: "16px 20px", borderBottom: `1px solid ${colors.panelBorder}`, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div>
                <h2 style={{ margin: 0, color: colors.strongText, fontSize: 17 }}>Purchase details</h2>
                <div style={{ fontSize: 12, color: colors.mutedText, marginTop: 2 }}>ID: {selectedPurchase._id}</div>
              </div>
              <button type="button" onClick={() => setSelectedPurchase(null)}
                style={{ border: "none", background: "transparent", color: colors.mutedText, fontSize: 22, cursor: "pointer", lineHeight: 1, padding: 4 }}>×</button>
            </div>

            <div style={{ padding: 20, display: "grid", gap: 16 }}>
              <div style={{ display: "grid", gap: 12, gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", background: isDarkMode ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.02)", borderRadius: 8, padding: 14 }}>
                {[
                  { label: "Supplier", value: selectedPurchase.supplier?.name || "—" },
                  { label: "Status", value: <StatusBadge status={selectedPurchase.status} /> },
                  { label: "Date", value: formatDate(selectedPurchase.createdAt) },
                  { label: "Total", value: <strong style={{ color: colors.strongText }}>{currencyFormatter.format(selectedPurchase.totalCost || 0)}</strong> }
                ].map(({ label, value }) => (
                  <div key={label}>
                    <div style={{ fontSize: 11, color: colors.mutedText, textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 4 }}>{label}</div>
                    <div style={{ color: colors.bodyText }}>{value}</div>
                  </div>
                ))}
              </div>

              <div style={{ border: `1px solid ${colors.panelBorder}`, borderRadius: 8, overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse" }}>
                  <thead style={{ background: colors.tableHeaderBackground, textAlign: "left" }}>
                    <tr>
                      {["Item", "Quantity", "Unit cost", "Line total"].map((h) => (
                        <th key={h} style={{ padding: "10px 14px", color: colors.strongText, fontSize: 12, fontWeight: 600 }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {(selectedPurchase.items || []).length === 0 ? (
                      <tr><td colSpan={4} style={{ padding: 14, color: colors.mutedText }}>No line items</td></tr>
                    ) : (
                      (selectedPurchase.items || []).map((item, index) => {
                        const qty = Number(item.quantity || 0);
                        const cost = Number(item.unitCost || 0);
                        const label = `${item.inventoryItem?.sku || ""} ${item.inventoryItem?.name || "Unknown"}`.trim();
                        return (
                          <tr key={`${selectedPurchase._id}-${index}`} style={{ borderTop: `1px solid ${colors.tableRowBorder}` }}>
                            <td style={{ padding: "10px 14px", color: colors.softText }}>{label}</td>
                            <td style={{ padding: "10px 14px", color: colors.bodyText }}>{qty}</td>
                            <td style={{ padding: "10px 14px", color: colors.bodyText }}>{currencyFormatter.format(cost)}</td>
                            <td style={{ padding: "10px 14px", color: colors.strongText, fontWeight: 600 }}>{currencyFormatter.format(qty * cost)}</td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", alignItems: "center", gap: 10, paddingTop: 4 }}>
                <button type="button" onClick={() => handlePrintInvoice(selectedPurchase)}
                  style={{ padding: "8px 16px", borderRadius: 8, border: "none", background: isDarkMode ? "#0ea5e9" : "#0284c7", color: "#fff", cursor: "pointer", fontWeight: 600 }}>
                  Print invoice
                </button>
                <button type="button" onClick={() => setSelectedPurchase(null)}
                  style={{ padding: "8px 16px", borderRadius: 8, border: `1px solid ${colors.panelBorder}`, background: "transparent", color: colors.bodyText, cursor: "pointer" }}>
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PurchasesPage;
