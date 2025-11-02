const Pothole = require('../models/Pothole');

// Get all potholes
exports.getAllPotholes = async (req, res) => {
  try {
    const potholes = await Pothole.find();
    res.status(200).json(potholes);
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
};

// Get single pothole details
exports.getPotholeById = async (req, res) => {
  try {
    const { id } = req.params;
    const pothole = await Pothole.findById(id);
    if (!pothole) return res.status(404).json({ message: "Pothole not found" });
    res.status(200).json(pothole);
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
};

// Update pothole status
exports.updatePotholeStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body; // e.g. "Completed", "Rejected", etc.

    const pothole = await Pothole.findById(id);
    if (!pothole) return res.status(404).json({ message: "Pothole not found" });

    pothole.status = status;
    await pothole.save();

    res.status(200).json({ message: `Pothole status updated to ${status}` });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
};
