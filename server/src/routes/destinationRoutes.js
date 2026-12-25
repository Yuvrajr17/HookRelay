
import express from "express";

import {
  createDestination,
  getDestinations
} from "../controllers/destinationController.js";

const router = express.Router();

router.post("/", createDestination);
router.get("/", getDestinations);

export default router;
