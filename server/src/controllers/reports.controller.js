import InventoryItem from "../models/InventoryItem.js";
import Purchase from "../models/Purchase.js";
import Sale from "../models/Sale.js";

const DAY_MS = 24 * 60 * 60 * 1000;
const MAX_RANGE_DAYS = 366;

const pad2 = (value) => String(value).padStart(2, "0");

const clampDays = (value) => {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return 30;
  return Math.min(365, Math.max(7, Math.floor(parsed)));
};

const toDayKey = (value) => {
  const date = new Date(value);
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
};

const startOfDay = (value) => {
  const date = new Date(value);
  date.setHours(0, 0, 0, 0);
  return date;
};

const endOfDay = (value) => {
  const date = new Date(value);
  date.setHours(23, 59, 59, 999);
  return date;
};

const parseReportRange = (query) => {
  const hasCustomRange = Boolean(query.startDate && query.endDate);

  if (hasCustomRange) {
    const startDate = startOfDay(query.startDate);
    const endDate = endOfDay(query.endDate);

    if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
      const error = new Error("Invalid custom date range");
      error.status = 400;
      throw error;
    }

    if (startDate > endDate) {
      const error = new Error("Start date must be before end date");
      error.status = 400;
      throw error;
    }

    const days = Math.floor((endDate.getTime() - startDate.getTime()) / DAY_MS) + 1;
    if (days > MAX_RANGE_DAYS) {
      const error = new Error("Custom date range cannot exceed 366 days");
      error.status = 400;
      throw error;
    }

    return {
      mode: "custom",
      days,
      startDate,
      endDate,
      label: `${startDate.toLocaleDateString("en-LK")} - ${endDate.toLocaleDateString("en-LK")}`
    };
  }

  const days = clampDays(query.days);
  const endDate = endOfDay(new Date());
  const startDate = startOfDay(new Date(endDate.getTime() - (days - 1) * DAY_MS));

  return {
    mode: "preset",
    days,
    startDate,
    endDate,
    label: `Last ${days} days`
  };
};

const buildTrendBuckets = (startDate, days) => {
  const start = startOfDay(startDate);

  return Array.from({ length: days }, (_, index) => {
    const date = new Date(start.getTime() + index * DAY_MS);
    return {
      date: toDayKey(date),
      label: date.toLocaleDateString("en-LK", {
        day: "2-digit",
        month: "short"
      }),
      salesValue: 0,
      purchaseValue: 0,
      salesCount: 0,
      purchaseCount: 0
    };
  });
};

const sumQuantity = (items, key) =>
  items.reduce((sum, item) => sum + Number(item?.[key] || 0), 0);

const accumulateQuantityByUnit = (items, getUnit) => {
  const quantityByUnit = new Map();

  for (const item of items || []) {
    const quantity = Number(item?.quantity || 0);
    if (!quantity) continue;

    const rawUnit = getUnit?.(item);
    const unit = String(rawUnit || "units").trim() || "units";
    quantityByUnit.set(unit, (quantityByUnit.get(unit) || 0) + quantity);
  }

  return quantityByUnit;
};

const mergeQuantityByUnit = (target, source) => {
  for (const [unit, quantity] of source.entries()) {
    target.set(unit, (target.get(unit) || 0) + Number(quantity || 0));
  }
};

const toUnitQuantityArray = (quantityByUnit) =>
  [...quantityByUnit.entries()]
    .sort((left, right) => left[0].localeCompare(right[0]))
    .map(([unit, quantity]) => ({ unit, quantity }));

const formatQuantity = (value) => {
  const numeric = Number(value || 0);
  if (Number.isInteger(numeric)) return String(numeric);
  return numeric.toFixed(2).replace(/\.0+$/, "").replace(/(\.\d*[1-9])0+$/, "$1");
};

const formatUnitQuantity = (quantityByUnit) => {
  if (!quantityByUnit.length) return "0";
  return quantityByUnit
    .map((entry) => `${formatQuantity(entry.quantity)} ${entry.unit}`)
    .join(" + ");
};

