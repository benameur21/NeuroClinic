
const express = require("express");

const router = express.Router();

const {
    createPatient,
    getAllPatients,
    getPatientById,
    updatePatient,
    deletePatient
} = require("../controllers/patientController");

// CREATE a patient
router.post("/", createPatient);

// GET all patients
router.get("/", getAllPatients);

// GET a patient by ID
router.get("/:id", getPatientById);

// UPDATE a patient
router.put("/:id", updatePatient);

// DELETE a patient
router.delete("/:id", deletePatient);

module.exports = router;
