
import mongoose from "mongoose";

const processedEventSchema = new mongoose.Schema(
  {
    destinationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Destination",
      required: true
    },

    eventId: {
      type: String,
      required: true
    },

    payloadHash: {
      type: String,
      required: true
    },

    effectApplied: {
      type: Boolean,
      default: true
    },

    processedAt: {
      type: Date,
      default: Date.now
    }
  },
  {
    timestamps: true
  }
);

// One business operation per destination and event.
processedEventSchema.index(
  { destinationId: 1, eventId: 1 },
  { unique: true }
);

const ProcessedEvent = mongoose.model(
  "ProcessedEvent",
  processedEventSchema
);

export default ProcessedEvent;
