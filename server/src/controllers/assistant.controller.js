import InventoryItem from "../models/InventoryItem.js";
import Purchase from "../models/Purchase.js";
import Sale from "../models/Sale.js";
import Supplier from "../models/Supplier.js";
import { createAssistantCompletion, isAiConfigured } from "../services/aiClient.js";

const DAY_MS = 24 * 60 * 60 * 1000;
const QUESTION_STOP_WORDS = new Set([
  "a",
  "an",
  "and",
  "are",
  "available",
  "can",
  "could",
  "current",
  "currently",
  "do",
  "for",
  "give",
  "have",
  "how",
  "i",
  "in",
  "is",
  "list",
  "many",
  "me",
  "much",
  "of",
  "on",
  "our",
  "please",
  "provide",
  "show",
  "stock",
  "tell",
  "the",
  "there",
  "we",
  "what",
  "which"
]);

const currencyFormatter = new Intl.NumberFormat("en-LK", {
  style: "currency",
  currency: "LKR",
  maximumFractionDigits: 0
});

const numberFormatter = new Intl.NumberFormat("en-LK");

const formatCurrency = (value) => currencyFormatter.format(Number(value || 0));
const formatNumber = (value) => numberFormatter.format(Number(value || 0));

const clampDays = (value) => {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return 30;
  return Math.min(180, Math.max(7, Math.floor(parsed)));
};

const sumQuantity = (items, key) =>
  (items || []).reduce((sum, item) => sum + Number(item?.[key] || 0), 0);

const formatDateTime = (value) =>
  value
    ? new Date(value).toLocaleString("en-LK", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
      })
    : "-";

const normalizeText = (value) =>
  String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

const normalizeToken = (token) => {
  if (!token) return "";
  if (token.length > 4 && token.endsWith("ies")) {
    return `${token.slice(0, -3)}y`;
  }

  if (token.length > 3 && token.endsWith("es")) {
    return token.slice(0, -2);
  }

  if (token.length > 2 && token.endsWith("s")) {
    return token.slice(0, -1);
  }

  return token;
};

const extractSearchTerms = (question) => {
  const terms = normalizeText(question)
    .split(/\s+/)
    .filter(Boolean)
    .map(normalizeToken)
    .filter((term) => term && term.length > 1 && !QUESTION_STOP_WORDS.has(term));

  return [...new Set(terms)];
};

const buildInventorySearchText = (item) =>
  [item.sku, item.name, item.category, item.unit, item.location]
    .map(normalizeText)
    .filter(Boolean)
    .join(" ");

const findRelevantInventoryItems = (inventory, question) => {
  const searchTerms = extractSearchTerms(question);
  if (!searchTerms.length) {
    return [];
  }

  const results = inventory
    .map((item) => {
      const searchable = buildInventorySearchText(item);
      let score = 0;

      for (const term of searchTerms) {
        const exactWordPattern = new RegExp(`(^| )${term}( |$)`);
        if (exactWordPattern.test(searchable)) {
          score += 3;
        } else if (searchable.includes(term)) {
          score += 1;
        }
      }

      return {
        sku: item.sku,
        name: item.name,
        category: item.category || "Uncategorized",
        unit: item.unit || "pcs",
        quantityOnHand: Number(item.quantityOnHand || 0),
        reorderPoint: Number(item.reorderPoint || 0),
        location: item.location || "-",
        score
      };
    })
    .filter((item) => item.score > 0)
    .sort((left, right) => {
      if (right.score !== left.score) {
        return right.score - left.score;
      }

      if (right.quantityOnHand !== left.quantityOnHand) {
        return right.quantityOnHand - left.quantityOnHand;
      }

      return left.name.localeCompare(right.name);
    });

  if (!results.length) {
    return [];
  }

  const strongestScore = results[0].score;
  return results.filter((item) => item.score >= Math.max(2, strongestScore - 2)).slice(0, 10);
};

