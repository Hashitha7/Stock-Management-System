import mongoose from "mongoose";

const saleSchema = new mongoose.Schema(
  {
    items: [
      {
        inventoryItem: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "InventoryItem"
        },
        quantity: { type: Number, required: true },
        unitPrice: { type: Number, required: true },
        unitCost: { type: Number, default: 0 }
      }
    ],
    totalPrice: { type: Number, default: 0 },
    issuedTo: { type: String }
  },
  { timestamps: true }
);

export default mongoose.model("Sale", saleSchema);
