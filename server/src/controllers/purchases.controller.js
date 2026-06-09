import Purchase from "../models/Purchase.js";
import InventoryItem from "../models/InventoryItem.js";

const calculateTotal = (items) =>
  items.reduce((sum, item) => sum + item.quantity * item.unitCost, 0);

export const listPurchases = async (_req, res) => {
  const purchases = await Purchase.find()
    .populate("supplier", "name")
    .populate("items.inventoryItem", "sku name")
    .sort({ createdAt: -1 });

  res.json(purchases);
};

export const createPurchase = async (req, res) => {
  const { supplier, items = [], status } = req.body || {};
  if (!items.length) {
    return res.status(400).json({ message: "At least one item is required" });
  }

  const inventoryIds = items.map((item) => item.inventoryItem);
  const inventoryItems = await InventoryItem.find({ _id: { $in: inventoryIds } });

  if (inventoryItems.length !== inventoryIds.length) {
    return res.status(404).json({ message: "One or more inventory items not found" });
  }

  const totalCost = calculateTotal(items);
  const purchase = await Purchase.create({
    supplier,
    items,
    status: status || "received",
    totalCost
  });

  await Promise.all(
    items.map((item) =>
      InventoryItem.findByIdAndUpdate(item.inventoryItem, {
        $inc: { quantityOnHand: item.quantity }
      })
    )
  );

  const populated = await Purchase.findById(purchase._id)
    .populate("supplier", "name")
    .populate("items.inventoryItem", "sku name");

  return res.status(201).json(populated);
};
