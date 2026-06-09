import { useEffect, useMemo, useState } from "react";
import { Building2, Mail, MapPin, Pencil, Phone, Plus, Search, Trash2, User, X } from "lucide-react";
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

const emptySupplier = {
  name: "",
  contactPerson: "",
  phone: "",
  email: "",
  address: ""
};

const SuppliersPage = () => {
  const { isDarkMode } = useTheme();
  const colors = getThemeColors(isDarkMode);
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState("add");
  const [editingId, setEditingId] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [contactFilter, setContactFilter] = useState("all");
  const [formValues, setFormValues] = useState(emptySupplier);
  const [successMsg, setSuccessMsg] = useState("");
  const [hoveredRow, setHoveredRow] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  useEffect(() => {
    let active = true;

    const load = async () => {
      try {
        setLoading(true);
        const { data } = await api.get("/suppliers");
        if (!active) return;
        setSuppliers(data || []);
        setError("");
      } catch (err) {
        if (!active) return;
        setError(err?.response?.data?.message || "Failed to load suppliers");
      } finally {
        if (active) setLoading(false);
      }
    };

    load();
    return () => {
      active = false;
    };
  }, []);

  const showSuccess = (msg) => { setSuccessMsg(msg); setTimeout(() => setSuccessMsg(""), 3500); };

  const resetForm = () => setFormValues(emptySupplier);

  const openAddModal = () => {
    setModalMode("add");
    setEditingId(null);
    resetForm();
    setIsModalOpen(true);
    setError("");
  };

  const startEdit = (supplier) => {
    setModalMode("edit");
    setEditingId(supplier._id);
    setFormValues({
      name: supplier.name || "",
      contactPerson: supplier.contactPerson || "",
      phone: supplier.phone || "",
      email: supplier.email || "",
      address: supplier.address || ""
    });
    setIsModalOpen(true);
    setError("");
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingId(null);
  };

  const buildPayload = () => ({
    name: formValues.name.trim(),
    contactPerson: formValues.contactPerson.trim(),
    phone: formValues.phone.trim(),
    email: formValues.email.trim(),
    address: formValues.address.trim()
  });

  const handleCreate = async () => {
    try {
      setSaving(true);
      const { data } = await api.post("/suppliers", buildPayload());
      setSuppliers((prev) => [data, ...prev]);
      closeModal();
      resetForm();
      setError("");
      showSuccess("Supplier created successfully.");
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to create supplier");
    } finally {
      setSaving(false);
    }
  };

  const handleSave = async (id) => {
    try {
      setSaving(true);
      const { data } = await api.put(`/suppliers/${id}`, buildPayload());
      setSuppliers((prev) => prev.map((supplier) => (supplier._id === id ? data : supplier)));
      closeModal();
      setError("");
      showSuccess("Supplier updated successfully.");
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to update supplier");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      setSaving(true);
      await api.delete(`/suppliers/${id}`);
      setSuppliers((prev) => prev.filter((supplier) => supplier._id !== id));
      setConfirmDeleteId(null);
      showSuccess("Supplier deleted.");
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to delete supplier");
    } finally {
      setSaving(false);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (modalMode === "edit" && editingId) {
      await handleSave(editingId);
      return;
    }
    await handleCreate();
  };

  const filteredSuppliers = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();

    return suppliers.filter((supplier) => {
      const matchesSearch =
        !normalizedQuery ||
        [supplier.name, supplier.contactPerson, supplier.phone, supplier.email, supplier.address]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(normalizedQuery));

      const hasPhone = Boolean((supplier.phone || "").trim());
      const hasEmail = Boolean((supplier.email || "").trim());

      const matchesContact =
        contactFilter === "all" ||
        (contactFilter === "with-phone" && hasPhone) ||
        (contactFilter === "with-email" && hasEmail) ||
        (contactFilter === "with-both" && hasPhone && hasEmail);

      return matchesSearch && matchesContact;
    });
  }, [suppliers, searchQuery, contactFilter]);

  const clearFilters = () => {
    setSearchQuery("");
    setContactFilter("all");
  };

  const accentBlue = isDarkMode ? "#0ea5e9" : "#0284c7";

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20, paddingBottom: 32 }}>
      {/* Page header */}
      <header style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: 8 }}>
        <div>
          <h1 style={{ margin: 0, color: colors.strongText, fontSize: 26, fontWeight: 700 }}>Suppliers</h1>
          <p style={{ margin: "4px 0 0", color: colors.mutedText, fontSize: 13 }}>Manage supplier profiles and contact details.</p>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 8, color: colors.mutedText, fontSize: 13 }}>
          <Building2 size={15} />
          <span>{suppliers.length} supplier{suppliers.length !== 1 ? "s" : ""}</span>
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

      {/* Delete confirmation overlay */}
      {confirmDeleteId && (
        <div style={{ position: "fixed", inset: 0, background: colors.modalOverlay, display: "flex", alignItems: "center", justifyContent: "center", zIndex: 60 }}>
          <div style={{ background: colors.panelBackground, border: `1px solid ${colors.panelBorder}`, borderRadius: 14, padding: 28, width: "min(380px, 90vw)", display: "flex", flexDirection: "column", gap: 16 }}>
            <div style={{ fontWeight: 700, fontSize: 16, color: colors.strongText }}>Delete supplier?</div>
            <div style={{ fontSize: 13, color: colors.mutedText }}>This action cannot be undone. The supplier and all associated data will be permanently removed.</div>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
              <button type="button" onClick={() => setConfirmDeleteId(null)} style={{ padding: "8px 16px", borderRadius: 10, border: `1px solid ${colors.panelBorder}`, background: "transparent", color: colors.bodyText, fontSize: 13, cursor: "pointer" }}>Cancel</button>
              <button type="button" onClick={() => handleDelete(confirmDeleteId)} disabled={saving} style={{ padding: "8px 16px", borderRadius: 10, border: "none", background: isDarkMode ? "#ef4444" : "#dc2626", color: "#fff", fontWeight: 700, fontSize: 13, cursor: saving ? "not-allowed" : "pointer" }}>{saving ? "Deleting…" : "Delete"}</button>
            </div>
          </div>
        </div>
      )}

      {loading ? (
        <div style={{ padding: "32px 0", textAlign: "center", color: colors.mutedText, fontSize: 14 }}>Loading suppliers…</div>
      ) : (
        <div style={{ background: colors.panelBackground, border: `1px solid ${colors.panelBorder}`, borderRadius: 14, overflow: "hidden" }}>
          {/* Toolbar */}
          <div style={{ padding: "14px 16px", borderBottom: `1px solid ${colors.panelBorder}`, display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
            {/* Search */}
            <div style={{ position: "relative", flex: "2 1 200px" }}>
              <Search size={13} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: colors.mutedText, pointerEvents: "none" }} />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search name, contact, phone, email…"
                style={{ ...iStyle(colors), paddingLeft: 30 }}
              />
            </div>
            {/* Contact filter */}
            <select
              value={contactFilter}
              onChange={(e) => setContactFilter(e.target.value)}
              style={{ ...iStyle(colors), flex: "1 1 130px", width: "auto" }}
            >
              <option value="all">All contacts</option>
              <option value="with-phone">Has phone</option>
              <option value="with-email">Has email</option>
              <option value="with-both">Phone & email</option>
            </select>
            {/* Clear */}
            {(searchQuery || contactFilter !== "all") && (
              <button type="button" onClick={clearFilters} style={{ padding: "9px 12px", borderRadius: 10, border: `1px solid ${colors.panelBorder}`, background: "transparent", color: colors.bodyText, fontSize: 12, cursor: "pointer", whiteSpace: "nowrap" }}>
                Clear
              </button>
            )}
            {/* Add supplier */}
            <button
              type="button"
              onClick={openAddModal}
              style={{ display: "flex", alignItems: "center", gap: 6, padding: "9px 16px", borderRadius: 10, border: "none", background: accentBlue, color: "#fff", fontWeight: 700, fontSize: 13, cursor: "pointer", whiteSpace: "nowrap", marginLeft: "auto" }}
            >
              <Plus size={14} strokeWidth={2.5} /> Add supplier
            </button>
          </div>

          {/* Results count */}
          <div style={{ padding: "8px 16px", borderBottom: `1px solid ${colors.tableRowBorder}`, fontSize: 12, color: colors.mutedText }}>
            {filteredSuppliers.length} of {suppliers.length} supplier{suppliers.length !== 1 ? "s" : ""}
          </div>

          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead style={{ background: colors.tableHeaderBackground, textAlign: "left" }}>
              <tr>
                {["Supplier", "Contact person", "Phone", "Email", "Address", ""].map((h) => (
                  <th key={h} style={{ padding: "10px 14px", color: colors.mutedText, fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.06em", whiteSpace: "nowrap" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filteredSuppliers.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ padding: "32px 16px", textAlign: "center", color: colors.mutedText, fontSize: 13 }}>
                    No suppliers match your filters.
                  </td>
                </tr>
              ) : (
                filteredSuppliers.map((supplier) => (
                  <tr
                    key={supplier._id}
                    onMouseEnter={() => setHoveredRow(supplier._id)}
                    onMouseLeave={() => setHoveredRow(null)}
                    style={{ borderTop: `1px solid ${colors.tableRowBorder}`, background: hoveredRow === supplier._id ? (isDarkMode ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.02)") : "transparent", transition: "background 0.15s" }}
                  >
                    <td style={{ padding: "11px 14px" }}>
                      <div style={{ fontWeight: 700, color: colors.strongText, fontSize: 14 }}>{supplier.name}</div>
                    </td>
                    <td style={{ padding: "11px 14px" }}>
                      {supplier.contactPerson ? (
                        <span style={{ display: "flex", alignItems: "center", gap: 6, color: colors.bodyText, fontSize: 13 }}>
                          <User size={12} color={colors.mutedText} />{supplier.contactPerson}
                        </span>
                      ) : <span style={{ color: colors.mutedText, fontSize: 13 }}>—</span>}
                    </td>
                    <td style={{ padding: "11px 14px" }}>
                      {supplier.phone ? (
                        <span style={{ display: "flex", alignItems: "center", gap: 6, color: colors.bodyText, fontSize: 13 }}>
                          <Phone size={12} color={colors.mutedText} />{supplier.phone}
                        </span>
                      ) : <span style={{ color: colors.mutedText, fontSize: 13 }}>—</span>}
                    </td>
                    <td style={{ padding: "11px 14px" }}>
                      {supplier.email ? (
                        <span style={{ display: "flex", alignItems: "center", gap: 6, color: colors.bodyText, fontSize: 13 }}>
                          <Mail size={12} color={colors.mutedText} />{supplier.email}
                        </span>
                      ) : <span style={{ color: colors.mutedText, fontSize: 13 }}>—</span>}
                    </td>
                    <td style={{ padding: "11px 14px" }}>
                      {supplier.address ? (
                        <span style={{ display: "flex", alignItems: "center", gap: 6, color: colors.bodyText, fontSize: 13 }}>
                          <MapPin size={12} color={colors.mutedText} />{supplier.address}
                        </span>
                      ) : <span style={{ color: colors.mutedText, fontSize: 13 }}>—</span>}
                    </td>
                    <td style={{ padding: "11px 14px" }}>
                      <div style={{ display: "flex", gap: 6, justifyContent: "flex-end" }}>
                        <button
                          type="button"
                          onClick={() => startEdit(supplier)}
                          title="Edit supplier"
                          style={{ display: "flex", alignItems: "center", gap: 5, padding: "6px 11px", borderRadius: 8, border: `1px solid ${colors.panelBorder}`, background: "transparent", color: colors.bodyText, fontSize: 12, cursor: "pointer", fontWeight: 600 }}
                        >
                          <Pencil size={12} strokeWidth={2.5} /> Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(supplier._id)}
                          title="Delete supplier"
                          style={{ display: "flex", alignItems: "center", gap: 5, padding: "6px 11px", borderRadius: 8, border: `1px solid ${colors.dangerBorder}`, background: colors.dangerBackground, color: colors.dangerText, fontSize: 12, cursor: "pointer", fontWeight: 600 }}
                        >
                          <Trash2 size={12} strokeWidth={2.5} /> Delete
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

      {isModalOpen && (
        <div style={{ position: "fixed", inset: 0, background: colors.modalOverlay, display: "flex", alignItems: "center", justifyContent: "center", zIndex: 50 }}>
          <div role="dialog" aria-modal="true" style={{ background: colors.panelBackground, borderRadius: 16, width: "min(660px, 93vw)", boxShadow: colors.panelShadow, border: `1px solid ${colors.panelBorder}`, display: "flex", flexDirection: "column" }}>
            {/* Modal header */}
            <div style={{ padding: "16px 20px", borderBottom: `1px solid ${colors.panelBorder}`, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <Building2 size={16} color={accentBlue} strokeWidth={2} />
                <h2 style={{ margin: 0, color: colors.strongText, fontSize: 16, fontWeight: 700 }}>
                  {modalMode === "edit" ? "Edit supplier" : "Add supplier"}
                </h2>
              </div>
              <button type="button" onClick={closeModal} style={{ display: "flex", alignItems: "center", border: "none", background: "transparent", color: colors.mutedText, cursor: "pointer", borderRadius: 6, padding: 4 }}>
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmit} style={{ padding: 20, display: "grid", gap: 14 }}>
              {/* Row 1 */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <label style={{ display: "grid", gap: 5, fontSize: 12, color: colors.mutedText, fontWeight: 600 }}>
                  Supplier name *
                  <input value={formValues.name} onChange={(e) => setFormValues((p) => ({ ...p, name: e.target.value }))} placeholder="e.g. ABC Hardware Ltd." required style={iStyle(colors)} />
                </label>
                <label style={{ display: "grid", gap: 5, fontSize: 12, color: colors.mutedText, fontWeight: 600 }}>
                  Contact person
                  <input value={formValues.contactPerson} onChange={(e) => setFormValues((p) => ({ ...p, contactPerson: e.target.value }))} placeholder="e.g. John Smith" style={iStyle(colors)} />
                </label>
              </div>
              {/* Row 2 */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <label style={{ display: "grid", gap: 5, fontSize: 12, color: colors.mutedText, fontWeight: 600 }}>
                  Phone
                  <input value={formValues.phone} onChange={(e) => setFormValues((p) => ({ ...p, phone: e.target.value }))} placeholder="e.g. +94 77 123 4567" style={iStyle(colors)} />
                </label>
                <label style={{ display: "grid", gap: 5, fontSize: 12, color: colors.mutedText, fontWeight: 600 }}>
                  Email
                  <input type="email" value={formValues.email} onChange={(e) => setFormValues((p) => ({ ...p, email: e.target.value }))} placeholder="e.g. contact@supplier.com" style={iStyle(colors)} />
                </label>
              </div>
              {/* Address */}
              <label style={{ display: "grid", gap: 5, fontSize: 12, color: colors.mutedText, fontWeight: 600 }}>
                Address
                <textarea rows={2} value={formValues.address} onChange={(e) => setFormValues((p) => ({ ...p, address: e.target.value }))} placeholder="Street, City, Province" style={{ ...iStyle(colors), resize: "vertical" }} />
              </label>

              {/* Actions */}
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, paddingTop: 4 }}>
                <button type="button" onClick={closeModal} disabled={saving} style={{ padding: "9px 18px", borderRadius: 10, border: `1px solid ${colors.panelBorder}`, background: "transparent", color: colors.bodyText, fontSize: 13, cursor: "pointer" }}>Cancel</button>
                <button type="submit" disabled={saving} style={{ padding: "9px 20px", borderRadius: 10, border: "none", background: saving ? colors.buttonDisabledBackground : accentBlue, color: "#fff", fontWeight: 700, fontSize: 13, cursor: saving ? "not-allowed" : "pointer" }}>
                  {saving ? "Saving…" : modalMode === "edit" ? "Save changes" : "Create supplier"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default SuppliersPage;
