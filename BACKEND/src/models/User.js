const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
    {
        firstName: {
            type: String,
            required: true,
            trim: true
        },

        lastName: {
            type: String,
            required: true,
            trim: true
        },

        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true
        },

        password: {
            type: String,
            required: true
        },

        phone: {
            type: String,
            trim: true
        },

        role: {
            type: String,
            enum: ["admin", "doctor", "receptionist", "patient"],
            default: "patient",
            required: true
        },

        specialty: {
            type: String,
            trim: true
        },

        patients: [
            {
                type: mongoose.Schema.Types.ObjectId,
                ref: "Patient"
            }
        ]
    },
    {
        timestamps: true
    }
);

const User = mongoose.model("User", userSchema);

module.exports = User;
