
const express = require("express");

const router = express.Router();

const {
    createAppointment,
    getAllAppointments,
    getAppointmentById,
    updateAppointment,
    deleteAppointment
} = require("../controllers/appointmentController");

const {
    protect,
    authorizeRoles
} = require("../middleware/authMiddleware");

// All appointment routes require authentication
router.use(protect);

// CREATE an appointment
router.post(
    "/",
    authorizeRoles("admin", "doctor", "receptionist", "patient"),
    createAppointment
);

// GET all appointments
router.get(
    "/",
    authorizeRoles("admin", "doctor", "receptionist", "patient"),
    getAllAppointments
);

// GET an appointment by ID
router.get(
    "/:id",
    authorizeRoles("admin", "doctor", "receptionist", "patient"),
    getAppointmentById
);

// UPDATE an appointment
router.put(
    "/:id",
    authorizeRoles("admin", "doctor", "receptionist"),
    updateAppointment
);

// DELETE an appointment
router.delete(
    "/:id",
    authorizeRoles("admin", "receptionist"),
    deleteAppointment
);

module.exports = router;
