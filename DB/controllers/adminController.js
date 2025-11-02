const Pothole = require("../models/Pothole");

// Get all potholes
exports.getAllPotholes = async (req, res) => {
  try {
    const potholes = await Pothole.find();
    res.status(200).json(potholes);
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
};

// Update pothole status
exports.updateStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body; // "Pending" | "Accepted" | "Rejected" | "Completed"

    const pothole = await Pothole.findById(id);
    if (!pothole) return res.status(404).json({ message: "Pothole not found" });

    pothole.status = status;
    await pothole.save();

    res.status(200).json({ message: `Pothole marked as ${status}` });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
};
