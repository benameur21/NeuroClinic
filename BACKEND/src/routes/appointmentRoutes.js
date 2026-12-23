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
// Only admins and receptionists can create appointments
router.post(
    "/",
    authorizeRoles("admin", "receptionist"),
    createAppointment
);

// GET all appointments
// Doctors can view their assigned appointments
router.get(
    "/",
    authorizeRoles("admin", "doctor", "receptionist", "patient"),
    getAllAppointments
);

// GET appointment details
// Doctors can view appointment details
router.get(
    "/:id",
    authorizeRoles("admin", "doctor", "receptionist", "patient"),
    getAppointmentById
);

// UPDATE an appointment
// Only admins and receptionists can update appointments
router.put(
    "/:id",
    authorizeRoles("admin", "receptionist"),
    updateAppointment
);

// DELETE an appointment
// Only admins and receptionists can delete appointments
router.delete(
    "/:id",
    authorizeRoles("admin", "receptionist"),
    deleteAppointment
);

module.exports = router;
