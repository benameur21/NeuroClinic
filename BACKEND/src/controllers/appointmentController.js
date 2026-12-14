const mongoose = require("mongoose");

const Appointment = require("../models/Appointment");
const Patient = require("../models/Patient");
const User = require("../models/User");

// Helper: Validate MongoDB ObjectIds
const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

// Helper: Validate appointment time format and order
const isValidTimeRange = (startTime, endTime) => {
    const timeRegex = /^([01]\d|2[0-3]):[0-5]\d$/;

    if (
        typeof startTime !== "string" ||
        typeof endTime !== "string" ||
        !timeRegex.test(startTime) ||
        !timeRegex.test(endTime)
    ) {
        return false;
    }

    return startTime < endTime;
};

// Helper: Validate date
const isValidDate = (date) => {
    return date !== undefined &&
        date !== null &&
        !Number.isNaN(new Date(date).getTime());
};

// Helper: Populate appointment information
const populateAppointment = (query) => {
    return query
        .populate("patient", "firstName lastName email phone")
        .populate("doctor", "firstName lastName email specialty");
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

// Helper: Check appointment scheduling conflicts
const findAppointmentConflict = async ({
    patientId,
    doctorId,
    date,
    startTime,
    endTime,
    excludeAppointmentId
}) => {
    const appointmentDate = new Date(date);

    // Define the beginning of the UTC calendar day
    const dayStart = new Date(Date.UTC(
        appointmentDate.getUTCFullYear(),
        appointmentDate.getUTCMonth(),
        appointmentDate.getUTCDate()
    ));

    // Define the beginning of the next UTC calendar day
    const dayEnd = new Date(dayStart);
    dayEnd.setUTCDate(dayEnd.getUTCDate() + 1);

    const query = {
        date: {
            $gte: dayStart,
            $lt: dayEnd
        },

        // Only active appointments block time slots
        status: {
            $in: ["pending", "confirmed"]
        },

        // Check conflicts for either the doctor or patient
        $or: [
            { doctor: doctorId },
            { patient: patientId }
        ],

        // Check whether the time intervals overlap
        startTime: { $lt: endTime },
        endTime: { $gt: startTime }
    };

    // Exclude the current appointment during updates
    if (excludeAppointmentId) {
        query._id = { $ne: excludeAppointmentId };
    }

    return Appointment.findOne(query);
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

        // Validate required fields
        if (
            !patient ||
            !doctor ||
            !date ||
            !startTime ||
            !endTime ||
            !reason ||
            typeof reason !== "string" ||
            !reason.trim()
        ) {
            return res.status(400).json({
                message: "Please provide all required appointment fields"
            });
        }

        // Validate appointment status
        const validStatuses = [
            "pending",
            "confirmed",
            "completed",
            "cancelled"
        ];

        if (
            status !== undefined &&
            !validStatuses.includes(status)
        ) {
            return res.status(400).json({
                message: "Invalid appointment status"
            });
        }

        // Validate IDs
        if (!isValidId(patient) || !isValidId(doctor)) {
            return res.status(400).json({
                message: "Invalid patient or doctor ID"
            });
        }

        // Validate date
        if (!isValidDate(date)) {
            return res.status(400).json({
                message: "Invalid appointment date"
            });
        }

        // Validate time range
        if (!isValidTimeRange(startTime, endTime)) {
            return res.status(400).json({
                message: "Invalid appointment time range"
            });
        }

        // Check patient
        const existingPatient = await Patient.findById(patient);

        if (!existingPatient) {
            return res.status(404).json({
                message: "Patient not found"
            });
        }

        // Check doctor
        const existingDoctor = await User.findOne({
            _id: doctor,
            role: "doctor"
        });

        if (!existingDoctor) {
            return res.status(404).json({
                message: "Doctor not found"
            });
        }

        // Determine appointment status
        const appointmentStatus = status || "pending";

        // Prevent overlapping appointments
        if (["pending", "confirmed"].includes(appointmentStatus)) {
            const conflictingAppointment = await findAppointmentConflict({
                patientId: patient,
                doctorId: doctor,
                date,
                startTime,
                endTime
            });

            if (conflictingAppointment) {
                return res.status(409).json({
                    message: "This appointment conflicts with an existing appointment for the doctor or patient"
                });
            }
        }

        // Create appointment
        const appointment = await Appointment.create({
            patient,
            doctor,
            date,
            startTime,
            endTime,
            reason: reason.trim(),
            status,
            notes
        });

        const populatedAppointment = await populateAppointment(
            Appointment.findById(appointment._id)
        );

        return res.status(201).json({
            message: "Appointment created successfully",
            appointment: populatedAppointment
        });

    } catch (error) {
        return handleError(res, error, "creating appointment");
    }
};

// 2. GET all appointments
const getAllAppointments = async (req, res) => {
    try {
        const appointments = await populateAppointment(
            Appointment.find()
        );

        return res.status(200).json({
            count: appointments.length,
            appointments
        });

    } catch (error) {
        return handleError(res, error, "retrieving appointments");
    }
};

// 3. GET an appointment by ID
const getAppointmentById = async (req, res) => {
    try {
        const { id } = req.params;

        if (!isValidId(id)) {
            return res.status(400).json({
                message: "Invalid appointment ID"
            });
        }

        const appointment = await populateAppointment(
            Appointment.findById(id)
        );

        if (!appointment) {
            return res.status(404).json({
                message: "Appointment not found"
            });
        }

        return res.status(200).json(appointment);

    } catch (error) {
        return handleError(res, error, "retrieving appointment");
    }
};

