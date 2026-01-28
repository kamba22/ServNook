const express = require("express");
const jwt = require("jsonwebtoken");
const Service = require("../models/Service");
const User = require("../models/User");

const router = express.Router();

// Import the shared logic from your controller
const { getNearbyServices } = require("../controllers/serviceControllers");

// --- HELPER FUNCTION: Read provider from JWT ---
async function getProviderFromToken(req, res) {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        res.status(401).json({ message: "Missing or invalid token format." });
        return null;
    }

    const token = authHeader.split(" ")[1];

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const provider = await User.findById(decoded.id);
        if (!provider) {
            res.status(404).json({ message: "Provider not found" });
            return null;
        }
        if (provider.role !== "provider") {
            res.status(403).json({ message: "Only providers can access this" });
            return null;
        }
        return provider;
    } catch (err) {
        res.status(401).json({ message: "Invalid token" });
        return null;
    }
}

// ==========================================
// 🎯 1. STATIC ROUTES (MUST BE AT THE TOP)
// ==========================================

// GET /api/services/filter & /api/services/nearby
// Both use the controller logic to find providers by distance/gender
router.get("/nearby", getNearbyServices);
router.get("/filter", getNearbyServices);

/**
 * GET /api/services/search
 * Text-based search for client home screen
 */
router.get("/search", async (req, res) => {
    try {
        const q = (req.query.q || "").trim();
        const city = (req.query.city || "").trim();
        if (!q) return res.json({ services: [] });

        const regex = new RegExp(q, "i");
        const filter = {
            isActive: true,
            $or: [
                { title: regex },
                { businessName: regex },
                { category: regex },
                { "options.name": regex },
            ],
        };

        if (city) filter.city = new RegExp(city, "i");

        const services = await Service.find(filter)
            .populate("provider", "name email")
            .limit(50);

        res.json({ services });
    } catch (err) {
        res.status(500).json({ message: "Error searching services" });
    }
});

/**
 * GET /api/services/my
 * List services belonging to the logged-in provider
 */
router.get("/my", async (req, res) => {
    try {
        const provider = await getProviderFromToken(req, res);
        if (!provider) return;

        const services = await Service.find({ provider: provider._id })
            .sort({ createdAt: -1 });

        res.json(services);
    } catch (err) {
        res.status(500).json({ message: "Error loading services" });
    }
});

// ==========================================
// 🎯 2. ACTION & PARAMETER ROUTES (BELOW)
// ==========================================

/**
 * POST /api/services
 * Create a new service (Provider only)
 */
router.post("/", async (req, res) => {
    try {
        const provider = await getProviderFromToken(req, res);
        if (!provider) return;

        const { title, category, description, city, options } = req.body;

        if (!title || !options || !Array.isArray(options) || options.length === 0) {
            return res.status(400).json({ message: "Title and options are required" });
        }

        const cleanedOptions = options
            .filter((opt) => opt.name && opt.price !== undefined)
            .map((opt) => ({
                name: opt.name,
                price: Number(opt.price),
                durationMinutes: opt.durationMinutes ? Number(opt.durationMinutes) : undefined,
            }));

        const service = await Service.create({
            provider: provider._id,
            businessName: provider.businessName || provider.name,
            title,
            category,
            description,
            city,
            options: cleanedOptions,
        });

        res.status(201).json({ service });
    } catch (err) {
        res.status(500).json({ message: "Error creating service" });
    }
});

/**
 * GET /api/services/:id
 * MUST BE BELOW /filter and /search or it will cause CastError
 */
router.get("/:id", async (req, res) => {
    try {
        const service = await Service.findById(req.params.id).populate(
            "provider",
            "name email businessName phone address"
        );
        if (!service) return res.status(404).json({ message: "Service not found" });
        res.json({ service });
    } catch (err) {
        if (err.name === 'CastError') return res.status(400).json({ message: "Invalid ID format" });
        res.status(500).json({ message: "Error loading service" });
    }
});

/**
 * PATCH /api/services/:id
 */
router.patch("/:id", async (req, res) => {
    try {
        const provider = await getProviderFromToken(req, res);
        if (!provider) return;

        const service = await Service.findById(req.params.id);
        if (!service) return res.status(404).json({ message: "Service not found." });

        if (service.provider.toString() !== provider._id.toString()) {
            return res.status(403).json({ message: "Unauthorized" });
        }

        const { title, category, description, city, options } = req.body;
        
        if (options && Array.isArray(options)) {
            service.options = options
                .filter((opt) => opt.name && opt.price !== undefined)
                .map((opt) => ({
                    name: opt.name,
                    price: Number(opt.price),
                    durationMinutes: opt.durationMinutes ? Number(opt.durationMinutes) : undefined,
                }));
        }

        service.title = title || service.title;
        service.category = category || service.category;
        service.description = description || service.description;
        service.city = city || service.city;

        const updatedService = await service.save();
        res.status(200).json({ service: updatedService });
    } catch (err) {
        res.status(500).json({ message: "Error updating service" });
    }
});

/**
 * DELETE /api/services/:id
 */
router.delete("/:id", async (req, res) => {
    try {
        const provider = await getProviderFromToken(req, res);
        if (!provider) return;

        const service = await Service.findById(req.params.id);
        if (!service) return res.status(404).json({ message: "Service not found." });

        if (service.provider.toString() !== provider._id.toString()) {
            return res.status(403).json({ message: "Unauthorized" });
        }

        await Service.findByIdAndDelete(req.params.id);
        res.status(204).send();
    } catch (err) {
        res.status(500).json({ message: "Error deleting service" });
    }
});

module.exports = router;
