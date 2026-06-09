import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import api from "../services/api.js";
import { useTheme } from "../context/ThemeContext.jsx";
import { getThemeColors } from "../theme/colors.js";

const iStyle = (c) => ({
  padding: "8px 10px",
  borderRadius: 8,
  border: `1px solid ${c.inputBorder}`,
  background: c.inputBackground,
  color: c.inputText,
  width: "100%",
  boxSizing: "border-box"
});

const StockBadge = ({ qty, reorder }) => {
  const { isDarkMode } = useTheme();
  const ratio = reorder > 0 ? qty / reorder : 1;
  let bg, color, label;
  if (qty === 0) {
    bg    = isDarkMode ? "#7f1d1d" : "#fee2e2";
    color = isDarkMode ? "#fecaca" : "#7f1d1d";
    label = "Out";
  } else if (ratio <= 1) {
    bg    = isDarkMode ? "#78350f" : "#fef3c7";
    color = isDarkMode ? "#fde68a" : "#78350f";
    label = "Low";
  } else {
    bg    = isDarkMode ? "#14532d" : "#dcfce7";
    color = isDarkMode ? "#86efac" : "#166534";
    label = "OK";
  }
  return (
    <span style={{ padding: "2px 8px", borderRadius: 20, fontSize: 11, fontWeight: 700, background: bg, color, letterSpacing: "0.03em", whiteSpace: "nowrap" }}>
      {label}
    </span>
  );
};

const currencyFormatter = new Intl.NumberFormat("en-LK", {
  style: "currency",
  currency: "LKR",
  maximumFractionDigits: 0
});

