
const express = require("express");

const router = express.Router();

const {
    createMedicalRecord,
    getAllMedicalRecords,
    getMedicalRecordById,
    updateMedicalRecord,
    deleteMedicalRecord
} = require("../controllers/medicalRecordController");

const {
    protect,
    authorizeRoles
} = require("../middleware/authMiddleware");

// All medical record routes require authentication
router.use(protect);

// CREATE a medical record
router.post(
    "/",
    authorizeRoles("admin", "doctor"),
    createMedicalRecord
);

// GET all medical records
router.get(
    "/",
    authorizeRoles("admin", "doctor"),
    getAllMedicalRecords
);

// GET a medical record by ID
router.get(
    "/:id",
    authorizeRoles("admin", "doctor"),
    getMedicalRecordById
);

// UPDATE a medical record
router.put(
    "/:id",
    authorizeRoles("admin", "doctor"),
    updateMedicalRecord
);

// DELETE a medical record
router.delete(
    "/:id",
    authorizeRoles("admin"),
    deleteMedicalRecord
);

module.exports = router;
