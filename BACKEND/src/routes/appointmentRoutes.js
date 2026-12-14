const express = require("express");

const router = express.Router();

const {
    createAppointment,
    getAllAppointments,
    getAppointmentById,
    updateAppointment,
    deleteAppointment
} = require("../controllers/appointmentController");

// CREATE an appointment
router.post("/", createAppointment);

// GET all appointments
router.get("/", getAllAppointments);

// GET an appointment by ID
router.get("/:id", getAppointmentById);

// UPDATE an appointment
router.put("/:id", updateAppointment);

// DELETE an appointment
router.delete("/:id", deleteAppointment);

module.exports = router;
