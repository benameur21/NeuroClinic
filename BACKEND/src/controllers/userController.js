const mongoose = require("mongoose");

const User = require("../models/User");
const Patient = require("../models/Patient");
const Appointment = require("../models/Appointment");
const MedicalRecord = require("../models/MedicalRecord");

const validRoles = [
    "admin",
    "doctor",
    "receptionist",
    "patient"
];

// Helper: Validate MongoDB ObjectIds
const isValidId = (id) => {
    return typeof id === "string" &&
        mongoose.Types.ObjectId.isValid(id);
};

// Helper: Compare IDs
const sameId = (id1, id2) => {
    return id1 && id2 &&
        id1.toString() === id2.toString();
};

// Helper: Validate email format
const isValidEmail = (email) => {
    return typeof email === "string" &&
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
};

// Helper: Populate assigned patients without exposing passwords
const populateUser = (query) => {
    return query
        .select("-password")
        .populate("patients", "firstName lastName email phone");
};

// Helper: Handle common database errors
const handleError = (res, error, action) => {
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
            message: "A user with this email already exists"
        });
    }

    console.error(`${action}:`, error);

    return res.status(500).json({
        message: `An unexpected error occurred while ${action}`
    });
};

// Helper: Normalize optional text fields
const normalizeOptionalText = (value) => {
    if (value === undefined || value === null) {
        return value;
    }

    if (typeof value !== "string") {
        return null;
    }

    return value.trim();
};

// Helper: Check whether a doctor has linked data
const doctorHasLinkedData = async (doctor) => {
    const hasAppointments = await Appointment.exists({
        doctor: doctor._id
    });

    if (hasAppointments) {
        return true;
    }

    const hasMedicalRecords = await MedicalRecord.exists({
        doctor: doctor._id
    });

    if (hasMedicalRecords) {
        return true;
    }

    const hasAssignedPatients =
        doctor.patients.length > 0 ||
        await Patient.exists({ doctors: doctor._id });

    return Boolean(hasAssignedPatients);
};

