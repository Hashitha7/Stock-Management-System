import InventoryItem from "../models/InventoryItem.js";

export const listLowStockAlerts = async (_req, res) => {
  const items = await InventoryItem.find({
    $expr: { $lte: ["$quantityOnHand", "$reorderPoint"] }
  }).sort({ quantityOnHand: 1 });

  res.json(items);
};