const analyzeQuestion = (question) => {
  const normalized = normalizeText(question);

  const asksStockCount = /(how many|how much|quantity|count|available|on hand|in stock|stock currently|current stock)/.test(normalized);
  const asksLatestSale = /(last sale|latest sale|most recent sale|recent sale)/.test(normalized);
  const asksPrice = /(price|sold for|unit price|rate|amount)/.test(normalized);
  const asksSales = /sale|sold|revenue|profit|top sell/.test(normalized);
  const asksPurchases = /purchase|supplier|buy|procure|cost/.test(normalized);
  const asksComparison = /compare|versus|vs|difference|between/.test(normalized);
  const asksLowStock = /low stock|stock out|reorder/.test(normalized);

  let primaryDomain = "general";

  if (asksComparison || (asksSales && asksPurchases)) {
    primaryDomain = "comparison";
  } else if (asksLatestSale || asksSales) {
    primaryDomain = "sales";
  } else if (asksPurchases) {
    primaryDomain = "purchases";
  } else if (asksStockCount || asksLowStock) {
    primaryDomain = "inventory";
  }

  return {
    searchTerms: extractSearchTerms(question),
    primaryDomain,
    asksStockCount,
    asksLatestSale,
    asksPrice,
    asksSales,
    asksPurchases,
    asksComparison,
    asksLowStock
  };
};

const buildSaleItemSearchText = (sale, item) =>
  [
    item.inventoryItem?.sku,
    item.inventoryItem?.name,
    item.inventoryItem?.category,
    item.inventoryItem?.unit,
    sale.issuedTo
  ]
    .map(normalizeText)
    .filter(Boolean)
    .join(" ");

const findRelevantSaleMatches = (sales, question) => {
  const searchTerms = extractSearchTerms(question);
  if (!searchTerms.length) {
    return [];
  }

  const matches = [];

  for (const sale of sales) {
    for (const item of sale.items || []) {
      const searchable = buildSaleItemSearchText(sale, item);
      let score = 0;

      for (const term of searchTerms) {
        const exactWordPattern = new RegExp(`(^| )${term}( |$)`);
        if (exactWordPattern.test(searchable)) {
          score += 3;
        } else if (searchable.includes(term)) {
          score += 1;
        }
      }

      if (!score) {
        continue;
      }

      matches.push({
        saleId: String(sale._id),
        saleCreatedAt: sale.createdAt,
        issuedTo: sale.issuedTo || "Counter sale",
        sku: item.inventoryItem?.sku || "-",
        name: item.inventoryItem?.name || "Unknown item",
        category: item.inventoryItem?.category || "Uncategorized",
        quantity: Number(item.quantity || 0),
        unitPrice: Number(item.unitPrice || 0),
        unitCost: Number(item.unitCost || item.inventoryItem?.costPrice || 0),
        score
      });
    }
  }

  matches.sort((left, right) => {
    if (right.score !== left.score) {
      return right.score - left.score;
    }

    return new Date(right.saleCreatedAt) - new Date(left.saleCreatedAt);
  });

  if (!matches.length) {
    return [];
  }

  const strongestScore = matches[0].score;
  return matches.filter((item) => item.score >= Math.max(2, strongestScore - 2)).slice(0, 8);
};

const buildPurchaseItemSearchText = (purchase, item) =>
  [
    item.inventoryItem?.sku,
    item.inventoryItem?.name,
    item.inventoryItem?.category,
    purchase.supplier?.name
  ]
    .map(normalizeText)
    .filter(Boolean)
    .join(" ");

