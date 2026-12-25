
import mongoose from "mongoose";
import Event from "../models/Event.js";
import Destination from "../models/Destination.js";

import DeliveryAttempt from "../models/DeliveryAttempt.js";

export const createEvent = async (req, res) => {
  try {
    const {
      destinationId,
      eventType,
      payload,
      idempotencyKey
    } = req.body;

    // Validate required fields
    if (!destinationId || !eventType || payload === undefined) {
      return res.status(400).json({
        success: false,
        message: "destinationId, eventType and payload are required"
      });
    }

    if (!mongoose.Types.ObjectId.isValid(destinationId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid destination ID"
      });
    }

    if (
      typeof payload !== "object" ||
      payload === null ||
      Array.isArray(payload)
    ) {
      return res.status(400).json({
        success: false,
        message: "Payload must be a JSON object"
      });
    }

    // Verify destination exists and is enabled
    const destination = await Destination.findOne({
      _id: destinationId,
      isEnabled: true
    });

    if (!destination) {
      return res.status(404).json({
        success: false,
        message: "Destination not found or disabled"
      });
    }

    // Create event
    const event = await Event.create({
      destinationId,
      eventType,
      payload,
      idempotencyKey,
      maxAttempts: destination.retryPolicy.maxAttempts
    });

    return res.status(201).json({
      success: true,
      message: "Event queued successfully",
      data: event
    });

  } catch (error) {
    console.error("Create event error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to create event"
    });
  }
};

// Fetch all events
export const getEvents = async (req, res) => {
  try {
    const events = await Event.find()
      .populate("destinationId", "name scenario")
      .sort({ createdAt: -1 })
      .limit(100);

    return res.status(200).json({
      success: true,
      count: events.length,
      data: events
    });

  } catch (error) {
    console.error("Get events error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch events"
    });
  }
};

// Fetch one event by MongoDB ID
export const getEventById = async (req, res) => {
  try {
    const event = await Event.findById(req.params.id)
      .populate("destinationId", "name scenario");

    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event not found"
      });
    }

    return res.status(200).json({
      success: true,
      data: event
    });

  } catch (error) {
    return res.status(400).json({
      success: false,
      message: "Invalid event ID"
    });
  }
};



export const getEventAttempts = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid event ID"
      });
    }

    const attempts = await DeliveryAttempt.find({
      eventId: id
    }).sort({ attemptNumber: 1 });

    return res.status(200).json({
      success: true,
      count: attempts.length,
      data: attempts
    });

  } catch (error) {
    console.error("Fetch attempts error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch delivery attempts"
    });
  }
};



export const replayEvent = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid event ID"
      });
    }

    const originalEvent = await Event.findById(id);

    if (!originalEvent) {
      return res.status(404).json({
        success: false,
        message: "Original event not found"
      });
    }

    const destination = await Destination.findById(
      originalEvent.destinationId
    );

    if (!destination || !destination.isEnabled) {
      return res.status(400).json({
        success: false,
        message: "Destination unavailable or disabled"
      });
    }

    const replayedEvent = await Event.create({
      destinationId: originalEvent.destinationId,
      eventType: originalEvent.eventType,
      payload: originalEvent.payload,
      idempotencyKey: null,
      originalEventId: originalEvent._id,
      maxAttempts: destination.retryPolicy.maxAttempts,
      status: "queued",
      attemptsMade: 0,
      nextAttemptAt: new Date()
    });

    return res.status(201).json({
      success: true,
      message: "Event replayed successfully",
      data: replayedEvent
    });

  } catch (error) {
    console.error("Event replay error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to replay event"
    });
  }
};
