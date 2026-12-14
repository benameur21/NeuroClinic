
const mongoose = require("mongoose");

const MedicalRecord = require("../models/MedicalRecord");
const Patient = require("../models/Patient");
const User = require("../models/User");
const Appointment = require("../models/Appointment");

// Helper: Validate MongoDB ObjectIds
const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

// Helper: Validate dates
const isValidDate = (date) => {
    return date !== undefined &&
        date !== null &&
        !Number.isNaN(new Date(date).getTime());
};

// Helper: Populate medical record information
const populateMedicalRecord = (query) => {
    return query
        .populate("patient", "firstName lastName email phone")
        .populate("doctor", "firstName lastName email specialty")
        .populate("appointment", "date startTime endTime reason status");
};

// Helper: Validate patient, doctor and appointment relationships
const validateRelationships = async (
    patientId,
    doctorId,
    appointmentId
) => {
    if (
        !isValidId(patientId) ||
        !isValidId(doctorId) ||
        !isValidId(appointmentId)
    ) {
        return {
            valid: false,
            status: 400,
            message: "Invalid patient, doctor or appointment ID"
        };
    }

    const patient = await Patient.findById(patientId);

    if (!patient) {
        return {
            valid: false,
            status: 404,
            message: "Patient not found"
        };
    }

    const doctor = await User.findOne({
        _id: doctorId,
        role: "doctor"
    });

    if (!doctor) {
        return {
            valid: false,
            status: 404,
            message: "Doctor not found"
        };
    }

    const appointment = await Appointment.findOne({
        _id: appointmentId,
        patient: patientId,
        doctor: doctorId
    });

    if (!appointment) {
        return {
            valid: false,
            status: 400,
            message: "Appointment does not belong to this patient and doctor"
        };
    }

    return { valid: true };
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
            message: "A conflicting record already exists"
        });
    }

    console.error(`${operation}:`, error);

    return res.status(500).json({
        message: `Error ${operation}`
    });
};

// 1. CREATE a medical record
const createMedicalRecord = async (req, res) => {
    try {
        const {
            patient,
            doctor,
            appointment,
            symptoms,
            examination,
            diagnosis,
            treatmentPlan,
            consultationDate,
            followUpDate
        } = req.body;

        // Validate required fields
        if (
            !patient ||
            !doctor ||
            !appointment ||
            !symptoms ||
            typeof symptoms !== "string" ||
            !symptoms.trim() ||
            !diagnosis ||
            typeof diagnosis !== "string" ||
            !diagnosis.trim() ||
            !consultationDate
        ) {
            return res.status(400).json({
                message: "Please provide all required medical record fields"
            });
        }

        if (!isValidDate(consultationDate)) {
            return res.status(400).json({
                message: "Invalid consultation date"
            });
        }

        if (
            followUpDate !== undefined &&
            followUpDate !== null &&
            !isValidDate(followUpDate)
        ) {
            return res.status(400).json({
                message: "Invalid follow-up date"
            });
        }

        if (
            followUpDate &&
            new Date(followUpDate) < new Date(consultationDate)
        ) {
            return res.status(400).json({
                message: "Follow-up date cannot be before consultation date"
            });
        }

        const validation = await validateRelationships(
            patient,
            doctor,
            appointment
        );

        if (!validation.valid) {
            return res.status(validation.status).json({
                message: validation.message
            });
        }

        const existingRecord = await MedicalRecord.findOne({
            appointment
        });

        if (existingRecord) {
            return res.status(409).json({
                message: "A medical record already exists for this appointment"
            });
        }

        const medicalRecord = await MedicalRecord.create({
            patient,
            doctor,
            appointment,
            symptoms: symptoms.trim(),
            examination,
            diagnosis: diagnosis.trim(),
            treatmentPlan,
            consultationDate,
            followUpDate
        });

        const populatedRecord = await populateMedicalRecord(
            MedicalRecord.findById(medicalRecord._id)
        );

        res.status(201).json({
            message: "Medical record created successfully",
            medicalRecord: populatedRecord
        });

    } catch (error) {
        handleError(res, error, "creating medical record");
    }
};

// 2. GET all medical records
const getAllMedicalRecords = async (req, res) => {
    try {
        const medicalRecords = await populateMedicalRecord(
            MedicalRecord.find()
        );

        res.status(200).json({
            count: medicalRecords.length,
            medicalRecords
        });

    } catch (error) {
        handleError(res, error, "retrieving medical records");
    }
};

// 3. GET a medical record by ID
const getMedicalRecordById = async (req, res) => {
    try {
        const { id } = req.params;

        if (!isValidId(id)) {
            return res.status(400).json({
                message: "Invalid medical record ID"
            });
        }

        const medicalRecord = await populateMedicalRecord(
            MedicalRecord.findById(id)
        );

        if (!medicalRecord) {
            return res.status(404).json({
                message: "Medical record not found"
            });
        }

        res.status(200).json(medicalRecord);

    } catch (error) {
        handleError(res, error, "retrieving medical record");
    }
};