// 4. UPDATE an appointment
const updateAppointment = async (req, res) => {
    try {
        const { id } = req.params;

        if (!isValidId(id)) {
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

        const body = req.body;

        const allowedFields = [
            "patient",
            "doctor",
            "date",
            "startTime",
            "endTime",
            "reason",
            "status",
            "notes"
        ];

        const updates = {};

        allowedFields.forEach((field) => {
            if (body[field] !== undefined) {
                updates[field] = body[field];
            }
        });

        // Prevent empty updates
        if (Object.keys(updates).length === 0) {
            return res.status(400).json({
                message: "No valid fields provided for update"
            });
        }

        // Validate appointment status if supplied
        const validStatuses = [
            "pending",
            "confirmed",
            "completed",
            "cancelled"
        ];

        if (
            updates.status !== undefined &&
            !validStatuses.includes(updates.status)
        ) {
            return res.status(400).json({
                message: "Invalid appointment status"
            });
        }

        // Determine the resulting values
        const patientId = updates.patient !== undefined
            ? updates.patient
            : existingAppointment.patient;

        const doctorId = updates.doctor !== undefined
            ? updates.doctor
            : existingAppointment.doctor;

        const appointmentDate = updates.date !== undefined
            ? updates.date
            : existingAppointment.date;

        const newStartTime = updates.startTime !== undefined
            ? updates.startTime
            : existingAppointment.startTime;

        const newEndTime = updates.endTime !== undefined
            ? updates.endTime
            : existingAppointment.endTime;

        const newReason = updates.reason !== undefined
            ? updates.reason
            : existingAppointment.reason;

        // Validate patient ID
        if (!isValidId(patientId)) {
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

        // Validate doctor ID
        if (!isValidId(doctorId)) {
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

        // Validate date
        if (!isValidDate(appointmentDate)) {
            return res.status(400).json({
                message: "Invalid appointment date"
            });
        }

        // Validate time range
        if (!isValidTimeRange(newStartTime, newEndTime)) {
            return res.status(400).json({
                message: "Invalid appointment time range"
            });
        }

        // Validate reason
        if (
            typeof newReason !== "string" ||
            !newReason.trim()
        ) {
            return res.status(400).json({
                message: "Appointment reason cannot be empty"
            });
        }

        updates.reason = newReason.trim();

        // Protect appointments linked to medical records
        const MedicalRecord = require("../models/MedicalRecord");

        const existingMedicalRecord = await MedicalRecord.exists({
            appointment: id
        });

        if (existingMedicalRecord) {
            const patientChanged =
                patientId.toString() !==
                existingAppointment.patient.toString();

            const doctorChanged =
                doctorId.toString() !==
                existingAppointment.doctor.toString();

            const dateChanged =
                new Date(appointmentDate).getTime() !==
                new Date(existingAppointment.date).getTime();

            const startTimeChanged =
                newStartTime !== existingAppointment.startTime;

            const endTimeChanged =
                newEndTime !== existingAppointment.endTime;

            if (
                patientChanged ||
                doctorChanged ||
                dateChanged ||
                startTimeChanged ||
                endTimeChanged
            ) {
                return res.status(409).json({
                    message: "Cannot change the scheduling details of an appointment that has a medical record"
                });
            }
        }

        // Determine the resulting appointment status
        const newStatus = updates.status !== undefined
            ? updates.status
            : existingAppointment.status;

        // Prevent overlapping appointments
        if (["pending", "confirmed"].includes(newStatus)) {
            const conflictingAppointment = await findAppointmentConflict({
                patientId,
                doctorId,
                date: appointmentDate,
                startTime: newStartTime,
                endTime: newEndTime,
                excludeAppointmentId: id
            });

            if (conflictingAppointment) {
                return res.status(409).json({
                    message: "This appointment conflicts with an existing appointment for the doctor or patient"
                });
            }
        }

        // Update appointment
        const updatedAppointment = await Appointment.findByIdAndUpdate(
            id,
            { $set: updates },
            {
                new: true,
                runValidators: true
            }
        );

        const populatedAppointment = await populateAppointment(
            Appointment.findById(updatedAppointment._id)
        );

        return res.status(200).json({
            message: "Appointment updated successfully",
            appointment: populatedAppointment
        });

    } catch (error) {
        return handleError(res, error, "updating appointment");
    }
};

// 5. DELETE an appointment
const deleteAppointment = async (req, res) => {
    try {
        const { id } = req.params;

        if (!isValidId(id)) {
            return res.status(400).json({
                message: "Invalid appointment ID"
            });
        }

        // Check whether the appointment exists
        const appointment = await Appointment.findById(id);

        if (!appointment) {
            return res.status(404).json({
                message: "Appointment not found"
            });
        }

        // Check whether a medical record references this appointment
        const MedicalRecord = require("../models/MedicalRecord");

        const existingMedicalRecord = await MedicalRecord.exists({
            appointment: id
        });

        if (existingMedicalRecord) {
            return res.status(409).json({
                message: "Cannot delete this appointment because it has a medical record"
            });
        }

        // Delete appointment
        await Appointment.findByIdAndDelete(id);

        return res.status(200).json({
            message: "Appointment deleted successfully"
        });

    } catch (error) {
        return handleError(res, error, "deleting appointment");
    }
};

module.exports = {
    createAppointment,
    getAllAppointments,
    getAppointmentById,
    updateAppointment,
    deleteAppointment
};
