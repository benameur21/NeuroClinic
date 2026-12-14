
const mongoose = require("mongoose");

const MedicalRecord = require("../models/MedicalRecord");
const Patient = require("../models/Patient");
const User = require("../models/User");
const Appointment = require("../models/Appointment");
const Prescription = require("../models/Prescription");

// Helper: Validate MongoDB ObjectIds
const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

// Helper: Validate dates
const isValidDate = (date) => {
    return (
        date !== undefined &&
        date !== null &&
        !Number.isNaN(new Date(date).getTime())
    );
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

// Helper: Validate optional text fields
const validateOptionalText = (value, fieldName) => {
    if (
        value !== undefined &&
        value !== null &&
        typeof value !== "string"
    ) {
        return `${fieldName} must be a string`;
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
            typeof symptoms !== "string" ||
            !symptoms.trim() ||
            typeof diagnosis !== "string" ||
            !diagnosis.trim() ||
            !consultationDate
        ) {
            return res.status(400).json({
                message: "Please provide all required medical record fields"
            });
        }

        // Validate optional text fields
        const examinationError = validateOptionalText(
            examination,
            "Examination"
        );

        const treatmentPlanError = validateOptionalText(
            treatmentPlan,
            "Treatment plan"
        );

        if (examinationError || treatmentPlanError) {
            return res.status(400).json({
                message: examinationError || treatmentPlanError
            });
        }

        // Validate consultation date
        if (!isValidDate(consultationDate)) {
            return res.status(400).json({
                message: "Invalid consultation date"
            });
        }

        // Validate follow-up date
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

        // Validate patient, doctor and appointment relationships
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

        // Prevent duplicate medical records for the same appointment
        const existingRecord = await MedicalRecord.findOne({
            appointment
        });

        if (existingRecord) {
            return res.status(409).json({
                message: "A medical record already exists for this appointment"
            });
        }

        // Create medical record
        const medicalRecord = await MedicalRecord.create({
            patient,
            doctor,
            appointment,
            symptoms: symptoms.trim(),
            examination:
                typeof examination === "string"
                    ? examination.trim()
                    : examination,
            diagnosis: diagnosis.trim(),
            treatmentPlan:
                typeof treatmentPlan === "string"
                    ? treatmentPlan.trim()
                    : treatmentPlan,
            consultationDate,
            followUpDate
        });

        // Return populated medical record
        const populatedRecord = await populateMedicalRecord(
            MedicalRecord.findById(medicalRecord._id)
        );

        return res.status(201).json({
            message: "Medical record created successfully",
            medicalRecord: populatedRecord
        });

    } catch (error) {
        return handleError(res, error, "creating medical record");
    }
};

// 2. GET all medical records
const getAllMedicalRecords = async (req, res) => {
    try {
        const medicalRecords = await populateMedicalRecord(
            MedicalRecord.find()
        );

        return res.status(200).json({
            count: medicalRecords.length,
            medicalRecords
        });

    } catch (error) {
        return handleError(res, error, "retrieving medical records");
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

        return res.status(200).json(medicalRecord);

    } catch (error) {
        return handleError(res, error, "retrieving medical record");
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

        // Only allow these fields to be updated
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

        // Validate all resulting relationships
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

        // Validate required text fields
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

        // Validate optional text fields
        const examinationError = validateOptionalText(
            updates.examination,
            "Examination"
        );

        const treatmentPlanError = validateOptionalText(
            updates.treatmentPlan,
            "Treatment plan"
        );

        if (examinationError || treatmentPlanError) {
            return res.status(400).json({
                message: examinationError || treatmentPlanError
            });
        }

        if (typeof updates.examination === "string") {
            updates.examination = updates.examination.trim();
        }

        if (typeof updates.treatmentPlan === "string") {
            updates.treatmentPlan = updates.treatmentPlan.trim();
        }

        // Determine resulting dates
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

        // Check whether a prescription already exists
        const existingPrescription = await Prescription.exists({
            medicalRecord: id
        });

        // Protect medical record relationships once a prescription exists
        if (existingPrescription) {
            const patientChanged =
                patientId.toString() !==
                existingRecord.patient.toString();

            const doctorChanged =
                doctorId.toString() !==
                existingRecord.doctor.toString();

            const appointmentChanged =
                appointmentId.toString() !==
                existingRecord.appointment.toString();

            if (
                patientChanged ||
                doctorChanged ||
                appointmentChanged
            ) {
                return res.status(409).json({
                    message: "Cannot change patient, doctor or appointment because this medical record has a prescription"
                });
            }
        }

        // Prevent duplicate medical records for the same appointment
        const duplicateRecord = await MedicalRecord.findOne({
            appointment: appointmentId,
            _id: { $ne: id }
        });

        if (duplicateRecord) {
            return res.status(409).json({
                message: "Another medical record already exists for this appointment"
            });
        }

        // Update medical record
        const updatedRecord = await MedicalRecord.findByIdAndUpdate(
            id,
            { $set: updates },
            {
                new: true,
                runValidators: true
            }
        );

        // Return populated medical record
        const populatedRecord = await populateMedicalRecord(
            MedicalRecord.findById(updatedRecord._id)
        );

        return res.status(200).json({
            message: "Medical record updated successfully",
            medicalRecord: populatedRecord
        });

    } catch (error) {
        return handleError(res, error, "updating medical record");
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

        // Prevent deletion if a prescription references this record
        const existingPrescription = await Prescription.exists({
            medicalRecord: id
        });

        if (existingPrescription) {
            return res.status(409).json({
                message: "Cannot delete this medical record because it has a prescription"
            });
        }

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
