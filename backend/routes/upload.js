const express = require("express");
const multer = require("multer");
const fs = require("fs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");

const router = express.Router();
const upload = multer({ dest: "uploads/" });

// ✅ POST /api/upload
router.post("/", upload.single("image"), async (req, res) => {
  try {
    console.log("Upload request headers:", req.headers);

    // 🧠 Step 1: Extract user ID from token instead of req.body
    const authHeader = req.headers.authorization;
    if (!authHeader) {
      return res.status(401).json({ message: "Missing Authorization header" });
    }

    const token = authHeader.split(" ")[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const userId = decoded.id;

    console.log("User ID from token:", userId);

    // 🧠 Step 2: Verify file exists
    if (!req.file) {
      return res.status(400).json({ message: "No image uploaded" });
    }

    const imageUrl = `/uploads/${req.file.filename}`;

    // 🧠 Step 3: Update user profile image
    const updatedUser = await User.findByIdAndUpdate(
      userId,
      { profileImage: imageUrl },
      { new: true }
    );

    if (!updatedUser) {
      return res.status(404).json({ message: "User not found" });
    }

    // ✅ Step 4: Send a full clean user object to frontend
    res.json({
      success: true,
      message: "Profile photo uploaded successfully",
      user: {
        _id: updatedUser._id,
        name: updatedUser.name,
        email: updatedUser.email,
        profileImage: updatedUser.profileImage,
        phone: updatedUser.phone,
        gender: updatedUser.gender,
        age: updatedUser.age,
        address: updatedUser.address,
        businessName: updatedUser.businessName,
      },
    });
  } catch (err) {
    console.error("Upload error:", err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

module.exports = router;
