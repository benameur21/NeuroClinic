
const express = require("express");

const router = express.Router();

const {
    createPrescription,
    getAllPrescriptions,
    getPrescriptionById,
    updatePrescription,
    deletePrescription
} = require("../controllers/prescriptionController");

const {
    protect,
    authorizeRoles
} = require("../middleware/authMiddleware");

// All prescription routes require authentication
router.use(protect);

// CREATE a prescription
router.post(
    "/",
    authorizeRoles("admin", "doctor"),
    createPrescription
);

// GET all prescriptions
router.get(
    "/",
    authorizeRoles("admin", "doctor"),
    getAllPrescriptions
);

// GET a prescription by ID
router.get(
    "/:id",
    authorizeRoles("admin", "doctor"),
    getPrescriptionById
);

// UPDATE a prescription
router.put(
    "/:id",
    authorizeRoles("admin", "doctor"),
    updatePrescription
);

// DELETE a prescription
router.delete(
    "/:id",
    authorizeRoles("admin"),
    deletePrescription
);

module.exports = router;
