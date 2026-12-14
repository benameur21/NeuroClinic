const mongoose = require("mongoose");

const Appointment = require("../models/Appointment");
const Patient = require("../models/Patient");
const User = require("../models/User");


// Helper: Validate appointment time format and order
const isValidTimeRange = (startTime, endTime) => {
    const timeRegex = /^([01]\d|2[0-3]):[0-5]\d$/;

    if (!timeRegex.test(startTime) || !timeRegex.test(endTime)) {
        return false;
    }

    return startTime < endTime;
};


// Helper: Populate patient and doctor information
const populateAppointment = (query) => {
    return query
        .populate("patient", "firstName lastName email phone")
        .populate("doctor", "firstName lastName email specialty");
};


// 1. CREATE an appointment
const createAppointment = async (req, res) => {
    try {
        const {
            patient,
            doctor,
            date,
            startTime,
            endTime,
            reason,
            status,
            notes
        } = req.body;

        // Check that patient and doctor IDs are valid
        if (
            !mongoose.Types.ObjectId.isValid(patient) ||
            !mongoose.Types.ObjectId.isValid(doctor)
        ) {
            return res.status(400).json({
                message: "Invalid patient or doctor ID"
            });
        }

        // Check if patient exists
        const existingPatient = await Patient.findById(patient);

        if (!existingPatient) {
            return res.status(404).json({
                message: "Patient not found"
            });
        }

        // Check if doctor exists and has the doctor role
        const existingDoctor = await User.findOne({
            _id: doctor,
            role: "doctor"
        });

        if (!existingDoctor) {
            return res.status(404).json({
                message: "Doctor not found"
            });
        }

        // Validate appointment times
        if (!isValidTimeRange(startTime, endTime)) {
            return res.status(400).json({
                message: "Invalid appointment time range"
            });
        }

        // Create appointment
        const appointment = await Appointment.create({
            patient,
            doctor,
            date,
            startTime,
            endTime,
            reason,
            status,
            notes
        });

        const populatedAppointment = await populateAppointment(
            Appointment.findById(appointment._id)
        );

        res.status(201).json({
            message: "Appointment created successfully",
            appointment: populatedAppointment
        });

    } catch (error) {
        res.status(500).json({
            message: "Error creating appointment",
            error: error.message
        });
    }
};


// 2. GET all appointments
const getAllAppointments = async (req, res) => {
    try {
        const appointments = await populateAppointment(
            Appointment.find()
        );

        res.status(200).json({
            count: appointments.length,
            appointments
        });

    } catch (error) {
        res.status(500).json({
            message: "Error retrieving appointments",
            error: error.message
        });
    }
};


// 3. GET an appointment by ID
const getAppointmentById = async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({
                message: "Invalid appointment ID"
            });
        }

        const appointment = await populateAppointment(
            Appointment.findById(req.params.id)
        );

        if (!appointment) {
            return res.status(404).json({
                message: "Appointment not found"
            });
        }

        res.status(200).json(appointment);

    } catch (error) {
        res.status(500).json({
            message: "Error retrieving appointment",
            error: error.message
        });
    }
};


// 4. UPDATE an appointment
const updateAppointment = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: "Invalid appointment ID"
            });
        }

        const existingAppointment = await Appointment.findById(id);

        if (!existingAppointment) {
            return res.status(404).json({
                message: "Appointment not found"
            });
        }

        const {
            patient,
            doctor,
            date,
            startTime,
            endTime,
            reason,
            status,
            notes
        } = req.body;

        // Validate the resulting patient
        const patientId = patient || existingAppointment.patient;

        if (!mongoose.Types.ObjectId.isValid(patientId)) {
            return res.status(400).json({
                message: "Invalid patient ID"
            });
        }

        const existingPatient = await Patient.findById(patientId);

        if (!existingPatient) {
            return res.status(404).json({
                message: "Patient not found"
            });
        }

        // Validate the resulting doctor
        const doctorId = doctor || existingAppointment.doctor;

        if (!mongoose.Types.ObjectId.isValid(doctorId)) {
            return res.status(400).json({
                message: "Invalid doctor ID"
            });
        }

        const existingDoctor = await User.findOne({
            _id: doctorId,
            role: "doctor"
        });

        if (!existingDoctor) {
            return res.status(404).json({
                message: "Doctor not found"
            });
        }

        // Validate the resulting time range
        const newStartTime = startTime || existingAppointment.startTime;
        const newEndTime = endTime || existingAppointment.endTime;

        if (!isValidTimeRange(newStartTime, newEndTime)) {
            return res.status(400).json({
                message: "Invalid appointment time range"
            });
        }

        const updatedAppointment = await Appointment.findByIdAndUpdate(
            id,
            {
                patient,
                doctor,
                date,
                startTime,
                endTime,
                reason,
                status,
                notes
            },
            {
                new: true,
                runValidators: true
            }
        );

        const populatedAppointment = await populateAppointment(
            Appointment.findById(updatedAppointment._id)
        );

        res.status(200).json({
            message: "Appointment updated successfully",
            appointment: populatedAppointment
        });

    } catch (error) {
        res.status(500).json({
            message: "Error updating appointment",
            error: error.message
        });
    }
};


// 5. DELETE an appointment
const deleteAppointment = async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({
                message: "Invalid appointment ID"
            });
        }

        const appointment = await Appointment.findByIdAndDelete(
            req.params.id
        );

        if (!appointment) {
            return res.status(404).json({
                message: "Appointment not found"
            });
        }

        res.status(200).json({
            message: "Appointment deleted successfully"
        });

    } catch (error) {
        res.status(500).json({
            message: "Error deleting appointment",
            error: error.message
        });
    }
};


// Export all controller functions
module.exports = {
    createAppointment,
    getAllAppointments,
    getAppointmentById,
    updateAppointment,
    deleteAppointment
};