export const getOperationalReport = async (req, res) => {
  let range;
  try {
    range = parseReportRange(req.query);
  } catch (error) {
    return res.status(error.status || 400).json({
      message: error.message || "Invalid report date range"
    });
  }

  const [inventory, purchases, sales] = await Promise.all([
    InventoryItem.find().sort({ name: 1 }),
    Purchase.find({ createdAt: { $gte: range.startDate, $lte: range.endDate } })
      .populate("supplier", "name")
      .populate("items.inventoryItem", "sku name unit")
      .sort({ createdAt: -1 }),
    Sale.find({ createdAt: { $gte: range.startDate, $lte: range.endDate } })
      .populate("items.inventoryItem", "sku name costPrice category unit")
      .sort({ createdAt: -1 })
  ]);

  const totals = {
    inventoryUnits: inventory.reduce(
      (sum, item) => sum + Number(item.quantityOnHand || 0),
      0
    ),
    inventorySkus: inventory.length,
    purchaseCount: purchases.length,
    purchaseValue: purchases.reduce(
      (sum, purchase) => sum + Number(purchase.totalCost || 0),
      0
    ),
    salesCount: sales.length,
    salesValue: sales.reduce(
      (sum, sale) => sum + Number(sale.totalPrice || 0),
      0
    )
  };

  const trends = buildTrendBuckets(range.startDate, range.days);
  const trendIndex = new Map(trends.map((entry) => [entry.date, entry]));

  for (const purchase of purchases) {
    const bucket = trendIndex.get(toDayKey(purchase.createdAt));
    if (!bucket) continue;
    bucket.purchaseCount += 1;
    bucket.purchaseValue += Number(purchase.totalCost || 0);
  }

  for (const sale of sales) {
    const bucket = trendIndex.get(toDayKey(sale.createdAt));
    if (!bucket) continue;
    bucket.salesCount += 1;
    bucket.salesValue += Number(sale.totalPrice || 0);
  }

  const topSellingMap = new Map();
  const profitByItemMap = new Map();
  for (const sale of sales) {
    for (const item of sale.items || []) {
      const inventoryItem = item.inventoryItem;
      const itemId = inventoryItem?._id?.toString() || item.inventoryItem?.toString() || "unknown";
      const quantity = Number(item.quantity || 0);
      const revenue = quantity * Number(item.unitPrice || 0);
      const unitCost = Number(item.unitCost ?? (inventoryItem?.costPrice || 0));
      const cost = quantity * unitCost;

      const existing = topSellingMap.get(itemId) || {
        inventoryItemId: itemId,
        sku: inventoryItem?.sku || "—",
        name: inventoryItem?.name || "Unknown item",
        quantitySold: 0,
        revenue: 0,
        grossProfit: 0
      };

      existing.quantitySold += quantity;
      existing.revenue += revenue;
      existing.grossProfit += revenue - cost;
      topSellingMap.set(itemId, existing);

      const profitExisting = profitByItemMap.get(itemId) || {
        inventoryItemId: itemId,
        sku: inventoryItem?.sku || "—",
        name: inventoryItem?.name || "Unknown item",
        category: inventoryItem?.category || "Uncategorized",
        quantitySold: 0,
        revenue: 0,
        cost: 0,
        grossProfit: 0,
        unit: inventoryItem?.unit || "pcs"
      };

      profitExisting.quantitySold += quantity;
      profitExisting.revenue += revenue;
      profitExisting.cost += cost;
      profitExisting.grossProfit += revenue - cost;
      profitByItemMap.set(itemId, profitExisting);
    }
  }

  const topSellingItems = [...topSellingMap.values()]
    .sort((left, right) => {
      if (right.quantitySold !== left.quantitySold) {
        return right.quantitySold - left.quantitySold;
      }
      return right.revenue - left.revenue;
    })
    .slice(0, 8);

  const profitByItemAll = [...profitByItemMap.values()]
    .map((item) => ({
      ...item,
      marginPct: item.revenue > 0 ? (item.grossProfit / item.revenue) * 100 : 0
    }));

  const profitByItem = profitByItemAll
    .sort((left, right) => right.grossProfit - left.grossProfit)
    .slice(0, 10);

  const supplierMap = new Map();
  for (const purchase of purchases) {
    const supplierId = purchase.supplier?._id?.toString() || "unknown";
    const existing = supplierMap.get(supplierId) || {
      supplierId,
      supplierName: purchase.supplier?.name || "Unknown supplier",
      purchaseCount: 0,
      quantityPurchased: null,
      quantityPurchasedByUnit: [],
      quantityPurchasedDisplay: "0",
      _quantityByUnit: new Map(),
      totalCost: 0,
      lastPurchaseAt: purchase.createdAt
    };

    const purchaseQuantityByUnit = accumulateQuantityByUnit(
      purchase.items,
      (item) => item?.inventoryItem?.unit
    );
    mergeQuantityByUnit(existing._quantityByUnit, purchaseQuantityByUnit);

    const quantityPurchasedByUnit = toUnitQuantityArray(existing._quantityByUnit);
    existing.quantityPurchasedByUnit = quantityPurchasedByUnit;
    existing.quantityPurchased =
      quantityPurchasedByUnit.length === 1 ? quantityPurchasedByUnit[0].quantity : null;
    existing.quantityPurchasedDisplay = formatUnitQuantity(quantityPurchasedByUnit);

    existing.purchaseCount += 1;
    existing.totalCost += Number(purchase.totalCost || 0);
    if (new Date(purchase.createdAt) > new Date(existing.lastPurchaseAt)) {
      existing.lastPurchaseAt = purchase.createdAt;
    }
    supplierMap.set(supplierId, existing);
  }

  const supplierBreakdown = [...supplierMap.values()]
    .map(({ _quantityByUnit, ...supplier }) => supplier)
    .sort((left, right) => right.totalCost - left.totalCost)
    .slice(0, 10);

  const grossProfitValue = profitByItemAll.reduce(
    (sum, item) => sum + Number(item.grossProfit || 0),
    0
  );
  const grossCostValue = profitByItemAll.reduce(
    (sum, item) => sum + Number(item.cost || 0),
    0
  );
  const grossRevenueValue = profitByItemAll.reduce(
    (sum, item) => sum + Number(item.revenue || 0),
    0
  );

  const recentSales = sales.slice(0, 10).map((sale) => {
    const quantityByUnit = toUnitQuantityArray(
      accumulateQuantityByUnit(sale.items, (item) => item?.inventoryItem?.unit)
    );

    return {
      id: sale._id,
      issuedTo: sale.issuedTo || "Counter sale",
      itemCount: sale.items?.length || 0,
      quantity: quantityByUnit.length === 1 ? quantityByUnit[0].quantity : null,
      quantityByUnit,
      quantityDisplay: formatUnitQuantity(quantityByUnit),
      totalPrice: Number(sale.totalPrice || 0),
      createdAt: sale.createdAt
    };
  });

  const recentActivity = [
    ...sales.map((sale) => {
      const quantityByUnit = toUnitQuantityArray(
        accumulateQuantityByUnit(sale.items, (item) => item?.inventoryItem?.unit)
      );

      return {
        id: sale._id,
        type: "sale",
        label: sale.issuedTo || "Counter sale",
        secondaryLabel: `${sale.items?.length || 0} item${sale.items?.length === 1 ? "" : "s"}`,
        total: Number(sale.totalPrice || 0),
        quantity: quantityByUnit.length === 1 ? quantityByUnit[0].quantity : null,
        quantityByUnit,
        quantityDisplay: formatUnitQuantity(quantityByUnit),
        createdAt: sale.createdAt
      };
    }),
    ...purchases.map((purchase) => {
      const quantityByUnit = toUnitQuantityArray(
        accumulateQuantityByUnit(purchase.items, (item) => item?.inventoryItem?.unit)
      );

      return {
        id: purchase._id,
        type: "purchase",
        label: purchase.supplier?.name || "Unknown supplier",
        secondaryLabel: `${purchase.items?.length || 0} item${purchase.items?.length === 1 ? "" : "s"}`,
        total: Number(purchase.totalCost || 0),
        quantity: quantityByUnit.length === 1 ? quantityByUnit[0].quantity : null,
        quantityByUnit,
        quantityDisplay: formatUnitQuantity(quantityByUnit),
        createdAt: purchase.createdAt
      };
    })
  ]
    .sort((left, right) => new Date(right.createdAt) - new Date(left.createdAt))
    .slice(0, 10);

  res.json({
    generatedAt: new Date().toISOString(),
    range: {
      mode: range.mode,
      label: range.label,
      days: range.days,
      startDate: range.startDate.toISOString(),
      endDate: range.endDate.toISOString()
    },
    totals: {
      ...totals,
      balanceValue: totals.salesValue - totals.purchaseValue,
      grossRevenueValue,
      grossCostValue,
      grossProfitValue,
      grossMarginPct: grossRevenueValue > 0 ? (grossProfitValue / grossRevenueValue) * 100 : 0
    },
    trends,
    topSellingItems,
    recentActivity,
    recentSales,
    supplierBreakdown,
    profitByItem
  });
};