const findRelevantPurchaseMatches = (purchases, question) => {
  const searchTerms = extractSearchTerms(question);
  if (!searchTerms.length) {
    return [];
  }

  const matches = [];

  for (const purchase of purchases) {
    for (const item of purchase.items || []) {
      const searchable = buildPurchaseItemSearchText(purchase, item);
      let score = 0;

      for (const term of searchTerms) {
        const exactWordPattern = new RegExp(`(^| )${term}( |$)`);
        if (exactWordPattern.test(searchable)) {
          score += 3;
        } else if (searchable.includes(term)) {
          score += 1;
        }
      }

      if (!score) {
        continue;
      }

      matches.push({
        purchaseId: String(purchase._id),
        purchaseCreatedAt: purchase.createdAt,
        supplierName: purchase.supplier?.name || "Unknown supplier",
        sku: item.inventoryItem?.sku || "-",
        name: item.inventoryItem?.name || "Unknown item",
        category: item.inventoryItem?.category || "Uncategorized",
        quantity: Number(item.quantity || 0),
        unitCost: Number(item.unitCost || 0),
        score
      });
    }
  }

  matches.sort((left, right) => {
    if (right.score !== left.score) {
      return right.score - left.score;
    }

    return new Date(right.purchaseCreatedAt) - new Date(left.purchaseCreatedAt);
  });

  if (!matches.length) {
    return [];
  }

  const strongestScore = matches[0].score;
  return matches.filter((item) => item.score >= Math.max(2, strongestScore - 2)).slice(0, 8);
};

const isStockCountQuestion = (question) => {
  const normalized = normalizeText(question);
  return /(how many|how much|quantity|count|available|on hand|in stock|stock currently|current stock)/.test(normalized);
};

const formatInventoryMatchesAnswer = (items) => {
  if (!items.length) {
    return "I could not match that item name to the current inventory records.";
  }

  const totalQuantity = items.reduce((sum, item) => sum + Number(item.quantityOnHand || 0), 0);

  if (items.length === 1) {
    const item = items[0];
    return [
      `${item.name} currently has ${formatNumber(item.quantityOnHand)} ${item.unit} in stock.`,
      `SKU: ${item.sku}. Reorder point: ${formatNumber(item.reorderPoint)} ${item.unit}. Location: ${item.location}.`
    ].join("\n\n");
  }

  return [
    `I found ${formatNumber(totalQuantity)} matching units in stock across ${formatNumber(items.length)} matching items.`,
    items
      .map(
        (item) => `- ${item.name} (${item.sku}): ${formatNumber(item.quantityOnHand)} ${item.unit} on hand, reorder at ${formatNumber(item.reorderPoint)}`
      )
      .join("\n")
  ].join("\n\n");
};

