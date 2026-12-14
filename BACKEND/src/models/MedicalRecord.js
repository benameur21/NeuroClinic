
const mongoose = require("mongoose");

const medicalRecordSchema = new mongoose.Schema(
    {
        patient: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Patient",
            required: true
        },

        doctor: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        appointment: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Appointment",
            required: true
        },

        symptoms: {
            type: String,
            required: true,
            trim: true
        },

        examination: {
            type: String,
            trim: true
        },

        diagnosis: {
            type: String,
            required: true,
            trim: true
        },

        treatmentPlan: {
            type: String,
            trim: true
        },

        consultationDate: {
            type: Date,
            required: true
        },

        followUpDate: {
            type: Date
        }
    },
    {
        timestamps: true
    }
);

const MedicalRecord = mongoose.model("MedicalRecord", medicalRecordSchema);

module.exports = MedicalRecord;
