
import Event from "../models/Event.js";
import Destination from "../models/Destination.js";
import DeliveryAttempt from "../models/DeliveryAttempt.js";

import { simulateDelivery } from "../services/receiverSimulator.js";
import { calculateRetryDelay } from "../utils/retryDelay.js";

const LEASE_DURATION_MS = 30000;

const processNextEvent = async () => {
  const now = new Date();

  // Atomically claim one eligible event.
  const event = await Event.findOneAndUpdate(
    {
      nextAttemptAt: { $lte: now },
      $or: [
        { status: { $in: ["queued", "retry_scheduled"] } },
        {
          status: "processing",
          leaseExpiresAt: { $lte: now }
        }
      ]
    },
    {
      $set: {
        status: "processing",
        leaseExpiresAt: new Date(
          now.getTime() + LEASE_DURATION_MS
        )
      }
    },
    {
        returnDocument: "after",
        sort: { nextAttemptAt: 1 }
    }
  );

  if (!event) return;

  try {
    const destination = await Destination.findById(
      event.destinationId
    );

    if (!destination || !destination.isEnabled) {
      throw new Error("Destination unavailable or disabled");
    }

    const startedAt = Date.now();

    const result = await simulateDelivery(destination, {
      ...event.toObject(),
      attemptsMade: event.attemptsMade + 1
    });

    const responseTimeMs = Date.now() - startedAt;
    const attemptNumber = event.attemptsMade + 1;

    await DeliveryAttempt.create({
      eventId: event._id,
      attemptNumber,
      trigger: "automatic",
      outcome: result.outcome,
      statusCode: result.statusCode,
      responseTimeMs,
      errorMessage: result.errorMessage,
      startedAt: new Date(startedAt),
      completedAt: new Date()
    });

    if (result.outcome === "success") {
      await Event.updateOne(
        { _id: event._id, status: "processing" },
        {
          $set: {
            status: "delivered",
            attemptsMade: attemptNumber,
            deliveredAt: new Date(),
            leaseExpiresAt: null,
            lastError: null
          }
        }
      );

      console.log(`Event ${event.eventId} delivered`);
      return;
    }

    const canRetry = attemptNumber < event.maxAttempts;

    if (canRetry) {
      const delay = calculateRetryDelay(
        attemptNumber,
        destination.retryPolicy.baseDelaySeconds,
        destination.retryPolicy.maxDelaySeconds
      );

      await Event.updateOne(
        { _id: event._id, status: "processing" },
        {
          $set: {
            status: "retry_scheduled",
            attemptsMade: attemptNumber,
            nextAttemptAt: new Date(
              Date.now() + delay * 1000
            ),
            leaseExpiresAt: null,
            lastError: result.errorMessage
          }
        }
      );

      console.log(
        `Event ${event.eventId} retry scheduled in ${delay}s`
      );
    } else {
      await Event.updateOne(
        { _id: event._id, status: "processing" },
        {
          $set: {
            status: "dead_lettered",
            attemptsMade: attemptNumber,
            leaseExpiresAt: null,
            lastError: result.errorMessage
          }
        }
      );

      console.log(`Event ${event.eventId} moved to DLQ`);
    }
  } catch (error) {
    console.error(
      `Worker error for ${event.eventId}:`,
      error.message
    );

    await Event.updateOne(
      { _id: event._id, status: "processing" },
      {
        $set: {
          status: "retry_scheduled",
          attemptsMade: event.attemptsMade + 1,
          nextAttemptAt: new Date(Date.now() + 3000),
          leaseExpiresAt: null,
          lastError: error.message
        }
      }
    );
  }
};

const startDeliveryWorker = () => {
  console.log("HookRelay delivery worker started");

  setInterval(async () => {
    try {
      await processNextEvent();
    } catch (error) {
      console.error("Worker polling error:", error.message);
    }
  }, 1000);
};

export default startDeliveryWorker;
