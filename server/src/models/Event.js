
import mongoose from "mongoose";
import crypto from "node:crypto";

const eventSchema = new mongoose.Schema(
  {
    eventId: {
      type: String,
      unique: true,
      index: true
    },

    destinationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Destination",
      required: true,
      index: true
    },

    eventType: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100
    },

    payload: {
      type: mongoose.Schema.Types.Mixed,
      required: true
    },

    status: {
      type: String,
      enum: [
        "queued",
        "processing",
        "retry_scheduled",
        "delivered",
        "failed",
        "dead_lettered"
      ],
      default: "queued",
      index: true
    },

    attemptsMade: {
      type: Number,
      default: 0,
      min: 0
    },

    maxAttempts: {
      type: Number,
      default: 4,
      min: 1
    },

    nextAttemptAt: {
      type: Date,
      default: Date.now,
      index: true
    },

    idempotencyKey: {
      type: String,
      trim: true,
      maxlength: 150
    },

    leaseExpiresAt: {
      type: Date,
      default: null
    },

    lastError: {
      type: String,
      default: null
    },

    deliveredAt: {
      type: Date,
      default: null
    },

    originalEventId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Event",
      default: null
    },
  },
  {
    timestamps: true
  }
);

// Generate a stable public event ID.
eventSchema.pre("validate", function () {
  if (!this.eventId) {
    this.eventId = `evt_${crypto.randomUUID()}`;
  }
});

eventSchema.index({ status: 1, nextAttemptAt: 1 });

const Event = mongoose.model("Event", eventSchema);

export default Event;
