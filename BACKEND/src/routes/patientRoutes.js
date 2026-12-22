const express = require("express");

const router = express.Router();

const {
    createPatient,
    getAllPatients,
    getPatientById,
    updatePatient,
    deletePatient,
    getMyPatientProfile
} = require("../controllers/patientController");

const {
    protect,
    authorizeRoles
} = require("../middleware/authMiddleware");

// All patient routes require authentication
router.use(protect);

// CREATE a patient
router.post(
    "/",
    authorizeRoles("admin", "receptionist"),
    createPatient
);

// GET all patients
router.get(
    "/",
    authorizeRoles("admin", "doctor", "receptionist"),
    getAllPatients
);

// GET the logged-in patient's profile
router.get(
    "/me",
    authorizeRoles("patient"),
    getMyPatientProfile
);

// GET a patient by ID
router.get(
    "/:id",
    authorizeRoles("admin", "doctor", "receptionist"),
    getPatientById
);

// UPDATE a patient
router.put(
    "/:id",
    authorizeRoles("admin", "receptionist"),
    updatePatient
);

// DELETE a patient
router.delete(
    "/:id",
    authorizeRoles("admin"),
    deletePatient
);

module.exports = router;