const buildAnalyticsSnapshot = ({ inventory, purchases, sales, suppliers, days }) => {
  const now = Date.now();
  const cutoff = new Date(now - (days - 1) * DAY_MS);

  const recentPurchases = purchases.filter(
    (purchase) => new Date(purchase.createdAt) >= cutoff
  );
  const recentSales = sales.filter(
    (sale) => new Date(sale.createdAt) >= cutoff
  );

  const lowStockItems = inventory
    .filter((item) => Number(item.quantityOnHand || 0) <= Number(item.reorderPoint || 0))
    .sort((left, right) => {
      const leftGap = Number(left.quantityOnHand || 0) - Number(left.reorderPoint || 0);
      const rightGap = Number(right.quantityOnHand || 0) - Number(right.reorderPoint || 0);
      return leftGap - rightGap;
    });

  const topSellingMap = new Map();
  const supplierSpendMap = new Map();
  const categoryMap = new Map();

  for (const sale of recentSales) {
    for (const item of sale.items || []) {
      const inventoryItem = item.inventoryItem;
      const itemId = inventoryItem?._id?.toString() || String(item.inventoryItem || "unknown");
      const quantity = Number(item.quantity || 0);
      const revenue = quantity * Number(item.unitPrice || 0);
      const unitCost = Number(item.unitCost ?? inventoryItem?.costPrice ?? 0);
      const cost = quantity * unitCost;
      const existing = topSellingMap.get(itemId) || {
        sku: inventoryItem?.sku || "-",
        name: inventoryItem?.name || "Unknown item",
        quantitySold: 0,
        revenue: 0,
        grossProfit: 0,
        category: inventoryItem?.category || "Uncategorized"
      };

      existing.quantitySold += quantity;
      existing.revenue += revenue;
      existing.grossProfit += revenue - cost;
      topSellingMap.set(itemId, existing);

      const category = inventoryItem?.category || "Uncategorized";
      const categoryExisting = categoryMap.get(category) || {
        category,
        quantitySold: 0,
        revenue: 0
      };
      categoryExisting.quantitySold += quantity;
      categoryExisting.revenue += revenue;
      categoryMap.set(category, categoryExisting);
    }
  }

  for (const purchase of recentPurchases) {
    const supplierId = purchase.supplier?._id?.toString() || "unknown";
    const existing = supplierSpendMap.get(supplierId) || {
      supplierName: purchase.supplier?.name || "Unknown supplier",
      totalCost: 0,
      purchaseCount: 0,
      quantityPurchased: 0
    };

    existing.totalCost += Number(purchase.totalCost || 0);
    existing.purchaseCount += 1;
    existing.quantityPurchased += sumQuantity(purchase.items, "quantity");
    supplierSpendMap.set(supplierId, existing);
  }

  const stockValueRetail = inventory.reduce(
    (sum, item) => sum + Number(item.quantityOnHand || 0) * Number(item.salePrice || 0),
    0
  );
  const stockValueCost = inventory.reduce(
    (sum, item) => sum + Number(item.quantityOnHand || 0) * Number(item.costPrice || 0),
    0
  );
  const salesValue = recentSales.reduce((sum, sale) => sum + Number(sale.totalPrice || 0), 0);
  const purchaseValue = recentPurchases.reduce(
    (sum, purchase) => sum + Number(purchase.totalCost || 0),
    0
  );

  return {
    generatedAt: new Date().toISOString(),
    rangeDays: days,
    totals: {
      inventorySkus: inventory.length,
      inventoryUnits: inventory.reduce((sum, item) => sum + Number(item.quantityOnHand || 0), 0),
      lowStockCount: lowStockItems.length,
      outOfStockCount: inventory.filter((item) => Number(item.quantityOnHand || 0) === 0).length,
      supplierCount: suppliers.length,
      salesCount: recentSales.length,
      salesValue,
      purchaseCount: recentPurchases.length,
      purchaseValue,
      balanceValue: salesValue - purchaseValue,
      stockValueRetail,
      stockValueCost
    },
    lowStockItems: lowStockItems.slice(0, 8).map((item) => ({
      sku: item.sku,
      name: item.name,
      quantityOnHand: Number(item.quantityOnHand || 0),
      reorderPoint: Number(item.reorderPoint || 0),
      category: item.category || "Uncategorized",
      location: item.location || "-"
    })),
    topSellingItems: [...topSellingMap.values()]
      .sort((left, right) => right.revenue - left.revenue)
      .slice(0, 8),
    topSuppliers: [...supplierSpendMap.values()]
      .sort((left, right) => right.totalCost - left.totalCost)
      .slice(0, 6),
    salesByCategory: [...categoryMap.values()]
      .sort((left, right) => right.revenue - left.revenue)
      .slice(0, 6),
    recentSales: recentSales.slice(0, 6).map((sale) => ({
      issuedTo: sale.issuedTo || "Counter sale",
      totalPrice: Number(sale.totalPrice || 0),
      quantity: sumQuantity(sale.items, "quantity"),
      createdAt: sale.createdAt
    })),
    recentPurchases: recentPurchases.slice(0, 6).map((purchase) => ({
      supplierName: purchase.supplier?.name || "Unknown supplier",
      totalCost: Number(purchase.totalCost || 0),
      quantity: sumQuantity(purchase.items, "quantity"),
      createdAt: purchase.createdAt
    }))
  };
};

