
import mongoose from "mongoose";

const deliveryAttemptSchema = new mongoose.Schema(
  {
    eventId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Event",
      required: true,
      index: true
    },

    attemptNumber: {
      type: Number,
      required: true
    },

    trigger: {
      type: String,
      enum: ["automatic", "manual"],
      default: "automatic"
    },

    outcome: {
      type: String,
      enum: ["success", "failure", "timeout"],
      required: true
    },

    statusCode: {
      type: Number,
      default: null
    },

    responseTimeMs: {
      type: Number,
      default: 0
    },

    errorMessage: {
      type: String,
      default: null
    },

    startedAt: {
      type: Date,
      default: Date.now
    },

    completedAt: {
      type: Date,
      default: Date.now
    }
  },
  {
    timestamps: true
  }
);

deliveryAttemptSchema.index(
  { eventId: 1, attemptNumber: 1 },
  { unique: true }
);

const DeliveryAttempt = mongoose.model(
  "DeliveryAttempt",
  deliveryAttemptSchema
);

export default DeliveryAttempt;
