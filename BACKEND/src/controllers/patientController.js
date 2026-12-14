const mongoose = require("mongoose");

const User = require("../models/User");
const Patient = require("../models/Patient");

// Helper: Validate MongoDB ObjectIds
const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

// Helper: Validate patient account
const validateAccount = async (accountId) => {
    if (!accountId) return null;

    if (!isValidId(accountId)) {
        return "Invalid account ID";
    }

    const account = await User.findOne({
        _id: accountId,
        role: "patient"
    });

    if (!account) {
        return "Patient account not found";
    }

    return null;
};

// Helper: Handle common errors
const handleError = (res, error, operation) => {
    if (error.name === "ValidationError") {
        return res.status(400).json({
            message: "Validation failed",
            errors: Object.values(error.errors).map(
                (item) => item.message
            )
        });
    }

    if (error.name === "CastError") {
        return res.status(400).json({
            message: "Invalid data format"
        });
    }

    if (error.code === 11000) {
        return res.status(409).json({
            message: "A record with this value already exists"
        });
    }

    console.error(`${operation}:`, error);

    return res.status(500).json({
        message: `Error ${operation}`
    });
};

// Helper: Populate patient relationships
const populatePatient = (query) => {
    return query
        .populate("doctors", "firstName lastName specialty")
        .populate("account", "firstName lastName email");
};

// Allowed patient fields
const allowedFields = [
    "firstName",
    "lastName",
    "dateOfBirth",
    "gender",
    "email",
    "phone",
    "address",
    "account"
];

// 1. CREATE a patient
const createPatient = async (req, res) => {
    try {
        const patientData = {};

        allowedFields.forEach((field) => {
            if (req.body[field] !== undefined) {
                patientData[field] = req.body[field];
            }
        });

        const accountError = await validateAccount(
            patientData.account
        );

        if (accountError) {
            return res.status(400).json({
                message: accountError
            });
        }

        const patient = await Patient.create(patientData);

        const populatedPatient = await populatePatient(
            Patient.findById(patient._id)
        );

        res.status(201).json({
            message: "Patient created successfully",
            patient: populatedPatient
        });

    } catch (error) {
        handleError(res, error, "creating patient");
    }
};

// 2. GET all patients
const getAllPatients = async (req, res) => {
    try {
        const patients = await populatePatient(Patient.find());

        res.status(200).json({
            count: patients.length,
            patients
        });

    } catch (error) {
        handleError(res, error, "retrieving patients");
    }
};

// 3. GET a patient by ID
const getPatientById = async (req, res) => {
    try {
        const { id } = req.params;

        if (!isValidId(id)) {
            return res.status(400).json({
                message: "Invalid patient ID"
            });
        }

        const patient = await populatePatient(
            Patient.findById(id)
        );

        if (!patient) {
            return res.status(404).json({
                message: "Patient not found"
            });
        }

        res.status(200).json(patient);

    } catch (error) {
        handleError(res, error, "retrieving patient");
    }
};

// 4. UPDATE a patient
const updatePatient = async (req, res) => {
    try {
        const { id } = req.params;

        if (!isValidId(id)) {
            return res.status(400).json({
                message: "Invalid patient ID"
            });
        }

        const existingPatient = await Patient.findById(id);

        if (!existingPatient) {
            return res.status(404).json({
                message: "Patient not found"
            });
        }

        const updates = {};

        allowedFields.forEach((field) => {
            if (req.body[field] !== undefined) {
                updates[field] = req.body[field];
            }
        });

        if (Object.keys(updates).length === 0) {
            return res.status(400).json({
                message: "No valid fields provided for update"
            });
        }

        if (updates.account) {
            const accountError = await validateAccount(
                updates.account
            );

            if (accountError) {
                return res.status(400).json({
                    message: accountError
                });
            }
        }

        const updatedPatient = await populatePatient(
            Patient.findByIdAndUpdate(
                id,
                { $set: updates },
                {
                    new: true,
                    runValidators: true
                }
            )
        );

        res.status(200).json({
            message: "Patient updated successfully",
            patient: updatedPatient
        });

    } catch (error) {
        handleError(res, error, "updating patient");
    }
};


// 5. DELETE a patient
const deletePatient = async (req, res) => {
    try {
        const { id } = req.params;

        if (!isValidId(id)) {
            return res.status(400).json({
                message: "Invalid patient ID"
            });
        }

        const patient = await Patient.findById(id);

        if (!patient) {
            return res.status(404).json({
                message: "Patient not found"
            });
        }

        // Check whether the patient has appointments
        const Appointment = require("../models/Appointment");

        const existingAppointments = await Appointment.exists({
            patient: id
        });

        if (existingAppointments) {
            return res.status(409).json({
                message: "Cannot delete this patient because they have appointments"
            });
        }

        // Check whether the patient has medical records
        const MedicalRecord = require("../models/MedicalRecord");

        const existingMedicalRecords = await MedicalRecord.exists({
            patient: id
        });

        if (existingMedicalRecords) {
            return res.status(409).json({
                message: "Cannot delete this patient because they have medical records"
            });
        }

        // Remove the patient from all assigned doctors
        await User.updateMany(
            { patients: id },
            { $pull: { patients: id } }
        );

        // Delete the patient
        await Patient.findByIdAndDelete(id);

        return res.status(200).json({
            message: "Patient deleted successfully"
        });

    } catch (error) {
        return handleError(res, error, "deleting patient");
    }
};


module.exports = {
    createPatient,
    getAllPatients,
    getPatientById,
    updatePatient,
    deletePatient
};
