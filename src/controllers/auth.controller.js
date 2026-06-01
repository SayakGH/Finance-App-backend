const authRepo = require("../repository/auth.repo");
const generateToken = require("../utils/generateToken");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
require("dotenv").config();

exports.register = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res
        .status(400)
        .json({ message: "Name, email, and password are required" });
    }

    const existingUser = await authRepo.findUserByEmail(email);
    if (existingUser) {
      return res
        .status(400)
        .json({ message: "User with this email already exists" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const newUser = await authRepo.createUser({
      name,
      email,
      password: hashedPassword,
    });

    const userResponse = { ...newUser };
    delete userResponse.password;

    res.status(201).json({
      message: "User registered successfully",
      token: generateToken(newUser._id, newUser.role),
      user: userResponse,
    });
  } catch (err) {
    console.error("Register error:", err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
};

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res
        .status(400)
        .json({ message: "Email and password are required" });
    }

    const user = await authRepo.findUserByEmail(email);

    if (!user) {
      return res.status(401).json({ message: "Invalid credentials email" });
    }

    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.status(401).json({ message: "Invalid credentials password" });
    }

    const userResponse = { ...user };
    delete userResponse.password;

    res.json({
      message: "Logged in",
      token: generateToken(user._id, user.role),
      user: userResponse,
    });
  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
};

exports.validateToken = async (req, res) => {
  try {
    const header = req.headers.authorization;
    if (!header || !header.startsWith("Bearer ")) {
      return res.status(200).json({ success: false });
    }

    const token = header.split(" ")[1].trim();

    let isRevoked = false;
    try {
      isRevoked = await authRepo.isTokenRevoked(token);
    } catch (revokedErr) {
      console.error("Validate Token revoked-check error:", revokedErr.message);
    }

    if (isRevoked) {
      return res.status(200).json({ success: false });
    }

    jwt.verify(token, process.env.JWT_SECRET);
    return res.status(200).json({ success: true });
  } catch (err) {
    return res.status(200).json({ success: false });
  }
};

exports.logout = async (req, res) => {
  try {
    const header = req.headers.authorization;
    if (!header || !header.startsWith("Bearer ")) {
      return res.status(400).json({ message: "Token is required" });
    }

    const token = header.split(" ")[1];
    await authRepo.revokeToken(token, req.user.userId);

    return res.status(200).json({ message: "Logged out successfully" });
  } catch (err) {
    console.error("Logout error:", err);
    return res
      .status(500)
      .json({ message: "Server error", error: err.message });
  }
};

exports.updateUser = async (req, res) => {
  try {
    const { name } = req.body;
    if (!name || typeof name !== "string" || !name.trim()) {
      return res.status(400).json({ message: "Valid name is required" });
    }

    const updatedUser = await authRepo.updateUserNameById(
      req.user.userId,
      name.trim(),
    );

    if (!updatedUser) {
      return res.status(404).json({ message: "User not found" });
    }

    const userResponse = { ...updatedUser };
    delete userResponse.password;

    return res.status(200).json({
      message: "User updated successfully",
      user: userResponse,
    });
  } catch (err) {
    console.error("Update User error:", err);
    return res
      .status(500)
      .json({ message: "Server error", error: err.message });
  }
};

exports.updatePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        message: "Current password and new password are required",
      });
    }

    if (currentPassword === newPassword) {
      return res
        .status(400)
        .json({ message: "New password must be different from current password" });
    }

    const user = await authRepo.findUserById(req.user.userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const isCurrentPasswordValid = await bcrypt.compare(
      currentPassword,
      user.password,
    );
    if (!isCurrentPasswordValid) {
      return res.status(401).json({ message: "Current password is incorrect" });
    }

    const hashedNewPassword = await bcrypt.hash(newPassword, 10);
    await authRepo.updateUserPasswordById(req.user.userId, hashedNewPassword);

    return res.status(200).json({ message: "Password updated successfully" });
  } catch (err) {
    console.error("Update Password error:", err);
    return res
      .status(500)
      .json({ message: "Server error", error: err.message });
  }
};
