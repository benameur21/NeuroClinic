
const mongoose = require("mongoose");

const User = require("../models/User");
const Patient = require("../models/Patient");
const Appointment = require("../models/Appointment");
const MedicalRecord = require("../models/MedicalRecord");

// Helper: Validate MongoDB ObjectIds
const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

// Helper: Validate patient account
const validateAccount = async (accountId, excludePatientId = null) => {
    // Account is optional
    if (accountId === null || accountId === undefined || accountId === "") {
        return null;
    }

    if (!isValidId(accountId)) {
        return {
            status: 400,
            message: "Invalid account ID"
        };
    }

    // Check that the account exists and belongs to a patient
    const account = await User.findOne({
        _id: accountId,
        role: "patient"
    });

    if (!account) {
        return {
            status: 404,
            message: "Patient account not found"
        };
    }

    // Prevent one account from being linked to multiple patient records
    const accountQuery = {
        account: accountId
    };

    if (excludePatientId) {
        accountQuery._id = { $ne: excludePatientId };
    }

    const existingPatient = await Patient.findOne(accountQuery);

    if (existingPatient) {
        return {
            status: 409,
            message: "This account is already linked to another patient record"
        };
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

        // Only accept permitted fields
        allowedFields.forEach((field) => {
            if (req.body[field] !== undefined) {
                patientData[field] = req.body[field];
            }
        });

        // Validate optional patient account
        const accountError = await validateAccount(
            patientData.account
        );

        if (accountError) {
            return res.status(accountError.status).json({
                message: accountError.message
            });
        }

        // Create patient
        const patient = await Patient.create(patientData);

        // Return populated patient
        const populatedPatient = await populatePatient(
            Patient.findById(patient._id)
        );

        return res.status(201).json({
            message: "Patient created successfully",
            patient: populatedPatient
        });

    } catch (error) {
        return handleError(res, error, "creating patient");
    }
};

// 2. GET all patients
const getAllPatients = async (req, res) => {
    try {
        const patients = await populatePatient(
            Patient.find()
        );

        return res.status(200).json({
            count: patients.length,
            patients
        });

    } catch (error) {
        return handleError(res, error, "retrieving patients");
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

        return res.status(200).json(patient);

    } catch (error) {
        return handleError(res, error, "retrieving patient");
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

        // Check whether patient exists
        const existingPatient = await Patient.findById(id);

        if (!existingPatient) {
            return res.status(404).json({
                message: "Patient not found"
            });
        }

        // Only accept permitted fields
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

        // Validate account only when the account field is being updated
        // Passing null allows the account to be unlinked
        if (updates.account !== undefined && updates.account !== null) {
            const accountError = await validateAccount(
                updates.account,
                id
            );

            if (accountError) {
                return res.status(accountError.status).json({
                    message: accountError.message
                });
            }
        }

        // Update patient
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

        return res.status(200).json({
            message: "Patient updated successfully",
            patient: updatedPatient
        });

    } catch (error) {
        return handleError(res, error, "updating patient");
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

        // Check whether patient exists
        const patient = await Patient.findById(id);

        if (!patient) {
            return res.status(404).json({
                message: "Patient not found"
            });
        }

        // Prevent deletion if the patient has appointments
        const existingAppointments = await Appointment.exists({
            patient: id
        });

        if (existingAppointments) {
            return res.status(409).json({
                message: "Cannot delete this patient because they have appointments"
            });
        }

        // Prevent deletion if the patient has medical records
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

        // Delete patient record
        // The linked User account is intentionally preserved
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
