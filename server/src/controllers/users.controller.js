import bcrypt from "bcryptjs";
import User from "../models/User.js";

export const listUsers = async (_req, res) => {
  const users = await User.find({}).select("name email role isActive createdAt");
  res.json({ users });
};

export const updateUser = async (req, res) => {
  const { id } = req.params;
  const { role, isActive, name } = req.body || {};

  const updates = {};
  if (name) updates.name = name;
  if (typeof isActive === "boolean") updates.isActive = isActive;
  if (role) {
    if (!["admin", "user"].includes(role)) {
      return res.status(400).json({ message: "Invalid role" });
    }
    updates.role = role;
  }

  const user = await User.findByIdAndUpdate(id, updates, { new: true }).select(
    "name email role isActive createdAt"
  );

  if (!user) {
    return res.status(404).json({ message: "User not found" });
  }

  return res.json({ user });
};

export const createUser = async (req, res) => {
  const { name, email, role, password } = req.body || {};
  if (!name || !email || !password) {
    return res.status(400).json({ message: "Name, email, and password are required" });
  }

  if (role && !["admin", "user"].includes(role)) {
    return res.status(400).json({ message: "Invalid role" });
  }

  const existing = await User.findOne({ email });
  if (existing) {
    return res.status(409).json({ message: "Email already in use" });
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await User.create({
    name,
    email,
    role: role || "user",
    passwordHash
  });

  return res.status(201).json({
    user: { id: user._id, name: user.name, email: user.email, role: user.role, isActive: user.isActive }
  });
};

export const resetPassword = async (req, res) => {
  const { id } = req.params;
  const { password } = req.body || {};
  if (!password) {
    return res.status(400).json({ message: "Password is required" });
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await User.findByIdAndUpdate(
    id,
    { passwordHash },
    { new: true }
  ).select("name email role isActive createdAt");

  if (!user) {
    return res.status(404).json({ message: "User not found" });
  }

  return res.json({ user });
};

export const changeOwnPassword = async (req, res) => {
  const { currentPassword, newPassword } = req.body || {};
  if (!req.user?.id) {
    return res.status(401).json({ message: "Unauthorized" });
  }
  if (!currentPassword || !newPassword) {
    return res
      .status(400)
      .json({ message: "Current password and new password are required" });
  }

  const user = await User.findById(req.user.id);
  if (!user) {
    return res.status(404).json({ message: "User not found" });
  }

  const match = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!match) {
    return res.status(401).json({ message: "Invalid current password" });
  }

  user.passwordHash = await bcrypt.hash(newPassword, 10);
  await user.save();

  return res.json({ message: "Password updated" });
};
