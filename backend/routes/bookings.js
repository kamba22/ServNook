const express = require('express');
const jwt = require('jsonwebtoken');
const Booking = require('../models/Booking');
const Service = require('../models/Service');
const User = require('../models/User'); 

const router = express.Router();

// Helper to authenticate the client
async function getClientFromToken(req, res) {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        res.status(401).json({ message: "Invalid authorization format" });
        return null;
    }

    const token = authHeader.split(" ")[1];
    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await User.findById(decoded.id);
        if (!user) {
            res.status(404).json({ message: "Client not found" });
            return null;
        }
        if (user.role !== "client" && user.role !== "user") { 
            res.status(403).json({ message: "Only clients can make bookings" });
            return null;
        }
        return user;
    } catch (err) {
        res.status(401).json({ message: "Invalid token" });
        return null;
    }
}

async function getProviderFromToken(req, res) {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        res.status(401).json({ message: "Invalid authorization format" });
        return null;
    }
    const token = authHeader.split(" ")[1];
    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await User.findById(decoded.id);
        if (!user || user.role !== "provider") {
             res.status(403).json({ message: "Unauthorized or not a provider." });
             return null;
        }
        return user;
    } catch (err) {
        res.status(401).json({ message: "Invalid token." });
        return null;
    }
}

/**
 * POST /api/bookings
 */
router.post('/', async (req, res) => {
    try {
        const client = await getClientFromToken(req, res);
        if (!client) return;

        const { serviceId, optionId, startTime, agreedPrice, notes, paymentMethod } = req.body;

        if (!serviceId || !optionId || !startTime || agreedPrice === undefined) {
            return res.status(400).json({ message: "Missing required booking information." });
        }
        
        const service = await Service.findById(serviceId);
        if (!service || service.isActive === false) {
            return res.status(404).json({ message: "Service is not available." });
        }

        const selectedOption = service.options.find((opt) => {
            const dbOptId = opt._id ? opt._id.toString() : null;
            const incomingId = optionId ? optionId.toString() : null;
            if (dbOptId && incomingId && dbOptId === incomingId) return true;
            if (opt.name === incomingId) return true;
            return Number(opt.price) === Number(agreedPrice);
        });

        if (!selectedOption) {
            return res.status(404).json({ message: "Selected service option not found." });
        }

        const booking = new Booking({
            client: client._id,
            service: service._id,
            provider: service.provider, 
            option: selectedOption._id || null,
            optionName: selectedOption.name,
            startTime: new Date(startTime),
            agreedPrice: selectedOption.price, 
            notes: notes || '',
            paymentMethod: paymentMethod || 'cash',
            status: 'requested',
        });

        await booking.save();
        res.status(201).json({ message: "Booking request successfully submitted.", booking });

    } catch (err) {
        console.error('Booking creation error:', err);
        res.status(500).json({ message: 'Server error while creating booking.' });
    }
});

/**
 * GET /api/bookings/my
 * Lists provider's bookings.
 */
router.get("/my", async (req, res) => {
    try {
        const provider = await getProviderFromToken(req, res); 
        if (!provider) return;

        const bookings = await Booking.find({ provider: provider._id })
            .sort({ createdAt: -1 })
            .populate('client', 'name phone email') 
            .populate('service', 'title category options') 
            .exec();

        res.json({ bookings });
    } catch (err) {
        res.status(500).json({ message: "Server error fetching bookings." });
    }
});

/**
 * GET /api/bookings/my-client
 */
router.get("/my-client", async (req, res) => {
    try {
        const client = await getClientFromToken(req, res);
        if (!client) return;

        const bookings = await Booking.find({ client: client._id })
            .sort({ createdAt: -1 })
            .populate('service', 'title category') 
            .exec();

        res.json({ bookings });
    } catch (err) {
        res.status(500).json({ message: "Server error fetching client bookings." });
    }
});

/**
 * GET /api/bookings/count
 */
router.get("/count", async (req, res) => {
    try {
        const provider = await getProviderFromToken(req, res); 
        if (!provider) return;

        const count = await Booking.countDocuments({
            provider: provider._id,
            status: 'requested'
        });

        res.json({ count });
    } catch (err) {
        res.status(500).json({ message: "Server error fetching booking count." });
    }
});

/**
 * PATCH /api/bookings/:id/status
 * Handles Acceptance, Rejection, and Completion + Earnings
 */
router.patch("/:id/status", async (req, res) => {
    try {
        const provider = await getProviderFromToken(req, res);
        if (!provider) return;

        const bookingId = req.params.id;
        const newStatus = req.body.status; 

        const booking = await Booking.findById(bookingId);
        if (!booking) return res.status(404).json({ message: "Booking not found." });

        // Security check
        if (booking.provider.toString() !== provider._id.toString()) {
            return res.status(403).json({ message: "Unauthorized access to this booking." });
        }
        
        //  Check for 'completed' status
        if (newStatus === 'completed' && booking.status !== 'completed') {
            
            //  Use 'agreedPrice' because that is what your POST route saves
            const amountToAdd = Number(booking.agreedPrice);

            if (!isNaN(amountToAdd) && amountToAdd > 0) {
                console.log(`DEBUG: Adding ${amountToAdd} to Provider ${booking.provider}`);
                
                await User.findByIdAndUpdate(booking.provider, {
                    $inc: { totalEarnings: amountToAdd }
                });
            } else {
                console.error("DEBUG: agreedPrice is missing or invalid on this booking record.");
            }
        }

        booking.status = newStatus;
        await booking.save();

        res.status(200).json({ message: `Status updated to ${newStatus}`, booking });

    } catch (err) {
        console.error("Status Update Error:", err);
        res.status(500).json({ message: "Server error updating status." });
    }
});


/**
 * POST /api/bookings/:id/review
 */
router.post('/:id/review', async (req, res) => {
    try {
        const { rating, comment } = req.body;
        const booking = await Booking.findById(req.params.id);

        if (!booking || booking.isReviewed) {
            return res.status(400).json({ message: "Invalid request or already reviewed" });
        }

        booking.review = { rating, comment, createdAt: new Date() };
        booking.isReviewed = true;
        await booking.save();

        const service = await Service.findById(booking.service);
        if (service) {
            const totalScore = (service.rating * service.numReviews) + rating;
            service.numReviews += 1;
            service.rating = totalScore / service.numReviews; 
            await service.save();
        }

        res.status(200).json({ message: "Review submitted!" });
    } catch (err) {
        res.status(500).json({ message: "Error processing review" });
    }
});

module.exports = router;