const InventoryPage = () => {
  const { isDarkMode } = useTheme();
  const colors = getThemeColors(isDarkMode);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState("add");
  const [successMsg, setSuccessMsg] = useState("");
  const [hoveredRow, setHoveredRow] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [stockFilter, setStockFilter] = useState("all");
  const [formValues, setFormValues] = useState({
    sku: "",
    name: "",
    category: "",
    unit: "pcs",
    quantityOnHand: 0,
    reorderPoint: 0,
    costPrice: 0,
    salePrice: 0,
    location: ""
  });

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        setLoading(true);
        const { data } = await api.get("/inventory");
        if (!active) return;
        setItems(data || []);
        setError("");
      } catch (err) {
        if (!active) return;
        setError(err?.response?.data?.message || "Failed to load inventory");
      } finally {
        if (active) setLoading(false);
      }
    };

    load();
    return () => {
      active = false;
    };
  }, []);

  const parseNumber = (value) => {
    const parsed = Number(value);
    return Number.isNaN(parsed) ? 0 : parsed;
  };

  const resetForm = () =>
    setFormValues({
      sku: "",
      name: "",
      category: "",
      unit: "pcs",
      quantityOnHand: 0,
      reorderPoint: 0,
      costPrice: 0,
      salePrice: 0,
      location: ""
    });

  const openAddModal = () => {
    setModalMode("add");
    setEditingId(null);
    resetForm();
    setIsModalOpen(true);
    setError("");
  };

  const startEdit = (item) => {
    setEditingId(item._id);
    setModalMode("edit");
    setFormValues({
      sku: item.sku || "",
      name: item.name || "",
      category: item.category || "",
      unit: item.unit || "pcs",
      quantityOnHand: item.quantityOnHand ?? 0,
      reorderPoint: item.reorderPoint ?? 0,
      costPrice: item.costPrice ?? 0,
      salePrice: item.salePrice ?? 0,
      location: item.location || ""
    });
    setIsModalOpen(true);
    setError("");
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingId(null);
  };

  const showSuccess = (msg) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(""), 3500);
  };

  const handleSave = async (id) => {
    try {
      setSaving(true);
      const payload = {
        ...formValues,
        quantityOnHand: parseNumber(formValues.quantityOnHand),
        reorderPoint: parseNumber(formValues.reorderPoint),
        costPrice: parseNumber(formValues.costPrice),
        salePrice: parseNumber(formValues.salePrice)
      };
      const { data } = await api.put(`/inventory/${id}`, payload);
      setItems((prev) => prev.map((item) => (item._id === id ? data : item)));
      closeModal();
      showSuccess("Item updated successfully.");
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to save item");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      setSaving(true);
      await api.delete(`/inventory/${id}`);
      setItems((prev) => prev.filter((item) => item._id !== id));
      setConfirmDeleteId(null);
      showSuccess("Item deleted.");
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to delete item");
    } finally {
      setSaving(false);
    }
  };

  const handleCreate = async (event) => {
    event.preventDefault();
    try {
      setSaving(true);
      const payload = {
        ...formValues,
        quantityOnHand: parseNumber(formValues.quantityOnHand),
        reorderPoint: parseNumber(formValues.reorderPoint),
        costPrice: parseNumber(formValues.costPrice),
        salePrice: parseNumber(formValues.salePrice)
      };
      const { data } = await api.post("/inventory", payload);
      setItems((prev) => [data, ...prev]);
      resetForm();
      closeModal();
      setError("");
      showSuccess("Item added successfully.");
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to add item");
    } finally {
      setSaving(false);
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (modalMode === "edit" && editingId) {
      return handleSave(editingId);
    }
    return handleCreate(event);
  };

  const categoryOptions = useMemo(
    () =>
      [...new Set(items.map((item) => (item.category || "").trim()).filter(Boolean))].sort(
        (left, right) => left.localeCompare(right)
      ),
    [items]
  );

  const filteredItems = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();

    return items.filter((item) => {
      const matchesSearch =
        !normalizedQuery ||
        [item.sku, item.name, item.category, item.location]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(normalizedQuery));

      const matchesCategory =
        categoryFilter === "all" || (item.category || "") === categoryFilter;

      const isLowStock = Number(item.quantityOnHand || 0) <= Number(item.reorderPoint || 0);
      const matchesStock =
        stockFilter === "all" ||
        (stockFilter === "low-stock" && isLowStock) ||
        (stockFilter === "in-stock" && !isLowStock);

      return matchesSearch && matchesCategory && matchesStock;
    });
  }, [items, searchQuery, categoryFilter, stockFilter]);

  const clearFilters = () => {
    setSearchQuery("");
    setCategoryFilter("all");
    setStockFilter("all");
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20, paddingBottom: 32 }}>
      <header style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: 12 }}>
        <div>
          <h1 style={{ margin: 0, color: colors.strongText, fontSize: 26, fontWeight: 700 }}>Inventory</h1>
          <p style={{ margin: "4px 0 0", color: colors.mutedText, fontSize: 13 }}>
            Track stock levels and manage inventory items.
          </p>
        </div>
        <button
          type="button"
          onClick={openAddModal}
          style={{ display: "flex", alignItems: "center", gap: 6, padding: "9px 16px", borderRadius: 8, border: "none", background: isDarkMode ? "#0ea5e9" : "#0284c7", color: "#fff", cursor: "pointer", fontWeight: 600, fontSize: 14 }}
        >
          <Plus size={16} strokeWidth={2.5} /> Add item
        </button>
      </header>

      {error && (
        <div style={{ padding: "12px 16px", background: colors.dangerBackground, border: `1px solid ${colors.dangerBorder}`, borderRadius: 8, color: colors.dangerText, fontSize: 14 }}>
          {error}
        </div>
      )}

      {successMsg && (
        <div style={{ padding: "12px 16px", background: colors.successBackground, borderRadius: 8, color: colors.successText, fontSize: 14, fontWeight: 500 }}>
          {successMsg}
        </div>
      )}

      {loading ? (
        <div style={{ padding: "48px 0", textAlign: "center", color: colors.mutedText, fontSize: 15 }}>Loading inventory…</div>
      ) : (
        <div
          style={{
            background: colors.panelBackground,
            border: `1px solid ${colors.panelBorder}`,
            borderRadius: 12,
            overflowX: "auto"
          }}
        >
          <div
            style={{
              padding: "14px 16px",
              borderBottom: `1px solid ${colors.panelBorder}`,
              display: "flex",
              flexDirection: "column",
              gap: 10
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div style={{ color: colors.mutedText, fontSize: 13 }}>
                <span style={{ fontWeight: 700, color: colors.strongText }}>{filteredItems.length}</span>
                {" "}of {items.length} item{items.length !== 1 ? "s" : ""}
              </div>
              <button
                type="button"
                onClick={clearFilters}
                style={{ display: "flex", alignItems: "center", gap: 4, padding: "5px 10px", borderRadius: 6, border: `1px solid ${colors.panelBorder}`, background: "transparent", color: colors.mutedText, cursor: "pointer", fontSize: 12 }}
              >
                <X size={12} /> Clear filters
              </button>
            </div>
            <div style={{ display: "grid", gap: 8, gridTemplateColumns: "2fr 1fr 1fr" }}>
              <div style={{ position: "relative" }}>
                <Search size={14} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: colors.mutedText, pointerEvents: "none" }} />
                <input
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  placeholder="Search by SKU, item, category or location"
                  style={{ ...iStyle(colors), paddingLeft: 32 }}
                />
              </div>
              <select value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)} style={iStyle(colors)}>
                <option value="all">All categories</option>
                {categoryOptions.map((category) => (
                  <option key={category} value={category}>{category}</option>
                ))}
              </select>
              <select value={stockFilter} onChange={(event) => setStockFilter(event.target.value)} style={iStyle(colors)}>
                <option value="all">All stock levels</option>
                <option value="low-stock">Low / out of stock</option>
                <option value="in-stock">In stock</option>
              </select>
            </div>
          </div>
          <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 780 }}>
            <thead style={{ background: colors.tableHeaderBackground, textAlign: "left" }}>
              <tr>
                {["SKU", "Item", "Category", "On hand", "Status", "Reorder at", "Cost price", "Sale price", "Location", ""].map((h) => (
                  <th key={h} style={{ padding: "11px 14px", color: colors.mutedText, fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.06em", whiteSpace: "nowrap" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody style={{ color: colors.bodyText }}>
              {filteredItems.length === 0 ? (
                <tr>
                  <td style={{ padding: "24px 16px", color: colors.mutedText, fontSize: 14 }} colSpan={10}>
                    No inventory items match your filters.
                  </td>
                </tr>
              ) : (
                filteredItems.map((item) => {
                  const isLow = Number(item.quantityOnHand || 0) <= Number(item.reorderPoint || 0);
                  const isHovered = hoveredRow === item._id;
                  return (
                    <tr
                      key={item._id}
                      onMouseEnter={() => setHoveredRow(item._id)}
                      onMouseLeave={() => setHoveredRow(null)}
                      style={{
                        borderTop: `1px solid ${colors.tableRowBorder}`,
                        background: isHovered ? colors.tableHeaderBackground : "transparent",
                        transition: "background 0.1s"
                      }}
                    >
                      <td style={{ padding: "11px 14px", color: colors.mutedText, fontFamily: "monospace", fontSize: 12 }}>{item.sku}</td>
                      <td style={{ padding: "11px 14px" }}>
                        <div style={{ fontWeight: 600, color: colors.strongText, fontSize: 14 }}>{item.name}</div>
                        <div style={{ color: colors.mutedText, fontSize: 11 }}>{item.unit}</div>
                      </td>
                      <td style={{ padding: "11px 14px", color: colors.softText, fontSize: 13 }}>{item.category || "—"}</td>
                      <td style={{ padding: "11px 14px" }}>
                        <span style={{ fontWeight: 700, fontSize: 15, color: isLow ? (isDarkMode ? "#fde68a" : "#b45309") : colors.strongText }}>
                          {item.quantityOnHand}
                        </span>
                        {isLow && <AlertTriangle size={12} style={{ marginLeft: 4, verticalAlign: "middle", color: isDarkMode ? "#fde68a" : "#b45309" }} />}
                      </td>
                      <td style={{ padding: "11px 14px" }}>
                        <StockBadge qty={Number(item.quantityOnHand || 0)} reorder={Number(item.reorderPoint || 0)} />
                      </td>
                      <td style={{ padding: "11px 14px", color: colors.softText, fontSize: 13 }}>{item.reorderPoint}</td>
                      <td style={{ padding: "11px 14px", color: colors.bodyText, fontSize: 13 }}>{currencyFormatter.format(item.costPrice || 0)}</td>
                      <td style={{ padding: "11px 14px", color: colors.bodyText, fontSize: 13 }}>{currencyFormatter.format(item.salePrice || 0)}</td>
                      <td style={{ padding: "11px 14px", color: colors.mutedText, fontSize: 12 }}>{item.location || "—"}</td>
                      <td style={{ padding: "11px 14px" }}>
                        <div style={{ display: "flex", gap: 6 }}>
                          <button
                            onClick={() => startEdit(item)}
                            disabled={saving}
                            title="Edit item"
                            style={{ display: "flex", alignItems: "center", gap: 4, padding: "6px 10px", borderRadius: 6, border: `1px solid ${colors.panelBorder}`, background: colors.inputBackground, color: colors.inputText, cursor: "pointer", fontSize: 12 }}
                          >
                            <Pencil size={12} /> Edit
                          </button>
                          <button
                            onClick={() => setConfirmDeleteId(item._id)}
                            disabled={saving}
                            title="Delete item"
                            style={{ display: "flex", alignItems: "center", gap: 4, padding: "6px 10px", borderRadius: 6, border: "1px solid #7f1d1d", background: "transparent", color: isDarkMode ? "#fca5a5" : "#b91c1c", cursor: "pointer", fontSize: 12 }}
                          >
                            <Trash2 size={12} /> Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Delete confirmation overlay */}
      {confirmDeleteId && (
        <div style={{ position: "fixed", inset: 0, background: colors.modalOverlay, display: "flex", alignItems: "center", justifyContent: "center", zIndex: 60 }}>
          <div style={{ background: colors.panelBackground, borderRadius: 12, padding: 28, width: "min(400px, 90vw)", border: `1px solid ${colors.panelBorder}`, boxShadow: colors.panelShadow, display: "flex", flexDirection: "column", gap: 16 }}>
            <div style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
              <AlertTriangle size={22} color={isDarkMode ? "#fca5a5" : "#b91c1c"} style={{ flexShrink: 0, marginTop: 2 }} />
              <div>
                <div style={{ fontWeight: 700, color: colors.strongText, fontSize: 16 }}>Delete item?</div>
                <div style={{ color: colors.mutedText, fontSize: 13, marginTop: 4 }}>
                  This will permanently remove the item from inventory. This action cannot be undone.
                </div>
              </div>
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
              <button
                type="button"
                onClick={() => setConfirmDeleteId(null)}
                style={{ padding: "8px 16px", borderRadius: 8, border: `1px solid ${colors.panelBorder}`, background: "transparent", color: colors.bodyText, cursor: "pointer" }}
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => handleDelete(confirmDeleteId)}
                style={{ padding: "8px 16px", borderRadius: 8, border: "none", background: "#b91c1c", color: "#fff", cursor: "pointer", fontWeight: 600 }}
              >
                {saving ? "Deleting…" : "Delete item"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit modal */}
      {isModalOpen && (
        <div
          onClick={(e) => { if (e.target === e.currentTarget) closeModal(); }}
          style={{ position: "fixed", inset: 0, background: colors.modalOverlay, display: "flex", alignItems: "center", justifyContent: "center", zIndex: 50 }}
        >
          <div
            role="dialog"
            aria-modal="true"
            style={{
              background: colors.panelBackground,
              borderRadius: 12,
              width: "min(680px, 94vw)",
              maxHeight: "92vh",
              display: "flex",
              flexDirection: "column",
              boxShadow: colors.panelShadow,
              border: `1px solid ${colors.panelBorder}`
            }}
          >
            {/* Modal header */}
            <div style={{ padding: "16px 20px", borderBottom: `1px solid ${colors.panelBorder}`, display: "flex", alignItems: "center", justifyContent: "space-between", flexShrink: 0 }}>
              <div>
                <h2 style={{ margin: 0, color: colors.strongText, fontSize: 18 }}>
                  {modalMode === "edit" ? "Edit inventory item" : "Add inventory item"}
                </h2>
                {modalMode === "edit" && (
                  <div style={{ color: colors.mutedText, fontSize: 12, marginTop: 2 }}>{formValues.sku} — {formValues.name}</div>
                )}
              </div>
              <button type="button" onClick={closeModal} style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 32, height: 32, border: `1px solid ${colors.panelBorder}`, borderRadius: 6, background: "transparent", color: colors.bodyText, cursor: "pointer" }}>
                <X size={16} />
              </button>
            </div>

            {/* Modal form */}
            <form onSubmit={handleSubmit} style={{ overflowY: "auto", padding: 20, display: "flex", flexDirection: "column", gap: 20 }}>

              {/* Identity */}
              <div>
                <div style={{ fontSize: 11, fontWeight: 700, color: colors.mutedText, textTransform: "uppercase", letterSpacing: "0.07em", marginBottom: 10 }}>Identity</div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 2fr 1fr 1fr", gap: 10 }}>
                  <label style={{ display: "grid", gap: 5, fontSize: 12, color: colors.mutedText }}>
                    SKU *
                    <input value={formValues.sku} onChange={(e) => setFormValues((p) => ({ ...p, sku: e.target.value }))} placeholder="e.g. HW-001" required style={iStyle(colors)} />
                  </label>
                  <label style={{ display: "grid", gap: 5, fontSize: 12, color: colors.mutedText }}>
                    Item name *
                    <input value={formValues.name} onChange={(e) => setFormValues((p) => ({ ...p, name: e.target.value }))} placeholder="e.g. M8 Hex Bolt" required style={iStyle(colors)} />
                  </label>
                  <label style={{ display: "grid", gap: 5, fontSize: 12, color: colors.mutedText }}>
                    Category
                    <input value={formValues.category} onChange={(e) => setFormValues((p) => ({ ...p, category: e.target.value }))} placeholder="e.g. Fasteners" style={iStyle(colors)} />
                  </label>
                  <label style={{ display: "grid", gap: 5, fontSize: 12, color: colors.mutedText }}>
                    Unit
                    <input value={formValues.unit} onChange={(e) => setFormValues((p) => ({ ...p, unit: e.target.value }))} placeholder="pcs / kg / m" style={iStyle(colors)} />
                  </label>
                </div>
              </div>

              {/* Stock */}
              <div>
                <div style={{ fontSize: 11, fontWeight: 700, color: colors.mutedText, textTransform: "uppercase", letterSpacing: "0.07em", marginBottom: 10 }}>Stock</div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10 }}>
                  <label style={{ display: "grid", gap: 5, fontSize: 12, color: colors.mutedText }}>
                    Quantity on hand
                    <input type="number" value={formValues.quantityOnHand} onChange={(e) => setFormValues((p) => ({ ...p, quantityOnHand: e.target.value }))} min="0" style={iStyle(colors)} />
                  </label>
                  <label style={{ display: "grid", gap: 5, fontSize: 12, color: colors.mutedText }}>
                    Reorder point
                    <input type="number" value={formValues.reorderPoint} onChange={(e) => setFormValues((p) => ({ ...p, reorderPoint: e.target.value }))} min="0" style={iStyle(colors)} />
                  </label>
                  <label style={{ display: "grid", gap: 5, fontSize: 12, color: colors.mutedText }}>
                    Location
                    <input value={formValues.location} onChange={(e) => setFormValues((p) => ({ ...p, location: e.target.value }))} placeholder="e.g. Shelf A3" style={iStyle(colors)} />
                  </label>
                </div>
              </div>

              {/* Pricing */}
              <div>
                <div style={{ fontSize: 11, fontWeight: 700, color: colors.mutedText, textTransform: "uppercase", letterSpacing: "0.07em", marginBottom: 10 }}>Pricing</div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                  <label style={{ display: "grid", gap: 5, fontSize: 12, color: colors.mutedText }}>
                    Cost price (LKR)
                    <input type="number" value={formValues.costPrice} onChange={(e) => setFormValues((p) => ({ ...p, costPrice: e.target.value }))} min="0" step="0.01" style={iStyle(colors)} />
                  </label>
                  <label style={{ display: "grid", gap: 5, fontSize: 12, color: colors.mutedText }}>
                    Sale price (LKR)
                    <input type="number" value={formValues.salePrice} onChange={(e) => setFormValues((p) => ({ ...p, salePrice: e.target.value }))} min="0" step="0.01" style={iStyle(colors)} />
                  </label>
                </div>
              </div>

              {/* Actions */}
              <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", paddingTop: 4, borderTop: `1px solid ${colors.panelBorder}` }}>
                <button type="button" onClick={closeModal} disabled={saving} style={{ padding: "9px 18px", borderRadius: 8, border: `1px solid ${colors.panelBorder}`, background: "transparent", color: colors.bodyText, cursor: "pointer" }}>
                  Cancel
                </button>
                <button type="submit" disabled={saving} style={{ padding: "9px 20px", borderRadius: 8, border: "none", background: isDarkMode ? "#0ea5e9" : "#0284c7", color: "#fff", cursor: "pointer", fontWeight: 600, fontSize: 14 }}>
                  {saving ? "Saving…" : modalMode === "edit" ? "Update item" : "Add item"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default InventoryPage;
