const User = require("../models/User");
const Patient = require("../models/Patient");

// 1. CREATE a patient
const createPatient = async (req, res) => {
    try {
        const patient = await Patient.create(req.body);

        res.status(201).json({
            message: "Patient created successfully",
            patient
        });

    } catch (error) {
        res.status(500).json({
            message: "Error creating patient",
            error: error.message
        });
    }
};


// 2. GET all patients
const getAllPatients = async (req, res) => {
    try {
        const patients = await Patient.find()
            .populate("doctors", "firstName lastName specialty")
            .populate("account", "firstName lastName email");

        res.status(200).json({
            count: patients.length,
            patients
        });

    } catch (error) {
        res.status(500).json({
            message: "Error retrieving patients",
            error: error.message
        });
    }
};


// 3. GET a patient by ID
const getPatientById = async (req, res) => {
    try {
        const patient = await Patient.findById(req.params.id)
            .populate("doctors", "firstName lastName specialty")
            .populate("account", "firstName lastName email");

        if (!patient) {
            return res.status(404).json({
                message: "Patient not found"
            });
        }

        res.status(200).json(patient);

    } catch (error) {
        res.status(500).json({
            message: "Error retrieving patient",
            error: error.message
        });
    }
};


// 4. UPDATE a patient
const updatePatient = async (req, res) => {
    try {
        const patient = await Patient.findByIdAndUpdate(
            req.params.id,
            req.body,
            {
                new: true,
                runValidators: true
            }
        );

        if (!patient) {
            return res.status(404).json({
                message: "Patient not found"
            });
        }

        res.status(200).json({
            message: "Patient updated successfully",
            patient
        });

    } catch (error) {
        res.status(500).json({
            message: "Error updating patient",
            error: error.message
        });
    }
};


// 5. DELETE a patient
const deletePatient = async (req, res) => {
    try {
        const patient = await Patient.findByIdAndDelete(req.params.id);

        if (!patient) {
            return res.status(404).json({
                message: "Patient not found"
            });
        }

        res.status(200).json({
            message: "Patient deleted successfully"
        });

    } catch (error) {
        res.status(500).json({
            message: "Error deleting patient",
            error: error.message
        });
    }
};


// Export all controller functions
module.exports = {
    createPatient,
    getAllPatients,
    getPatientById,
    updatePatient,
    deletePatient
};
