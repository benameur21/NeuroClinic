
const mongoose = require("mongoose");

const User = require("../models/User");
const Patient = require("../models/Patient");
const Appointment = require("../models/Appointment");
const MedicalRecord = require("../models/MedicalRecord");

// Helper: Validate MongoDB ObjectIds
const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

// Helper: Validate patient account
const validateAccount = async (accountId, excludePatientId = null) => {
    if (
        accountId === null ||
        accountId === undefined ||
        accountId === ""
    ) {
        return null;
    }

    if (!isValidId(accountId)) {
        return {
            status: 400,
            message: "Invalid account ID"
        };
    }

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

// Helper: Validate selected doctors
const validateDoctors = async (doctorIds) => {
    if (!Array.isArray(doctorIds)) {
        return {
            status: 400,
            message: "Doctors must be provided as an array"
        };
    }

    const uniqueDoctorIds = [...new Set(doctorIds)];

    for (const doctorId of uniqueDoctorIds) {
        if (!isValidId(doctorId)) {
            return {
                status: 400,
                message: "One or more doctor IDs are invalid"
            };
        }
    }

    if (uniqueDoctorIds.length === 0) {
        return {
            doctorIds: []
        };
    }

    const doctors = await User.find({
        _id: { $in: uniqueDoctorIds },
        role: "doctor"
    }).select("_id");

    if (doctors.length !== uniqueDoctorIds.length) {
        return {
            status: 400,
            message: "One or more selected doctors do not exist"
        };
    }

    return {
        doctorIds: doctors.map((doctor) => doctor._id)
    };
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

// Helper: Check whether the current user can access a patient
const canAccessPatient = (patient, user) => {
    if (user.role === "admin" || user.role === "receptionist") {
        return true;
    }

    if (user.role === "doctor") {
        return patient.doctors.some(
            (doctorId) => doctorId.toString() === user._id.toString()
        );
    }

    if (user.role === "patient") {
        return (
            patient.account &&
            patient.account.toString() === user._id.toString()
        );
    }

    return false;
};

// 1. CREATE a patient
const createPatient = async (req, res) => {
    try {
        const patientData = {};

        // Only accept permitted patient fields
        allowedFields.forEach((field) => {
            if (req.body[field] !== undefined) {
                patientData[field] = req.body[field];
            }
        });

        // Only admins can link a User account to a Patient record
        if (
            req.body.account !== undefined &&
            req.user.role !== "admin"
        ) {
            return res.status(403).json({
                message: "Only administrators can link patient accounts"
            });
        }

        // Validate optional patient account
        const accountError = await validateAccount(
            patientData.account
        );

        if (accountError) {
            return res.status(accountError.status).json({
                message: accountError.message
            });
        }

        // Validate selected doctors
        const doctorValidation = await validateDoctors(
            req.body.doctors === undefined ? [] : req.body.doctors
        );

        if (doctorValidation.status) {
            return res.status(doctorValidation.status).json({
                message: doctorValidation.message
            });
        }

        // Save selected doctors in the Patient document
        patientData.doctors = doctorValidation.doctorIds;

        const patient = await Patient.create(patientData);

        try {
            // Also add the patient to each selected doctor's patients array
            if (doctorValidation.doctorIds.length > 0) {
                await User.updateMany(
                    {
                        _id: { $in: doctorValidation.doctorIds },
                        role: "doctor"
                    },
                    {
                        $addToSet: {
                            patients: patient._id
                        }
                    }
                );
            }
        } catch (error) {
            // Roll back patient creation if doctor assignment fails
            await Patient.findByIdAndDelete(patient._id);
            throw error;
        }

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
        let patientQuery = {};

        // Doctors can only see their assigned patients
        if (req.user.role === "doctor") {
            patientQuery.doctors = req.user._id;
        }

        // Admins and receptionists can see all patients
        const patients = await populatePatient(
            Patient.find(patientQuery)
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

        const patient = await Patient.findById(id);

        if (!patient) {
            return res.status(404).json({
                message: "Patient not found"
            });
        }

        // Enforce patient/doctor ownership
        if (!canAccessPatient(patient, req.user)) {
            return res.status(403).json({
                message: "You are not authorized to access this patient"
            });
        }

        const populatedPatient = await populatePatient(
            Patient.findById(id)
        );

        return res.status(200).json(populatedPatient);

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

        const existingPatient = await Patient.findById(id);

        if (!existingPatient) {
            return res.status(404).json({
                message: "Patient not found"
            });
        }

        // Only admins and receptionists can update patient information
        if (!["admin", "receptionist"].includes(req.user.role)) {
            return res.status(403).json({
                message: "You are not authorized to update patient information"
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

        // Only admins can modify account relationships
        if (
            updates.account !== undefined &&
            req.user.role !== "admin"
        ) {
            return res.status(403).json({
                message: "Only administrators can modify patient account links"
            });
        }

        // Validate account only when it is being updated
        if (
            updates.account !== undefined &&
            updates.account !== null &&
            updates.account !== ""
        ) {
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

        // Remove patient from all assigned doctors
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

// Get the logged-in patient's own profile
const getMyPatientProfile = async (req, res) => {
    try {
        const patient = await Patient.findOne({
            account: req.user._id
        }).populate(
            "doctors",
            "firstName lastName email specialty"
        );

        if (!patient) {
            return res.status(404).json({
                message: "Patient profile not found."
            });
        }

        return res.status(200).json({
            patient
        });

    } catch (error) {
        return handleError(res, error, "retrieving patient profile");
    }
};

module.exports = {
    createPatient,
    getAllPatients,
    getPatientById,
    updatePatient,
    deletePatient,
    getMyPatientProfile
};
