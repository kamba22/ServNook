// models/Booking.js
const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema({
    // Link to the user who created the booking (the client)
    client: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User', // Assuming your client/user model is named 'User'
        required: true
    },
    // Link to the service being booked
    service: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Service',
        required: true
    },
    // Link to the provider who owns the service (denormalized for easy querying)
    provider: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    // The specific option chosen (e.g., 'Box Braids' or 'Leak Repair')
    option: {
        type: mongoose.Schema.Types.ObjectId,
        required: true
    },
    // The agreed start time of the service (crucial for scheduling)
    startTime: {
        type: Date,
        required: true
    },
    // The agreed price (should be verified against the service model)
    agreedPrice: {
        type: Number,
        required: true
    },
    paymentMthod: {
          type: String,
          enum: ['cash', 'transfer', 'online'],
          default: 'cash'
    },
    // Status of the booking: requested -> accepted/rejected -> completed/cancelled
    status: {
        type: String,
        enum: ['requested', 'accepted', 'rejected', 'completed', 'cancelled'],
        default: 'requested'
    },

    review: {
  rating: { type: Number, min: 1, max: 5 },
  comment: { type: String },
  createdAt: { type: Date, default: Date.now }
},
isReviewed: { type: Boolean, default: false},
    // Optional: client notes or address details (if not stored on the user model)
    notes: {
        type: String,
        trim: true
    }
}, {
    timestamps: true
});

module.exports = mongoose.model('Booking', bookingSchema);