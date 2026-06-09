import dotenv from "dotenv";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import User from "./models/User.js";
import InventoryItem from "./models/InventoryItem.js";
import Supplier from "./models/Supplier.js";

dotenv.config();

const seed = async () => {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error("MONGODB_URI is not set");
  }

  await mongoose.connect(uri);

  await Promise.all([
    User.deleteMany({}),
    InventoryItem.deleteMany({}),
    Supplier.deleteMany({})
  ]);

  const passwordHash = await bcrypt.hash("12345", 10);

  await User.create([
    {
      name: "Admin User",
      email: "admin@hardware.local",
      passwordHash,
      role: "admin"
    },
    {
      name: "Standard User",
      email: "user@hardware.local",
      passwordHash,
      role: "user"
    }
  ]);

  const [supplier] = await Supplier.create([
    {
      name: "Ace Supplies",
      contactPerson: "Sam Rivera",
      phone: "+1-555-0100",
      email: "sam@acesupplies.local",
      address: "123 Industrial Ave"
    }
  ]);

  await InventoryItem.create([
    {
      sku: "HAMMER-16OZ",
      name: "Hammer 16oz",
      category: "Tools",
      unit: "pcs",
      quantityOnHand: 45,
      reorderPoint: 10,
      costPrice: 8.5,
      salePrice: 14.99,
      location: "Aisle 1"
    },
    {
      sku: "NAILS-2IN",
      name: "Nails 2 inch",
      category: "Fasteners",
      unit: "box",
      quantityOnHand: 12,
      reorderPoint: 5,
      costPrice: 3.25,
      salePrice: 6.5,
      location: "Aisle 3"
    },
    {
      sku: "PAINT-WHITE-1G",
      name: "Paint White 1 Gallon",
      category: "Paint",
      unit: "can",
      quantityOnHand: 8,
      reorderPoint: 6,
      costPrice: 12.0,
      salePrice: 22.0,
      location: "Aisle 5"
    }
  ]);

  console.log("Seed complete. Demo users: admin@hardware.local / user@hardware.local (password: 12345)");
  await mongoose.disconnect();
};

seed().catch((error) => {
  console.error("Seed failed", error);
  process.exit(1);
});
