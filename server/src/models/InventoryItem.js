import mongoose from "mongoose";

const inventoryItemSchema = new mongoose.Schema(
  {
    sku: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    category: { type: String },
    unit: { type: String, default: "pcs" },
    quantityOnHand: { type: Number, default: 0 },
    reorderPoint: { type: Number, default: 0 },
    costPrice: { type: Number, default: 0 },
    salePrice: { type: Number, default: 0 },
    location: { type: String }
  },
  { timestamps: true }
);

export default mongoose.model("InventoryItem", inventoryItemSchema);