// 4. UPDATE a medical record
const updateMedicalRecord = async (req, res) => {
    try {
        const { id } = req.params;

        if (!isValidId(id)) {
            return res.status(400).json({
                message: "Invalid medical record ID"
            });
        }

        const existingRecord = await MedicalRecord.findById(id);

        if (!existingRecord) {
            return res.status(404).json({
                message: "Medical record not found"
            });
        }

        const allowedFields = [
            "patient",
            "doctor",
            "appointment",
            "symptoms",
            "examination",
            "diagnosis",
            "treatmentPlan",
            "consultationDate",
            "followUpDate"
        ];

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

        // Determine resulting relationship IDs
        const patientId = updates.patient !== undefined
            ? updates.patient
            : existingRecord.patient;

        const doctorId = updates.doctor !== undefined
            ? updates.doctor
            : existingRecord.doctor;

        const appointmentId = updates.appointment !== undefined
            ? updates.appointment
            : existingRecord.appointment;

        const validation = await validateRelationships(
            patientId,
            doctorId,
            appointmentId
        );

        if (!validation.valid) {
            return res.status(validation.status).json({
                message: validation.message
            });
        }

        // Validate resulting required text fields
        const newSymptoms = updates.symptoms !== undefined
            ? updates.symptoms
            : existingRecord.symptoms;

        const newDiagnosis = updates.diagnosis !== undefined
            ? updates.diagnosis
            : existingRecord.diagnosis;

        if (
            typeof newSymptoms !== "string" ||
            !newSymptoms.trim() ||
            typeof newDiagnosis !== "string" ||
            !newDiagnosis.trim()
        ) {
            return res.status(400).json({
                message: "Symptoms and diagnosis cannot be empty"
            });
        }

        updates.symptoms = newSymptoms.trim();
        updates.diagnosis = newDiagnosis.trim();

        const consultationDate = updates.consultationDate !== undefined
            ? updates.consultationDate
            : existingRecord.consultationDate;

        const followUpDate = updates.followUpDate !== undefined
            ? updates.followUpDate
            : existingRecord.followUpDate;

        if (!isValidDate(consultationDate)) {
            return res.status(400).json({
                message: "Invalid consultation date"
            });
        }

        if (
            followUpDate !== undefined &&
            followUpDate !== null &&
            !isValidDate(followUpDate)
        ) {
            return res.status(400).json({
                message: "Invalid follow-up date"
            });
        }

        if (
            followUpDate &&
            new Date(followUpDate) < new Date(consultationDate)
        ) {
            return res.status(400).json({
                message: "Follow-up date cannot be before consultation date"
            });
        }

        const duplicateRecord = await MedicalRecord.findOne({
            appointment: appointmentId,
            _id: { $ne: id }
        });

        if (duplicateRecord) {
            return res.status(409).json({
                message: "Another medical record already exists for this appointment"
            });
        }

        const updatedRecord = await MedicalRecord.findByIdAndUpdate(
            id,
            { $set: updates },
            {
                new: true,
                runValidators: true
            }
        );

        const populatedRecord = await populateMedicalRecord(
            MedicalRecord.findById(updatedRecord._id)
        );

        res.status(200).json({
            message: "Medical record updated successfully",
            medicalRecord: populatedRecord
        });

    } catch (error) {
        handleError(res, error, "updating medical record");
    }
};


 // 5. DELETE a medical record
const deleteMedicalRecord = async (req, res) => {
    try {
        const { id } = req.params;

        if (!isValidId(id)) {
            return res.status(400).json({
                message: "Invalid medical record ID"
            });
        }

        // Check whether the medical record exists
        const medicalRecord = await MedicalRecord.findById(id);

        if (!medicalRecord) {
            return res.status(404).json({
                message: "Medical record not found"
            });
        }

        // Check whether a prescription references this medical record
        const Prescription = require("../models/Prescription");

        const existingPrescription = await Prescription.exists({
            medicalRecord: id
        });

        if (existingPrescription) {
            return res.status(409).json({
                message: "Cannot delete this medical record because it has a prescription"
            });
        }

        // Delete the medical record
        await MedicalRecord.findByIdAndDelete(id);

        return res.status(200).json({
            message: "Medical record deleted successfully"
        });

    } catch (error) {
        return handleError(res, error, "deleting medical record");
    }
};


module.exports = {
    createMedicalRecord,
    getAllMedicalRecords,
    getMedicalRecordById,
    updateMedicalRecord,
    deleteMedicalRecord
};
