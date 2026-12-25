
import express from "express";

import {
  createEvent,
  getEvents,
  getEventById,
  getEventAttempts,
  replayEvent
} from "../controllers/eventController.js";

const router = express.Router();

router.post("/", createEvent);
router.get("/", getEvents);
router.get("/:id", getEventById);
router.get("/:id/attempts", getEventAttempts);
router.post("/:id/replay", replayEvent);

export default router;