// 1. CREATE a user
const createUser = async (req, res) => {
    try {
        const {
            firstName,
            lastName,
            email,
            password,
            phone,
            role,
            specialty
        } = req.body;

        // Validate required fields
        if (
            typeof firstName !== "string" ||
            !firstName.trim() ||
            typeof lastName !== "string" ||
            !lastName.trim() ||
            typeof email !== "string" ||
            !email.trim() ||
            typeof password !== "string" ||
            password.length < 8
        ) {
            return res.status(400).json({
                message: "First name, last name, valid email and a password of at least 8 characters are required"
            });
        }

        // Validate email
        if (!isValidEmail(email)) {
            return res.status(400).json({
                message: "Please provide a valid email address"
            });
        }

        // Validate role
        if (role !== undefined && !validRoles.includes(role)) {
            return res.status(400).json({
                message: "Invalid user role"
            });
        }

        // Validate optional fields
        if (
            phone !== undefined &&
            phone !== null &&
            typeof phone !== "string"
        ) {
            return res.status(400).json({
                message: "Phone must be a string"
            });
        }

        if (
            specialty !== undefined &&
            specialty !== null &&
            typeof specialty !== "string"
        ) {
            return res.status(400).json({
                message: "Specialty must be a string"
            });
        }

        const finalRole = role || "patient";

        // Doctors must have a specialty
        if (
            finalRole === "doctor" &&
            (
                typeof specialty !== "string" ||
                !specialty.trim()
            )
        ) {
            return res.status(400).json({
                message: "A specialty is required for doctor accounts"
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        // Check duplicate email
        const existingUser = await User.findOne({
            email: normalizedEmail
        });

        if (existingUser) {
            return res.status(409).json({
                message: "A user with this email already exists"
            });
        }

        const user = await User.create({
            firstName: firstName.trim(),
            lastName: lastName.trim(),
            email: normalizedEmail,
            password,
            phone: phone ? phone.trim() : phone,
            role: finalRole,
            specialty: specialty ? specialty.trim() : specialty
        });

        const safeUser = await populateUser(
            User.findById(user._id)
        );

        return res.status(201).json({
            message: "User created successfully",
            user: safeUser
        });

    } catch (error) {
        return handleError(res, error, "creating user");
    }
};

// 2. GET all users
const getAllUsers = async (req, res) => {
    try {
        const users = await populateUser(User.find());

        return res.status(200).json({
            count: users.length,
            users
        });

    } catch (error) {
        return handleError(res, error, "retrieving users");
    }
};

// 3. GET a user by ID
const getUserById = async (req, res) => {
    try {
        const { id } = req.params;

        if (!isValidId(id)) {
            return res.status(400).json({
                message: "Invalid user ID"
            });
        }

        const user = await populateUser(
            User.findById(id)
        );

        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        return res.status(200).json(user);

    } catch (error) {
        return handleError(res, error, "retrieving user");
    }
};

// 4. UPDATE a user
const updateUser = async (req, res) => {
    try {
        const { id } = req.params;

        if (!isValidId(id)) {
            return res.status(400).json({
                message: "Invalid user ID"
            });
        }

        const existingUser = await User.findById(id);

        if (!existingUser) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        // Only these fields can be updated here
        const allowedFields = [
            "firstName",
            "lastName",
            "email",
            "password",
            "phone",
            "role",
            "specialty"
        ];

        const updates = {};

        for (const field of allowedFields) {
            if (req.body[field] !== undefined) {
                updates[field] = req.body[field];
            }
        }

        if (Object.keys(updates).length === 0) {
            return res.status(400).json({
                message: "No valid fields provided for update"
            });
        }

        // Validate and normalize names
        for (const field of ["firstName", "lastName"]) {
            if (updates[field] !== undefined) {
                if (
                    typeof updates[field] !== "string" ||
                    !updates[field].trim()
                ) {
                    return res.status(400).json({
                        message: `${field} cannot be empty`
                    });
                }

                updates[field] = updates[field].trim();
            }
        }

        // Validate and normalize email
        if (updates.email !== undefined) {
            if (!isValidEmail(updates.email)) {
                return res.status(400).json({
                    message: "Please provide a valid email address"
                });
            }

            updates.email = updates.email.trim().toLowerCase();

            const emailExists = await User.findOne({
                email: updates.email,
                _id: { $ne: id }
            });

            if (emailExists) {
                return res.status(409).json({
                    message: "Email already belongs to another user"
                });
            }
        }

        // Validate password
        if (updates.password !== undefined) {
            if (
                typeof updates.password !== "string" ||
                updates.password.length < 8
            ) {
                return res.status(400).json({
                    message: "Password must contain at least 8 characters"
                });
            }
        }

        // Validate optional text fields
        for (const field of ["phone", "specialty"]) {
            if (updates[field] !== undefined) {
                const normalizedValue = normalizeOptionalText(
                    updates[field]
                );

                if (normalizedValue === null) {
                    return res.status(400).json({
                        message: `${field} must be a string`
                    });
                }

                updates[field] = normalizedValue;
            }
        }

        // Validate role
        if (
            updates.role !== undefined &&
            !validRoles.includes(updates.role)
        ) {
            return res.status(400).json({
                message: "Invalid user role"
            });
        }

        const resultingRole = updates.role || existingUser.role;
        const resultingSpecialty =
            updates.specialty !== undefined
                ? updates.specialty
                : existingUser.specialty;

        // Doctors must have a specialty
        if (
            resultingRole === "doctor" &&
            (
                typeof resultingSpecialty !== "string" ||
                !resultingSpecialty.trim()
            )
        ) {
            return res.status(400).json({
                message: "A specialty is required for doctor accounts"
            });
        }

        // Protect relationships when changing a user's role
        if (
            updates.role !== undefined &&
            updates.role !== existingUser.role
        ) {
            if (existingUser.role === "doctor") {
                const hasLinkedData = await doctorHasLinkedData(
                    existingUser
                );

                if (hasLinkedData) {
                    return res.status(409).json({
                        message: "Cannot change this doctor's role because they have appointments, medical records or assigned patients"
                    });
                }
            }

            if (updates.role !== "patient") {
                const linkedPatient = await Patient.exists({
                    account: id
                });

                if (linkedPatient) {
                    return res.status(409).json({
                        message: "Cannot change this user's role because they are linked to a patient record"
                    });
                }
            }
        }

        // Apply updates to existing document
        Object.assign(existingUser, updates);

        // Save triggers password hashing middleware
        const updatedUser = await existingUser.save();

        const safeUser = await populateUser(
            User.findById(updatedUser._id)
        );

        return res.status(200).json({
            message: "User updated successfully",
            user: safeUser
        });

    } catch (error) {
        return handleError(res, error, "updating user");
    }
};

// 5. DELETE a user
const deleteUser = async (req, res) => {
    try {
        const { id } = req.params;

        if (!isValidId(id)) {
            return res.status(400).json({
                message: "Invalid user ID"
            });
        }

        const user = await User.findById(id);

        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        // Protect linked patient account
        const linkedPatient = await Patient.exists({
            account: id
        });

        if (linkedPatient) {
            return res.status(409).json({
                message: "Cannot delete this user because they are linked to a patient record"
            });
        }

        // Protect appointments
        const existingAppointments = await Appointment.exists({
            doctor: id
        });

        if (existingAppointments) {
            return res.status(409).json({
                message: "Cannot delete this user because they have appointments"
            });
        }

        // Protect medical records
        const existingMedicalRecords = await MedicalRecord.exists({
            doctor: id
        });

        if (existingMedicalRecords) {
            return res.status(409).json({
                message: "Cannot delete this user because they have medical records"
            });
        }

        // Protect assigned patients
        const hasAssignedPatients =
            user.patients.length > 0 ||
            await Patient.exists({ doctors: id });

        if (hasAssignedPatients) {
            return res.status(409).json({
                message: "Cannot delete this user because they have assigned patients"
            });
        }

        await User.findByIdAndDelete(id);

        return res.status(200).json({
            message: "User deleted successfully"
        });

    } catch (error) {
        return handleError(res, error, "deleting user");
    }
};

// 6. ASSIGN a patient to a doctor
const assignPatientToDoctor = async (req, res) => {
    try {
        const { doctorId, patientId } = req.params;

        if (!isValidId(doctorId) || !isValidId(patientId)) {
            return res.status(400).json({
                message: "Invalid doctor ID or patient ID"
            });
        }

        const doctor = await User.findById(doctorId);

        if (!doctor) {
            return res.status(404).json({
                message: "Doctor not found"
            });
        }

        if (doctor.role !== "doctor") {
            return res.status(400).json({
                message: "This user is not a doctor"
            });
        }

        const patient = await Patient.findById(patientId);

        if (!patient) {
            return res.status(404).json({
                message: "Patient not found"
            });
        }

        const doctorHasPatient = doctor.patients.some(
            (id) => sameId(id, patientId)
        );

        const patientHasDoctor = patient.doctors.some(
            (id) => sameId(id, doctorId)
        );

        // Reject inconsistent relationship state
        if (doctorHasPatient || patientHasDoctor) {
            if (doctorHasPatient && patientHasDoctor) {
                return res.status(409).json({
                    message: "This patient is already assigned to this doctor"
                });
            }

            return res.status(409).json({
                message: "Relationship is inconsistent. Please reconcile the existing assignment before retrying."
            });
        }

        // Add relationship to doctor's side
        await User.updateOne(
            { _id: doctorId },
            { $addToSet: { patients: patientId } }
        );

        try {
            // Add relationship to patient's side
            await Patient.updateOne(
                { _id: patientId },
                { $addToSet: { doctors: doctorId } }
            );
        } catch (error) {
            await User.updateOne(
                { _id: doctorId },
                { $pull: { patients: patientId } }
            );

            throw error;
        }

        const updatedDoctor = await populateUser(
            User.findById(doctorId)
        );

        const updatedPatient = await Patient.findById(patientId)
            .populate("doctors", "firstName lastName email specialty");

        return res.status(200).json({
            message: "Patient assigned to doctor successfully",
            doctor: updatedDoctor,
            patient: updatedPatient
        });

    } catch (error) {
        return handleError(res, error, "assigning patient to doctor");
    }
};

// 7. REMOVE a patient from a doctor
const removePatientFromDoctor = async (req, res) => {
    try {
        const { doctorId, patientId } = req.params;

        if (!isValidId(doctorId) || !isValidId(patientId)) {
            return res.status(400).json({
                message: "Invalid doctor ID or patient ID"
            });
        }

        const doctor = await User.findById(doctorId);

        if (!doctor) {
            return res.status(404).json({
                message: "Doctor not found"
            });
        }

        if (doctor.role !== "doctor") {
            return res.status(400).json({
                message: "This user is not a doctor"
            });
        }

        const patient = await Patient.findById(patientId);

        if (!patient) {
            return res.status(404).json({
                message: "Patient not found"
            });
        }

        const doctorHasPatient = doctor.patients.some(
            (id) => sameId(id, patientId)
        );

        const patientHasDoctor = patient.doctors.some(
            (id) => sameId(id, doctorId)
        );

        if (!doctorHasPatient && !patientHasDoctor) {
            return res.status(404).json({
                message: "This patient is not assigned to this doctor"
            });
        }

        // Remove from doctor's side
        await User.updateOne(
            { _id: doctorId },
            { $pull: { patients: patientId } }
        );

        try {
            // Remove from patient's side
            await Patient.updateOne(
                { _id: patientId },
                { $pull: { doctors: doctorId } }
            );
        } catch (error) {
            if (doctorHasPatient) {
                await User.updateOne(
                    { _id: doctorId },
                    { $addToSet: { patients: patientId } }
                );
            }

            throw error;
        }

        const updatedDoctor = await populateUser(
            User.findById(doctorId)
        );

        const updatedPatient = await Patient.findById(patientId)
            .populate("doctors", "firstName lastName email specialty");

        return res.status(200).json({
            message: "Patient removed from doctor successfully",
            doctor: updatedDoctor,
            patient: updatedPatient
        });

    } catch (error) {
        return handleError(res, error, "removing patient from doctor");
    }
};



// 8. GET all doctors
const getAllDoctors = async (req, res) => {
    try {
        const doctors = await User.find({
            role: "doctor"
        })
            .select("firstName lastName email phone specialty");

        return res.status(200).json({
            count: doctors.length,
            doctors
        });

    } catch (error) {
        return handleError(res, error, "retrieving doctors");
    }
};

module.exports = {
    createUser,
    getAllUsers,
    getUserById,
    getAllDoctors,
    updateUser,
    deleteUser,
    assignPatientToDoctor,
    removePatientFromDoctor
};
