import InventoryItem from "../models/InventoryItem.js";

export const listInventory = async (_req, res) => {
  const items = await InventoryItem.find().sort({ createdAt: -1 });
  res.json(items);
};

export const createInventoryItem = async (req, res) => {
  const { sku, name } = req.body || {};
  if (!sku || !name) {
    return res.status(400).json({ message: "SKU and name are required" });
  }

  const existing = await InventoryItem.findOne({ sku });
  if (existing) {
    return res.status(409).json({ message: "SKU already exists" });
  }

  const item = await InventoryItem.create(req.body);
  return res.status(201).json(item);
};

export const updateInventoryItem = async (req, res) => {
  const { id } = req.params;
  const item = await InventoryItem.findByIdAndUpdate(id, req.body, {
    new: true,
    runValidators: true
  });

  if (!item) {
    return res.status(404).json({ message: "Inventory item not found" });
  }

  return res.json(item);
};

export const deleteInventoryItem = async (req, res) => {
  const { id } = req.params;
  const item = await InventoryItem.findByIdAndDelete(id);
  if (!item) {
    return res.status(404).json({ message: "Inventory item not found" });
  }

  return res.json({ message: "Inventory item deleted" });
};
