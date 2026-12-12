const express = require("express");
const ContactMessage = require("../models/ContactMessage");

const router = express.Router();

router.post("/contact", async (req, res) => {
  try {
    const { name, email, subject, message } = req.body;
    if (!name || !email || !message) {
      return res.status(400).json({
        success: false,
        message: "Name, email, and message are required."
      });
    }

    const saved = await ContactMessage.create({
      name: String(name).trim(),
      email: String(email).trim(),
      subject: subject ? String(subject).trim() : "FinSight Inquiry",
      message: String(message).trim()
    });

    return res.status(201).json({
      success: true,
      message: "Thank you! Your message has been received by the FinSight team.",
      contactId: saved._id
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
