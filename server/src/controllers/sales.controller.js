import Sale from "../models/Sale.js";
import InventoryItem from "../models/InventoryItem.js";

const calculateTotal = (items) =>
  items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0);

export const listSales = async (_req, res) => {
  const sales = await Sale.find()
    .populate("items.inventoryItem", "sku name")
    .sort({ createdAt: -1 });

  res.json(sales);
};

export const createSale = async (req, res) => {
  const { items = [], issuedTo } = req.body || {};
  if (!items.length) {
    return res.status(400).json({ message: "At least one item is required" });
  }

  const inventoryIds = items.map((item) => item.inventoryItem);
  const inventoryItems = await InventoryItem.find({ _id: { $in: inventoryIds } });

  if (inventoryItems.length !== inventoryIds.length) {
    return res.status(404).json({ message: "One or more inventory items not found" });
  }

  for (const item of items) {
    const inventoryItem = inventoryItems.find(
      (entry) => entry._id.toString() === item.inventoryItem
    );
    if (inventoryItem && inventoryItem.quantityOnHand < item.quantity) {
      return res.status(400).json({
        message: `Insufficient stock for ${inventoryItem.name}`
      });
    }
  }

  const saleItems = items.map((item) => {
    const inventoryItem = inventoryItems.find(
      (entry) => entry._id.toString() === item.inventoryItem
    );

    return {
      inventoryItem: item.inventoryItem,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      unitCost: Number(inventoryItem?.costPrice || 0)
    };
  });

  const totalPrice = calculateTotal(saleItems);
  const sale = await Sale.create({ items: saleItems, issuedTo, totalPrice });

  await Promise.all(
    items.map((item) =>
      InventoryItem.findByIdAndUpdate(item.inventoryItem, {
        $inc: { quantityOnHand: -item.quantity }
      })
    )
  );

  const populated = await Sale.findById(sale._id)
    .populate("items.inventoryItem", "sku name");

  return res.status(201).json(populated);
};
