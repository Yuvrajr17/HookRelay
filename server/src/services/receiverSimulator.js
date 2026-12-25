
import crypto from "node:crypto";
import ProcessedEvent from "../models/ProcessedEvent.js";

const createPayloadHash = (payload) => {
  return crypto
    .createHash("sha256")
    .update(JSON.stringify(payload))
    .digest("hex");
};

export const simulateDelivery = async (destination, event) => {
  const scenario = destination.scenario;

  switch (scenario) {
    case "always_success":
      return {
        outcome: "success",
        statusCode: 200,
        errorMessage: null,
        duplicateDetected: false
      };

    case "always_fail":
      return {
        outcome: "failure",
        statusCode: 500,
        errorMessage: "Simulated receiver failure",
        duplicateDetected: false
      };

    case "fail_first_n":
      if (
        event.attemptsMade <= destination.failFirstNAttempts
      ) {
        return {
          outcome: "failure",
          statusCode: 503,
          errorMessage: "Temporary receiver unavailable",
          duplicateDetected: false
        };
      }

      return {
        outcome: "success",
        statusCode: 200,
        errorMessage: null,
        duplicateDetected: false
      };

    case "process_then_timeout": {
      const payloadHash = createPayloadHash(event.payload);

      try {
        // Atomically register the business operation.
        await ProcessedEvent.create({
          destinationId: destination._id,
          eventId: event.eventId,
          payloadHash,
          effectApplied: true
        });

        // First delivery: operation applied,
        // but acknowledgement is lost.
        return {
          outcome: "timeout",
          statusCode: null,
          errorMessage: "Receiver processed event but acknowledgement was lost",
          duplicateDetected: false
        };

      } catch (error) {
        if (error.code === 11000) {
          // Unique index detected an already processed event.
          return {
            outcome: "success",
            statusCode: 200,
            errorMessage: null,
            duplicateDetected: true
          };
        }

        throw error;
      }
    }

    default:
      return {
        outcome: "failure",
        statusCode: 500,
        errorMessage: "Unknown receiver scenario",
        duplicateDetected: false
      };
  }
};