const buildSnapshotText = (snapshot) => {
  const lines = [
    `Date generated: ${snapshot.generatedAt}`,
    `Reporting window: last ${snapshot.rangeDays} days`,
    `Question analysis: ${JSON.stringify(snapshot.questionAnalysis || {})}`,
    `Inventory SKUs: ${snapshot.totals.inventorySkus}`,
    `Inventory units on hand: ${snapshot.totals.inventoryUnits}`,
    `Low stock items: ${snapshot.totals.lowStockCount}`,
    `Out of stock items: ${snapshot.totals.outOfStockCount}`,
    `Suppliers: ${snapshot.totals.supplierCount}`,
    `Sales count: ${snapshot.totals.salesCount}`,
    `Sales value: ${snapshot.totals.salesValue}`,
    `Purchase count: ${snapshot.totals.purchaseCount}`,
    `Purchase value: ${snapshot.totals.purchaseValue}`,
    `Net balance value: ${snapshot.totals.balanceValue}`,
    `Stock retail value: ${snapshot.totals.stockValueRetail}`,
    `Stock cost value: ${snapshot.totals.stockValueCost}`,
    `Top selling items: ${JSON.stringify(snapshot.topSellingItems)}`,
    `Top suppliers: ${JSON.stringify(snapshot.topSuppliers)}`,
    `Low stock detail: ${JSON.stringify(snapshot.lowStockItems)}`,
    `Relevant inventory matches: ${JSON.stringify(snapshot.relevantInventoryItems || [])}`,
    `Relevant sale matches: ${JSON.stringify(snapshot.relevantSaleMatches || [])}`,
    `Relevant purchase matches: ${JSON.stringify(snapshot.relevantPurchaseMatches || [])}`,
    `Sales by category: ${JSON.stringify(snapshot.salesByCategory)}`,
    `Recent sales: ${JSON.stringify(snapshot.recentSales)}`,
    `Recent purchases: ${JSON.stringify(snapshot.recentPurchases)}`
  ];

  return lines.join("\n");
};

