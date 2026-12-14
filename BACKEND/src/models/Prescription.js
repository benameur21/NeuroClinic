const mongoose = require("mongoose");

const prescriptionSchema = new mongoose.Schema(
    {
        medicalRecord: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "MedicalRecord",
            required: true,
            unique: true
        },

        medications: [
            {
                name: {
                    type: String,
                    required: true,
                    trim: true
                },

                dosage: {
                    type: String,
                    required: true,
                    trim: true
                },

                frequency: {
                    type: String,
                    required: true,
                    trim: true
                },

                duration: {
                    type: String,
                    required: true,
                    trim: true
                }
            }
        ],

        instructions: {
            type: String,
            trim: true
        },

        issueDate: {
            type: Date,
            required: true,
            default: Date.now
        }
    },
    {
        timestamps: true
    }
);

const Prescription = mongoose.model("Prescription", prescriptionSchema);

module.exports = Prescription;
