const express = require('express');
const router = express.Router();
const Message = require('../models/Message');
const Booking = require('../models/Booking');
const auth = require('../middleware/auth'); // Adjust based on your auth helper

router.get('/conversations', auth, async (req, res) => {
    try {
        const userId = req.userId;

        // Find bookings involving the user
        const bookings = await Booking.find({
            $or: [{ client: userId }, { provider: userId }]
        }).populate('client provider', 'name');

        const conversationList = await Promise.all(bookings.map(async (b) => {
            // Find the most recent message for this specific booking
            const lastMsg = await Message.findOne({ bookingId: b._id })
                .sort({ createdAt: -1 });

            // If no messages exist yet, don't show it in the inbox
            if (!lastMsg) return null;

            // Safety check: Ensure both parties exist in the database
            if (!b.client || !b.provider) return null;

            const isMeClient = userId.toString() === b.client._id.toString();
            const otherParty = isMeClient ? b.provider : b.client;

            return {
                bookingId: b._id,
                otherPartyName: otherParty ? otherParty.name : "Unknown User",
                lastMessage: lastMsg.text,
                date: lastMsg.createdAt
            };
        }));

        // Filter out nulls and sort by latest date
        const filtered = conversationList
            .filter(c => c !== null)
            .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

        res.json(filtered);
    } catch (err) {
        console.error("INBOX FETCH ERROR:", err);
        res.status(500).json({ message: "Internal server error" });
    }
});

// 1. Send a Message
// POST /api/messages
router.post('/', auth, async (req, res) => {
    try {
        const { bookingId, text } = req.body;
        const senderId = req.userId;

        // 1. Validate Booking exists
        const booking = await Booking.findById(bookingId);
        if (!booking) {
            return res.status(404).json({ message: "Booking not found" });
        }

        // 2. Identify Receiver (If sender is client, receiver is provider, and vice versa)
        // We use .toString() to compare MongoDB ObjectIds safely
        const receiverId = senderId.toString() === booking.client.toString() 
            ? booking.provider 
            : booking.client;

        if (!receiverId) {
            return res.status(400).json({ message: "Receiver not found on this booking" });
        }

        const newMessage = new Message({
            bookingId,
            sender: senderId,
            receiver: receiverId,
            text
        });

        await newMessage.save();
        res.status(201).json(newMessage);
    } catch (err) {
        console.error("SEND ERROR:", err); // Check your terminal for the detailed crash log
        res.status(500).json({ message: "Internal server error" });
    }
});


// This handles GET /api/messages/:bookingId
router.get('/:bookingId', auth, async (req, res) => {
    try {
        const messages = await Message.find({ bookingId: req.params.bookingId })
            .sort({ createdAt: 1 });
        
        // Even if no messages are found, return an empty array [] (200 OK)
        // Do NOT return 404 if the list is just empty
        res.status(200).json(messages);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Server Error" });
    }
});


module.exports = router;