const buildLocalAnswer = ({ question, snapshot }) => {
  const normalized = String(question || "").toLowerCase();
  const questionAnalysis = snapshot.questionAnalysis || {};
  const primaryDomain = questionAnalysis.primaryDomain || "general";
  const lines = [];

  if (primaryDomain === "inventory" || /low stock|stock out|reorder|inventory/.test(normalized)) {
    lines.push(`There are ${formatNumber(snapshot.totals.lowStockCount)} low-stock items and ${formatNumber(snapshot.totals.outOfStockCount)} items already out of stock.`);

    if (snapshot.relevantInventoryItems?.length) {
      lines.push("Inventory matches for this question:");
      lines.push(
        snapshot.relevantInventoryItems
          .slice(0, 5)
          .map(
            (item) => `- ${item.name} (${item.sku}): ${formatNumber(item.quantityOnHand)} ${item.unit} on hand`
          )
          .join("\n")
      );
    }

    if (snapshot.lowStockItems.length) {
      lines.push("The most urgent items right now are:");
      lines.push(
        snapshot.lowStockItems
          .slice(0, 5)
          .map(
            (item) => `- ${item.name} (${item.sku}): ${formatNumber(item.quantityOnHand)} on hand, reorder point ${formatNumber(item.reorderPoint)}`
          )
          .join("\n")
      );
    }
  }

  if (primaryDomain === "sales" || primaryDomain === "comparison" || /sale|revenue|profit|top sell/.test(normalized)) {
    lines.push(`Sales for the last ${snapshot.rangeDays} days total ${formatCurrency(snapshot.totals.salesValue)} across ${formatNumber(snapshot.totals.salesCount)} transactions.`);

    if (snapshot.relevantSaleMatches?.length) {
      lines.push("Relevant sales records for this question:");
      lines.push(
        snapshot.relevantSaleMatches
          .slice(0, 4)
          .map(
            (item) => `- ${item.name} (${item.sku}): sold at ${formatCurrency(item.unitPrice)} on ${item.saleCreatedAtLabel}`
          )
          .join("\n")
      );
    }

    if (snapshot.topSellingItems.length) {
      lines.push("Best-performing items in the current window:");
      lines.push(
        snapshot.topSellingItems
          .slice(0, 5)
          .map(
            (item) => `- ${item.name}: ${formatNumber(item.quantitySold)} units sold, ${formatCurrency(item.revenue)} revenue, ${formatCurrency(item.grossProfit)} gross profit`
          )
          .join("\n")
      );
    }
  }

  if (primaryDomain === "purchases" || primaryDomain === "comparison" || /purchase|supplier|buy|procure/.test(normalized)) {
    lines.push(`Purchases for the last ${snapshot.rangeDays} days total ${formatCurrency(snapshot.totals.purchaseValue)} across ${formatNumber(snapshot.totals.purchaseCount)} records.`);

    if (snapshot.relevantPurchaseMatches?.length) {
      lines.push("Relevant purchase records for this question:");
      lines.push(
        snapshot.relevantPurchaseMatches
          .slice(0, 4)
          .map(
            (item) => `- ${item.name} (${item.sku}): bought at ${formatCurrency(item.unitCost)} on ${item.purchaseCreatedAtLabel} from ${item.supplierName}`
          )
          .join("\n")
      );
    }

    if (snapshot.topSuppliers.length) {
      lines.push("Suppliers with the highest spend in this window:");
      lines.push(
        snapshot.topSuppliers
          .slice(0, 5)
          .map(
            (supplier) => `- ${supplier.supplierName}: ${formatCurrency(supplier.totalCost)} over ${formatNumber(supplier.purchaseCount)} purchases`
          )
          .join("\n")
      );
    }
  }

  if (!lines.length) {
    lines.push(`For the last ${snapshot.rangeDays} days, sales are ${formatCurrency(snapshot.totals.salesValue)} and purchases are ${formatCurrency(snapshot.totals.purchaseValue)}, leaving a net balance of ${formatCurrency(snapshot.totals.balanceValue)}.`);
    lines.push(`Current stock stands at ${formatNumber(snapshot.totals.inventoryUnits)} units across ${formatNumber(snapshot.totals.inventorySkus)} SKUs, with ${formatNumber(snapshot.totals.lowStockCount)} items below reorder level.`);

    if (snapshot.topSellingItems[0]) {
      lines.push(`Top selling item: ${snapshot.topSellingItems[0].name} with ${formatNumber(snapshot.topSellingItems[0].quantitySold)} units sold and ${formatCurrency(snapshot.topSellingItems[0].revenue)} in revenue.`);
    }
  }

  lines.push("This answer is based on live application data. Add AI model settings on the server to enable more flexible natural-language responses.");
  return lines.join("\n\n");
};

