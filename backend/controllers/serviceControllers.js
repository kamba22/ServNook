const User = require("../models/User");
const Service = require("../models/Service");

// backend/controllers/serviceControllers.js
exports.getNearbyServices = async (req, res) => {
  try {
    const { lat, lng, km, gender, q } = req.query;
    
    // 1. Build a conditional Provider Query
    let providerQuery = { role: "provider" };

    // Only filter by Gender if it's actually provided and isn't "All"
    if (gender && gender !== "All" && gender !== "undefined") {
      providerQuery.gender = gender;
    }

    // Only filter by Location if BOTH lat and lng exist
    if (lat && lng && lat !== "undefined" && lng !== "undefined") {
      providerQuery.location = {
        $near: {
          $geometry: { 
            type: "Point", 
            coordinates: [parseFloat(lng), parseFloat(lat)] 
          },
          $maxDistance: (parseInt(km) || 10) * 1000 
        }
      };
    }

    // 2. Find matching Providers
    const providers = await User.find(providerQuery).select("_id").lean();
    const providerIds = providers.map(p => p._id);

    // 3. Build the Service Query
    let serviceQuery = { isActive: true };

    //  KEYWORD SEARCH: This is what was "broken" by the filters.
    // If there is a search query 'q', apply it to the service titles/categories.
    if (q && q.trim() !== "") {
      const regex = new RegExp(q, "i");
      serviceQuery.$or = [
        { title: regex },
        { category: regex },
        { businessName: regex }
      ];
    }

    //  Only restrict to specific providers if we actually searched by location/gender
    // Otherwise, show services from ALL providers that match the keyword.
    if (providerIds.length > 0 && (gender || lat)) {
      serviceQuery.provider = { $in: providerIds };
    }

    const services = await Service.find(serviceQuery)
      .populate("provider", "name businessName location gender")
      .lean();

    res.json(services);
  } catch (err) {
    console.error("Search Logic Error:", err.message);
    res.status(500).json({ message: "Search failed", error: err.message });
  }
};