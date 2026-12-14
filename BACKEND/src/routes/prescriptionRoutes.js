const express = require("express");

const router = express.Router();

const {
    createPrescription,
    getAllPrescriptions,
    getPrescriptionById,
    updatePrescription,
    deletePrescription
} = require("../controllers/prescriptionController");

// CREATE a prescription
router.post("/", createPrescription);

// GET all prescriptions
router.get("/", getAllPrescriptions);

// GET a prescription by ID
router.get("/:id", getPrescriptionById);

// UPDATE a prescription
router.put("/:id", updatePrescription);

// DELETE a prescription
router.delete("/:id", deletePrescription);

module.exports = router;
