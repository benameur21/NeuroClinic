const mongoose = require("mongoose");

const Appointment = require("../models/Appointment");
const Patient = require("../models/Patient");
const User = require("../models/User");
const MedicalRecord = require("../models/MedicalRecord");

// Helper: Validate MongoDB ObjectIds
const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

// Helper: Convert IDs to comparable strings
const sameId = (id1, id2) => {
    const firstId = id1?._id || id1;
    const secondId = id2?._id || id2;

    return Boolean(
        firstId &&
        secondId &&
        firstId.toString() === secondId.toString()
    );
};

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

    const dayStart = new Date(Date.UTC(
        appointmentDate.getUTCFullYear(),
        appointmentDate.getUTCMonth(),
        appointmentDate.getUTCDate()
    ));

    const dayEnd = new Date(dayStart);
    dayEnd.setUTCDate(dayEnd.getUTCDate() + 1);

    const query = {
        date: {
            $gte: dayStart,
            $lt: dayEnd
        },
        status: {
            $in: ["pending", "confirmed"]
        },
        $or: [
            { doctor: doctorId },
            { patient: patientId }
        ],
        startTime: { $lt: endTime },
        endTime: { $gt: startTime }
    };

    if (excludeAppointmentId) {
        query._id = { $ne: excludeAppointmentId };
    }

    return Appointment.findOne(query);
};

// Helper: Find the Patient profile linked to the logged-in patient account
const getOwnPatientProfile = async (userId) => {
    return Patient.findOne({
        account: userId
    });
};

// Helper: Check whether a doctor is assigned to a patient
const isDoctorAssignedToPatient = (patient, doctorId) => {
    return patient.doctors.some(
        (assignedDoctorId) => sameId(assignedDoctorId, doctorId)
    );
};

