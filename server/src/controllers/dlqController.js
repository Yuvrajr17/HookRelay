
import mongoose from "mongoose";
import Event from "../models/Event.js";
import DeliveryAttempt from "../models/DeliveryAttempt.js";
import Destination from "../models/Destination.js";

// Get all dead-lettered events
export const getDeadLetterEvents = async (req, res) => {
  try {
    const events = await Event.find({
      status: "dead_lettered"
    })
      .populate("destinationId", "name scenario")
      .sort({ updatedAt: -1 });

    return res.status(200).json({
      success: true,
      count: events.length,
      data: events
    });

  } catch (error) {
    console.error("DLQ fetch error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch dead-lettered events"
    });
  }
};

// Get delivery history of dead-lettered events
export const getDeadLetterAttempts = async (req, res) => {
  try {
    const event = await Event.findOne({
      _id: req.params.id,
      status: "dead_lettered"
    });

    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Dead-lettered event not found"
      });
    }

    const attempts = await DeliveryAttempt.find({
      eventId: event._id
    }).sort({ attemptNumber: 1 });

    return res.status(200).json({
      success: true,
      eventId: event.eventId,
      count: attempts.length,
      data: attempts
    });

  } catch (error) {
    return res.status(400).json({
      success: false,
      message: "Invalid event ID"
    });
  }
};



export const retryDeadLetterEvent = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid event ID"
      });
    }

    const event = await Event.findOne({
      _id: id,
      status: "dead_lettered"
    });

    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Dead-lettered event not found"
      });
    }

    const destination = await Destination.findById(
      event.destinationId
    );

    if (!destination || !destination.isEnabled) {
      return res.status(400).json({
        success: false,
        message: "Destination unavailable or disabled"
      });
    }

    // Preserve previous attempts and give this event
    // one fresh retry cycle.
    event.maxAttempts += destination.retryPolicy.maxAttempts;
    event.status = "queued";
    event.nextAttemptAt = new Date();
    event.leaseExpiresAt = null;
    event.lastError = null;

    await event.save();

    return res.status(200).json({
      success: true,
      message: "Event queued for manual retry",
      data: event
    });

  } catch (error) {
    console.error("Manual retry error:", error);

        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};
