const mongoose = require("mongoose");

const optionSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },      // e.g. "Box braids"
    price: { type: Number, required: true },     // e.g. 15000
    durationMinutes: { type: Number },           // optional
  },
  { _id: true }
);

const serviceSchema = new mongoose.Schema(
  {
    provider: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    businessName: { type: String },              // copy from provider for easy search
    title: { type: String, required: true },     // e.g. "Hair braiding"
    category: { type: String },                  // e.g. "Hair", "Plumbing"
    description: { type: String },
    options: [optionSchema],                     // list of sub-services (box braids, cornrows…)
    tags: [String],                              // keyword tags
    rating: { type: Number, default: 0 },
    reviewCount: { type: Number, default: 0 },
    city: { type: String },
    isActive: { type: Boolean, default: true },
    rating: { type: Number, default: 0 },
numReviews: { type: Number, default: 0 }, 
  },

  { timestamps: true }
);

module.exports = mongoose.model("Service", serviceSchema);
