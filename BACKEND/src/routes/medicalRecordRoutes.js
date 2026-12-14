const express = require("express");

const router = express.Router();

const {
    createMedicalRecord,
    getAllMedicalRecords,
    getMedicalRecordById,
    updateMedicalRecord,
    deleteMedicalRecord
} = require("../controllers/medicalRecordController");

// CREATE a medical record
router.post("/", createMedicalRecord);

// GET all medical records
router.get("/", getAllMedicalRecords);

// GET a medical record by ID
router.get("/:id", getMedicalRecordById);

// UPDATE a medical record
router.put("/:id", updateMedicalRecord);

// DELETE a medical record
router.delete("/:id", deleteMedicalRecord);

module.exports = router;
