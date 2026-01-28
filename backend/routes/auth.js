const express = require("express");
const { signup, verifyEmail, login, getUserProfile, updateProfile, requestPasswordReset, resetPassword, me , deleteAccount} = require("../controllers/authControllers");
const router = express.Router();
const auth = require("../middleware/auth");
const User = require("../models/User");
const transporter = require('../lib/mailer');

// --- Standard Auth Routes ---
router.post("/signup", signup);
router.post("/verify-email", verifyEmail);
router.post("/login", login);
router.get("/me", auth, me);   
router.post("/request-reset", requestPasswordReset);
router.post("/reset-password", resetPassword);
router.delete("/delete-account", auth, deleteAccount);

// GET /api/auth/profile
// Fetches fresh data (including profileImage) for the ClientMenu and Profile screens
router.get("/profile", auth, async (req, res) => {
  try {
    const user = await User.findById(req.userId).select("-password");
    if (!user) return res.status(404).json({ message: "User not found" });
    res.json(user);
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

// Improved Profile Update Route
router.put("/update-profile/:id", auth, async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;

    if (req.userId !== id) {
      return res.status(403).json({ message: "Unauthorized profile update" });
    }

    const updatedUser = await User.findByIdAndUpdate(id, updates, {
      new: true,
      runValidators: true 
    }).select("-password");

    if (!updatedUser) {
      return res.status(404).json({ message: "User not found" });
    }

    res.json({ 
      message: "Profile updated successfully", 
      user: updatedUser 
    });
  } catch (err) {
    console.error("Profile update error:", err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

module.exports = router;