
const mongoose = require("mongoose");

const MedicalRecord = require("../models/MedicalRecord");
const Patient = require("../models/Patient");
const User = require("../models/User");
const Appointment = require("../models/Appointment");
const Prescription = require("../models/Prescription");

// Helper: Validate MongoDB ObjectIds
const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

// Helper: Compare MongoDB IDs
const sameId = (id1, id2) => {
    return id1 && id2 &&
        id1.toString() === id2.toString();
};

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

    return {
        valid: true,
        patient,
        doctor,
        appointment
    };
};

// Helper: Check whether a doctor is assigned to a patient
const isDoctorAssignedToPatient = (patient, doctorId) => {
    return patient.doctors.some(
        (assignedDoctorId) => sameId(assignedDoctorId, doctorId)
    );
};

// Helper: Check whether a doctor owns a medical record
const canDoctorAccessRecord = async (record, doctorId) => {
    if (!sameId(record.doctor, doctorId)) {
        return false;
    }

    const patient = await Patient.findById(record.patient);

    if (!patient) {
        return false;
    }

    return isDoctorAssignedToPatient(patient, doctorId);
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

        let doctorId;

        // Doctors cannot create records under another doctor's identity
        if (req.user.role === "doctor") {
            doctorId = req.user._id;
        } else {
            if (!doctor) {
                return res.status(400).json({
                    message: "Please provide a doctor ID"
                });
            }

            doctorId = doctor;
        }

        // Validate patient, doctor and appointment relationships
        const validation = await validateRelationships(
            patient,
            doctorId,
            appointment
        );

        if (!validation.valid) {
            return res.status(validation.status).json({
                message: validation.message
            });
        }

        // Doctors can only create records for assigned patients
        if (req.user.role === "doctor") {
            if (
                !isDoctorAssignedToPatient(
                    validation.patient,
                    req.user._id
                )
            ) {
                return res.status(403).json({
                    message: "You can only create medical records for your assigned patients"
                });
            }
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
            doctor: doctorId,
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
        let recordQuery = {};

        // Doctors can only retrieve their own medical records
        if (req.user.role === "doctor") {
            recordQuery.doctor = req.user._id;
        }

        const medicalRecords = await populateMedicalRecord(
            MedicalRecord.find(recordQuery)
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

        const medicalRecord = await MedicalRecord.findById(id);

        if (!medicalRecord) {
            return res.status(404).json({
                message: "Medical record not found"
            });
        }

        // Doctors can only access their own records
        if (req.user.role === "doctor") {
            const authorized = await canDoctorAccessRecord(
                medicalRecord,
                req.user._id
            );

            if (!authorized) {
                return res.status(403).json({
                    message: "You are not authorized to access this medical record"
                });
            }
        }

        const populatedRecord = await populateMedicalRecord(
            MedicalRecord.findById(id)
        );

        return res.status(200).json(populatedRecord);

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

        // Doctors can only update records they own
        if (req.user.role === "doctor") {
            const authorized = await canDoctorAccessRecord(
                existingRecord,
                req.user._id
            );

            if (!authorized) {
                return res.status(403).json({
                    message: "You are not authorized to update this medical record"
                });
            }
        }

        // Allowed fields for administrators
        const adminAllowedFields = [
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

        // Doctors cannot change record ownership or appointment links
        const doctorAllowedFields = [
            "symptoms",
            "examination",
            "diagnosis",
            "treatmentPlan",
            "consultationDate",
            "followUpDate"
        ];

        const allowedFields = req.user.role === "doctor"
            ? doctorAllowedFields
            : adminAllowedFields;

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

        // Validate resulting relationships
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

        if (existingPrescription) {
            const patientChanged = !sameId(
                patientId,
                existingRecord.patient
            );

            const doctorChanged = !sameId(
                doctorId,
                existingRecord.doctor
            );

            const appointmentChanged = !sameId(
                appointmentId,
                existingRecord.appointment
            );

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

        // Prevent duplicate records for the same appointment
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
