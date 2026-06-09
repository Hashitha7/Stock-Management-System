import Supplier from "../models/Supplier.js";

export const listSuppliers = async (_req, res) => {
  const suppliers = await Supplier.find().sort({ createdAt: -1 });
  res.json(suppliers);
};

export const createSupplier = async (req, res) => {
  const { name } = req.body || {};
  if (!name) {
    return res.status(400).json({ message: "Supplier name is required" });
  }

  const supplier = await Supplier.create({
    name,
    contactPerson: req.body.contactPerson,
    phone: req.body.phone,
    email: req.body.email,
    address: req.body.address
  });

  return res.status(201).json(supplier);
};

export const updateSupplier = async (req, res) => {
  const { id } = req.params;
  const { name } = req.body || {};

  if (!name) {
    return res.status(400).json({ message: "Supplier name is required" });
  }

  const supplier = await Supplier.findByIdAndUpdate(
    id,
    {
      name,
      contactPerson: req.body.contactPerson,
      phone: req.body.phone,
      email: req.body.email,
      address: req.body.address
    },
    {
      new: true,
      runValidators: true
    }
  );

  if (!supplier) {
    return res.status(404).json({ message: "Supplier not found" });
  }

  return res.json(supplier);
};

export const deleteSupplier = async (req, res) => {
  const { id } = req.params;
  const supplier = await Supplier.findByIdAndDelete(id);

  if (!supplier) {
    return res.status(404).json({ message: "Supplier not found" });
  }

  return res.json({ message: "Supplier deleted" });
};
