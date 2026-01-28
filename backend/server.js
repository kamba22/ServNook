const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const path = require("path"); // Added for better path handling
require("dotenv").config();

// Route Imports
const authRoutes = require("./routes/auth");
const uploadRoutes = require("./routes/upload");
const serviceRoutes = require("./routes/services");
const bookingRoutes = require("./routes/bookings");
const messageRoutes = require("./routes/messages");

const app = express();

//  Enhanced CORS Configuration
// This prevents "Axios Error" by allowing your mobile device to talk to the server
app.use(cors({
  origin: '*', 
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(express.json());

// Static folder for profile pictures
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

//  API Route Mounting
app.use("/api/auth", authRoutes);
app.use("/api/upload", uploadRoutes);
app.use("/api/services", serviceRoutes);
app.use("/api/bookings", bookingRoutes);
app.use("/api/messages", messageRoutes);

// MongoDB connection
mongoose.connect(process.env.MONGO_URI)
  .then(() => {
    console.log("✅ MongoDB connected");
    
    //  Geospatial Indexing for "Services Near Me"
    // This allows the database to calculate distances for proximity filtering
    mongoose.connection.db.collection('users').createIndex({ "location": "2dsphere" })
      .then(() => console.log("✅ Geospatial index created on Users"))
      .catch(err => console.log("⚠️ Index creation warning:", err.message));
  })
  .catch(err => console.log("❌ MongoDB connection error:", err));

app.get("/", (req, res) => res.send("ServNook API is running..."));

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));