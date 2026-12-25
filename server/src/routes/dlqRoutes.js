
import express from "express";

import {
  getDeadLetterEvents,
  getDeadLetterAttempts,
  retryDeadLetterEvent
} from "../controllers/dlqController.js";

const router = express.Router();

router.get("/", getDeadLetterEvents);
router.get("/:id/attempts", getDeadLetterAttempts);
router.post("/:id/retry", retryDeadLetterEvent);

export default router;
