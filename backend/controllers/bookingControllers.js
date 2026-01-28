const Booking = require("../models/Booking");
const User = require("../models/User");

exports.completeBooking = async (req, res) => {
  try {
    const { id } = req.params; // Booking ID from the URL

    // 1. Find the booking
    const booking = await Booking.findById(id);
    if (!booking) return res.status(404).json({ message: "Booking not found" });
    
    // 2. Prevent double-counting earnings
    if (booking.status === "Completed") {
      return res.status(400).json({ message: "This booking is already marked as completed." });
    }

    // 3. Update the booking status
    booking.status = "Completed";
    await booking.save();

    //  THE EARNINGS UPDATE
    // We increment the provider's totalEarnings by the booking price
    await User.findByIdAndUpdate(booking.provider, {
      $inc: { totalEarnings: booking.totalPrice }
    });

    res.json({ 
      message: "Booking completed! Earnings have been updated.",
      newStatus: booking.status 
    });
  } catch (err) {
    console.error("Complete Booking Error:", err);
    res.status(500).json({ message: "Server error updating earnings" });
  }
};