export const getStockReport = async (_req, res) => {
  const inventory = await InventoryItem.find().sort({ name: 1 });

  const lowStockItems = inventory
    .filter(
      (item) => Number(item.quantityOnHand || 0) <= Number(item.reorderPoint || 0)
    )
    .sort((left, right) => {
      const leftGap = Number(left.quantityOnHand || 0) - Number(left.reorderPoint || 0);
      const rightGap = Number(right.quantityOnHand || 0) - Number(right.reorderPoint || 0);
      return leftGap - rightGap;
    });

  const categoryMap = new Map();
  for (const item of inventory) {
    const category = item.category?.trim() || "Uncategorized";
    const existing = categoryMap.get(category) || {
      category,
      itemCount: 0,
      units: 0,
      costValue: 0,
      retailValue: 0,
      lowStockCount: 0
    };

    const quantityOnHand = Number(item.quantityOnHand || 0);
    const costValue = quantityOnHand * Number(item.costPrice || 0);
    const retailValue = quantityOnHand * Number(item.salePrice || 0);
    const isLowStock = quantityOnHand <= Number(item.reorderPoint || 0);

    existing.itemCount += 1;
    existing.units += quantityOnHand;
    existing.costValue += costValue;
    existing.retailValue += retailValue;
    existing.lowStockCount += isLowStock ? 1 : 0;
    categoryMap.set(category, existing);
  }

  const topValueItems = inventory
    .map((item) => {
      const quantityOnHand = Number(item.quantityOnHand || 0);
      return {
        _id: item._id,
        sku: item.sku,
        name: item.name,
        category: item.category || "Uncategorized",
        quantityOnHand,
        unit: item.unit || "pcs",
        costValue: quantityOnHand * Number(item.costPrice || 0),
        retailValue: quantityOnHand * Number(item.salePrice || 0)
      };
    })
    .sort((left, right) => right.retailValue - left.retailValue)
    .slice(0, 8);

  const totalUnits = inventory.reduce(
    (sum, item) => sum + Number(item.quantityOnHand || 0),
    0
  );
  const stockValueCost = inventory.reduce(
    (sum, item) => sum + Number(item.quantityOnHand || 0) * Number(item.costPrice || 0),
    0
  );
  const stockValueRetail = inventory.reduce(
    (sum, item) => sum + Number(item.quantityOnHand || 0) * Number(item.salePrice || 0),
    0
  );

  res.json({
    generatedAt: new Date().toISOString(),
    summary: {
      totalSkus: inventory.length,
      totalUnits,
      lowStockCount: lowStockItems.length,
      outOfStockCount: inventory.filter((item) => Number(item.quantityOnHand || 0) === 0).length,
      stockValueCost,
      stockValueRetail
    },
    categoryBreakdown: [...categoryMap.values()].sort(
      (left, right) => right.retailValue - left.retailValue
    ),
    lowStockItems: lowStockItems.map((item) => ({
      _id: item._id,
      sku: item.sku,
      name: item.name,
      category: item.category || "Uncategorized",
      quantityOnHand: Number(item.quantityOnHand || 0),
      reorderPoint: Number(item.reorderPoint || 0),
      location: item.location || "—",
      unit: item.unit || "pcs",
      costPrice: Number(item.costPrice || 0),
      salePrice: Number(item.salePrice || 0)
    })),
    topValueItems
  });
};