// Helper: Check appointment access
const canAccessAppointment = (appointment, user) => {
    if (user.role === "admin" || user.role === "receptionist") {
        return true;
    }

    if (user.role === "doctor") {
        return sameId(appointment.doctor, user._id);
    }

    if (user.role === "patient") {
        return sameId(
            appointment.patient.account,
            user._id
        );
    }

    return false;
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
            notes
        } = req.body;

        // Validate required fields
        if (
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

        let patientId;
        let doctorId;

        // PATIENT: Force the patient ID from their own account
        if (req.user.role === "patient") {
            const ownPatient = await getOwnPatientProfile(req.user._id);

            if (!ownPatient) {
                return res.status(404).json({
                    message: "Your patient profile has not been created or linked yet"
                });
            }

            patientId = ownPatient._id;

            // Patients can choose only an assigned doctor
            if (!doctor || !isValidId(doctor)) {
                return res.status(400).json({
                    message: "Please provide a valid doctor ID"
                });
            }

            doctorId = doctor;

            if (!isDoctorAssignedToPatient(ownPatient, doctorId)) {
                return res.status(403).json({
                    message: "You can only book appointments with your assigned doctors"
                });
            }
        }

        // DOCTOR: Force the doctor ID from their authenticated account
        else if (req.user.role === "doctor") {
            doctorId = req.user._id;

            if (!patient || !isValidId(patient)) {
                return res.status(400).json({
                    message: "Please provide a valid patient ID"
                });
            }

            patientId = patient;

            const assignedPatient = await Patient.findOne({
                _id: patientId,
                doctors: req.user._id
            });

            if (!assignedPatient) {
                return res.status(403).json({
                    message: "You can only create appointments for your assigned patients"
                });
            }
        }

        // ADMIN / RECEPTIONIST: Use the supplied IDs
        else {
            if (
                !patient ||
                !doctor ||
                !isValidId(patient) ||
                !isValidId(doctor)
            ) {
                return res.status(400).json({
                    message: "Invalid patient or doctor ID"
                });
            }

            patientId = patient;
            doctorId = doctor;
        }

        // Check patient
        const existingPatient = await Patient.findById(patientId);

        if (!existingPatient) {
            return res.status(404).json({
                message: "Patient not found"
            });
        }

        // Check doctor
        const existingDoctor = await User.findOne({
            _id: doctorId,
            role: "doctor"
        });

        if (!existingDoctor) {
            return res.status(404).json({
                message: "Doctor not found"
            });
        }

        // Patients cannot choose their own appointment status
        const appointmentStatus = "pending";

        // Prevent overlapping appointments
        const conflictingAppointment = await findAppointmentConflict({
            patientId,
            doctorId,
            date,
            startTime,
            endTime
        });

        if (conflictingAppointment) {
            return res.status(409).json({
                message: "This appointment conflicts with an existing appointment for the doctor or patient"
            });
        }

        // Create appointment
        const appointment = await Appointment.create({
            patient: patientId,
            doctor: doctorId,
            date,
            startTime,
            endTime,
            reason: reason.trim(),
            status: appointmentStatus,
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
        let appointmentQuery = {};

        // Doctors see only their own appointments
        if (req.user.role === "doctor") {
            appointmentQuery.doctor = req.user._id;
        }

        // Patients see only appointments linked to their Patient profile
        else if (req.user.role === "patient") {
            const ownPatient = await getOwnPatientProfile(req.user._id);

            if (!ownPatient) {
                return res.status(404).json({
                    message: "Your patient profile has not been created or linked yet"
                });
            }

            appointmentQuery.patient = ownPatient._id;
        }

        // Admins and receptionists can see all appointments
        const appointments = await populateAppointment(
            Appointment.find(appointmentQuery)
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

        // Retrieve the appointment with its patient populated
        const appointment = await Appointment.findById(id)
            .populate("patient", "firstName lastName email phone account")
            .populate("doctor", "firstName lastName email specialty");

        if (!appointment) {
            return res.status(404).json({
                message: "Appointment not found"
            });
        }

        // Enforce ownership
        if (!canAccessAppointment(appointment, req.user)) {
            return res.status(403).json({
                message: "You are not authorized to access this appointment"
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

        // Doctors can only update their own appointments
        if (
            req.user.role === "doctor" &&
            !sameId(existingAppointment.doctor, req.user._id)
        ) {
            return res.status(403).json({
                message: "You are not authorized to update this appointment"
            });
        }

        // Only admins, receptionists, and assigned doctors can update
        if (
            !["admin", "receptionist", "doctor"].includes(req.user.role)
        ) {
            return res.status(403).json({
                message: "You are not authorized to update appointments"
            });
        }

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
            if (req.body[field] !== undefined) {
                updates[field] = req.body[field];
            }
        });

        if (Object.keys(updates).length === 0) {
            return res.status(400).json({
                message: "No valid fields provided for update"
            });
        }

        // Doctors can only change status and notes
        if (req.user.role === "doctor") {
            const doctorAllowedFields = ["status", "notes"];

            const forbiddenFields = Object.keys(updates).filter(
                (field) => !doctorAllowedFields.includes(field)
            );

            if (forbiddenFields.length > 0) {
                return res.status(403).json({
                    message: "Doctors can only update appointment status and notes"
                });
            }
        }

        // Determine resulting values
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

        // Validate appointment status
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

        // Prevent changing scheduling details after a medical record exists
        const existingMedicalRecord = await MedicalRecord.exists({
            appointment: id
        });

        if (existingMedicalRecord) {
            const patientChanged = !sameId(
                patientId,
                existingAppointment.patient
            );

            const doctorChanged = !sameId(
                doctorId,
                existingAppointment.doctor
            );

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
                    message: "Cannot change scheduling details of an appointment that has a medical record"
                });
            }
        }

        // Determine resulting status
        const newStatus = updates.status !== undefined
            ? updates.status
            : existingAppointment.status;

        // Check scheduling conflicts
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

        const appointment = await Appointment.findById(id);

        if (!appointment) {
            return res.status(404).json({
                message: "Appointment not found"
            });
        }

        // Check whether a medical record references this appointment
        const existingMedicalRecord = await MedicalRecord.exists({
            appointment: id
        });

        if (existingMedicalRecord) {
            return res.status(409).json({
                message: "Cannot delete this appointment because it has a medical record"
            });
        }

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
