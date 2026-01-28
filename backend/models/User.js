const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    role: {
      type: String,
      enum: ["client", "provider"],
      required: true
    },
    businessName: { type: String },
    phone: { type: String },
    age: { type: Number },
    gender: { type: String, enum: ["Male", "Female"] },
    address: { type: String },

    // Add this field inside your userSchema
totalEarnings: { 
  type: Number, 
  default: 0 
},
    
    //  Updated to GeoJSON format for 2dsphere indexing
    location: {
      type: {
        type: String,
        enum: ['Point'], // Must be 'Point'
        default: 'Point',
      },
      coordinates: {
        type: [Number], // [longitude, latitude]
        default: [0, 0],
      },
    },
    
    isVerified: { type: Boolean, default: false },
    verificationCode: String,
  },
  { timestamps: true }
);

//  Create the index on the GeoJSON field
userSchema.index({ location: "2dsphere" });

module.exports = mongoose.model("User", userSchema);
