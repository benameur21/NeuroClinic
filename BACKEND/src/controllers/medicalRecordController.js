
const mongoose = require("mongoose");

const MedicalRecord = require("../models/MedicalRecord");
const Patient = require("../models/Patient");
const User = require("../models/User");
const Appointment = require("../models/Appointment");


// Helper: Populate patient, doctor and appointment information
const populateMedicalRecord = (query) => {
    return query
        .populate("patient", "firstName lastName email phone")
        .populate("doctor", "firstName lastName email specialty")
        .populate("appointment", "date startTime endTime reason status");
};


// Helper: Validate patient, doctor and appointment relationships
const validateRelationships = async (patientId, doctorId, appointmentId) => {

    // Check whether IDs are valid
    if (
        !mongoose.Types.ObjectId.isValid(patientId) ||
        !mongoose.Types.ObjectId.isValid(doctorId) ||
        !mongoose.Types.ObjectId.isValid(appointmentId)
    ) {
        return {
            valid: false,
            status: 400,
            message: "Invalid patient, doctor or appointment ID"
        };
    }

    // Check if patient exists
    const patient = await Patient.findById(patientId);

    if (!patient) {
        return {
            valid: false,
            status: 404,
            message: "Patient not found"
        };
    }

    // Check if doctor exists and has the doctor role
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

    // Check if appointment exists and belongs to the same patient and doctor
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
        valid: true
    };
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

        // Validate relationships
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

        // Check if the appointment already has a medical record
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
            symptoms,
            examination,
            diagnosis,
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
        res.status(500).json({
            message: "Error creating medical record",
            error: error.message
        });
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
        res.status(500).json({
            message: "Error retrieving medical records",
            error: error.message
        });
    }
};


// 3. GET a medical record by ID
const getMedicalRecordById = async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({
                message: "Invalid medical record ID"
            });
        }

        const medicalRecord = await populateMedicalRecord(
            MedicalRecord.findById(req.params.id)
        );

        if (!medicalRecord) {
            return res.status(404).json({
                message: "Medical record not found"
            });
        }

        res.status(200).json(medicalRecord);

    } catch (error) {
        res.status(500).json({
            message: "Error retrieving medical record",
            error: error.message
        });
    }
};


// 4. UPDATE a medical record
const updateMedicalRecord = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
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

        // Use existing references if they are not provided
        const patientId = patient || existingRecord.patient;
        const doctorId = doctor || existingRecord.doctor;
        const appointmentId = appointment || existingRecord.appointment;

        // Validate relationships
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

        // Check if another record already uses this appointment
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
            {
                patient: patientId,
                doctor: doctorId,
                appointment: appointmentId,
                symptoms,
                examination,
                diagnosis,
                treatmentPlan,
                consultationDate,
                followUpDate
            },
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
        res.status(500).json({
            message: "Error updating medical record",
            error: error.message
        });
    }
};


// 5. DELETE a medical record
const deleteMedicalRecord = async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({
                message: "Invalid medical record ID"
            });
        }

        const medicalRecord = await MedicalRecord.findByIdAndDelete(
            req.params.id
        );

        if (!medicalRecord) {
            return res.status(404).json({
                message: "Medical record not found"
            });
        }

        res.status(200).json({
            message: "Medical record deleted successfully"
        });

    } catch (error) {
        res.status(500).json({
            message: "Error deleting medical record",
            error: error.message
        });
    }
};


// Export controller functions
module.exports = {
    createMedicalRecord,
    getAllMedicalRecords,
    getMedicalRecordById,
    updateMedicalRecord,
    deleteMedicalRecord
};