export const queryAssistant = async (req, res) => {
  const question = String(req.body?.question || "").trim();
  const days = clampDays(req.body?.days);

  if (!question) {
    return res.status(400).json({ message: "Question is required" });
  }

  const [inventory, purchases, sales, suppliers] = await Promise.all([
    InventoryItem.find().sort({ name: 1 }),
    Purchase.find()
      .populate("supplier", "name")
      .populate("items.inventoryItem", "sku name category costPrice")
      .sort({ createdAt: -1 }),
    Sale.find()
      .populate("items.inventoryItem", "sku name category costPrice")
      .sort({ createdAt: -1 }),
    Supplier.find().sort({ name: 1 })
  ]);

  const snapshot = buildAnalyticsSnapshot({ inventory, purchases, sales, suppliers, days });
  snapshot.questionAnalysis = analyzeQuestion(question);
  snapshot.relevantInventoryItems = findRelevantInventoryItems(inventory, question);
  snapshot.relevantSaleMatches = findRelevantSaleMatches(sales, question).map((match) => ({
    ...match,
    saleCreatedAtLabel: formatDateTime(match.saleCreatedAt)
  }));
  snapshot.relevantPurchaseMatches = findRelevantPurchaseMatches(purchases, question).map((match) => ({
    ...match,
    purchaseCreatedAtLabel: formatDateTime(match.purchaseCreatedAt)
  }));

  let answer = buildLocalAnswer({ question, snapshot });
  let mode = "local";

  if (isAiConfigured()) {
    const systemPrompt = [
      "You are an operations assistant for a hardware store stock management system.",
      "Answer only from the supplied business data.",
      "If the data is insufficient, say so directly.",
      "Keep the answer concise and practical.",
      "Use short paragraphs and flat bullet points when useful.",
      "Do not invent SKUs, customers, suppliers, or values.",
      "Always use the provided data and never assume anything outside of it.",
      "Check the item's unit name when relevant, as it may contain important information like category or variant.",
      "Domain definitions: sales are outgoing customer transactions from Sale records and use unitPrice; purchases are incoming supplier restocking transactions from Purchase records and use unitCost.",
      "Never answer a sales question using purchase prices or purchase totals unless the user explicitly asks for a comparison.",
      "Never answer a purchase question using sales prices or sales totals unless the user explicitly asks for a comparison.",
      "If primaryDomain is sales, prioritize relevantSaleMatches and sales totals.",
      "If primaryDomain is purchases, prioritize relevantPurchaseMatches and purchase totals.",
      "If primaryDomain is inventory, prioritize relevantInventoryItems and stock totals.",
      "If primaryDomain is comparison, compare sales and purchases explicitly and label each side clearly.",
      "If relevant inventory, sale, or purchase matches are provided, prioritize them over generic totals.",
      "For questions about the last or latest sale, look at relevant sale matches and pick the most recent matching saleCreatedAt.",
      "For questions about the last or latest purchase, look at relevant purchase matches and pick the most recent matching purchaseCreatedAt.",
      "For stock count questions, use relevant inventory matches to compute the answer.",
      "For price questions, report the exact unitPrice or unitCost from the matching record when available.",
      "Start with a direct answer sentence, then give 1-3 supporting facts.",
      "If there are multiple plausible matches, say that clearly and list the matched items.",
    ].join(" ");

    const userPrompt = [
      `Question: ${question}`,
      `Primary domain: ${snapshot.questionAnalysis?.primaryDomain || "general"}`,
      `Fallback draft answer: ${answer}`,
      "Business data:",
      buildSnapshotText(snapshot)
    ].join("\n\n");

    try {
      const completion = await createAssistantCompletion({ systemPrompt, userPrompt });
      if (completion?.content) {
        answer = completion.content;
        mode = completion.mode || "ai";
      }
    } catch (error) {
      mode = "local-fallback";
    }
  }

  return res.json({
    answer,
    mode,
    snapshot: {
      generatedAt: snapshot.generatedAt,
      rangeDays: snapshot.rangeDays,
      totals: {
        salesValue: snapshot.totals.salesValue,
        purchaseValue: snapshot.totals.purchaseValue,
        balanceValue: snapshot.totals.balanceValue,
        inventoryUnits: snapshot.totals.inventoryUnits,
        inventorySkus: snapshot.totals.inventorySkus,
        lowStockCount: snapshot.totals.lowStockCount
      },
      topSellingItems: snapshot.topSellingItems.slice(0, 3),
      lowStockItems: snapshot.lowStockItems.slice(0, 3),
      topSuppliers: snapshot.topSuppliers.slice(0, 3),
      relevantInventoryItems: snapshot.relevantInventoryItems.slice(0, 5),
      relevantSaleMatches: snapshot.relevantSaleMatches.slice(0, 5),
      relevantPurchaseMatches: snapshot.relevantPurchaseMatches.slice(0, 5)
    }
  });
};