
import Destination from "../models/Destination.js";

// Create a destination
export const createDestination = async (req, res) => {
  try {
    const {
      name,
      description,
      scenario,
      failFirstNAttempts,
      retryPolicy
    } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: "Destination name is required"
      });
    }

    const destination = await Destination.create({
      name,
      description,
      scenario,
      failFirstNAttempts,
      retryPolicy
    });

    return res.status(201).json({
      success: true,
      message: "Destination created successfully",
      data: destination
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error.message
    });
  }
};

// Get all destinations
export const getDestinations = async (req, res) => {
  try {
    const destinations = await Destination.find()
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: destinations.length,
      data: destinations
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch destinations"
    });
  }
};
