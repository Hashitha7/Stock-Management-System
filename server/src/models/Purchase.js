import mongoose from "mongoose";

const purchaseSchema = new mongoose.Schema(
  {
    supplier: { type: mongoose.Schema.Types.ObjectId, ref: "Supplier" },
    items: [
      {
        inventoryItem: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "InventoryItem"
        },
        quantity: { type: Number, required: true },
        unitCost: { type: Number, required: true }
      }
    ],
    totalCost: { type: Number, default: 0 },
    status: { type: String, default: "received" }
  },
  { timestamps: true }
);

export default mongoose.model("Purchase", purchaseSchema);
