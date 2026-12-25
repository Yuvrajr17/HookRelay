
import mongoose from "mongoose";

const destinationSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Destination name is required"],
      trim: true,
      minlength: 2,
      maxlength: 100
    },

    description: {
      type: String,
      trim: true,
      maxlength: 300,
      default: ""
    },

    // Behaviour of the simulated webhook receiver
    scenario: {
      type: String,
      enum: [
        "always_success",
        "fail_first_n",
        "always_fail",
        "process_then_timeout"
      ],
      default: "always_success",
      required: true
    },

    // Number of initial failures before succeeding
    failFirstNAttempts: {
      type: Number,
      min: 0,
      max: 20,
      default: 2
    },

    retryPolicy: {
      maxAttempts: {
        type: Number,
        min: 1,
        max: 10,
        default: 4
      },

      baseDelaySeconds: {
        type: Number,
        min: 1,
        max: 300,
        default: 3
      },

      maxDelaySeconds: {
        type: Number,
        min: 1,
        max: 3600,
        default: 30
      }
    },

    isEnabled: {
      type: Boolean,
      default: true
    }
  },
  {
    timestamps: true
  }
);

// Useful when fetching active destinations
destinationSchema.index({ isEnabled: 1, createdAt: -1 });

const Destination = mongoose.model(
  "Destination",
  destinationSchema
);

export default Destination;
