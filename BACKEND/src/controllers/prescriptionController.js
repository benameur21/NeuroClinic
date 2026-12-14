const mongoose = require("mongoose");

const Prescription = require("../models/Prescription");
const MedicalRecord = require("../models/MedicalRecord");

// Helper: Validate MongoDB ObjectIds
const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

// Helper: Validate date
const isValidDate = (date) => {
    return date !== undefined &&
        date !== null &&
        !Number.isNaN(new Date(date).getTime());
};

// Helper: Validate medication array
const validateMedications = (medications) => {
    if (!Array.isArray(medications) || medications.length === 0) {
        return false;
    }

    return medications.every((medication) =>
        medication &&
        typeof medication === "object" &&
        !Array.isArray(medication) &&
        typeof medication.name === "string" &&
        medication.name.trim() &&
        typeof medication.dosage === "string" &&
        medication.dosage.trim() &&
        typeof medication.frequency === "string" &&
        medication.frequency.trim() &&
        typeof medication.duration === "string" &&
        medication.duration.trim()
    );
};

// Helper: Populate medical record information
const populatePrescription = (query) => {
    return query
        .populate({
            path: "medicalRecord",
            populate: [
                {
                    path: "patient",
                    select: "firstName lastName email phone"
                },
                {
                    path: "doctor",
                    select: "firstName lastName email specialty"
                },
                {
                    path: "appointment",
                    select: "date startTime endTime reason status"
                }
            ]
        });
};

// Helper: Validate medical record
const validateMedicalRecord = async (medicalRecordId) => {
    if (!isValidId(medicalRecordId)) {
        return {
            valid: false,
            status: 400,
            message: "Invalid medical record ID"
        };
    }

    const medicalRecord = await MedicalRecord.findById(
        medicalRecordId
    );

    if (!medicalRecord) {
        return {
            valid: false,
            status: 404,
            message: "Medical record not found"
        };
    }

    return { valid: true };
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

// 1. CREATE a prescription
const createPrescription = async (req, res) => {
    try {
        const {
            medicalRecord,
            medications,
            instructions,
            issueDate
        } = req.body;

        // Validate required fields
        if (!medicalRecord || medications === undefined) {
            return res.status(400).json({
                message: "Medical record and medications are required"
            });
        }

        // Validate medications
        if (!validateMedications(medications)) {
            return res.status(400).json({
                message: "Provide at least one valid medication with name, dosage, frequency and duration"
            });
        }

        // Validate optional instructions
        if (
            instructions !== undefined &&
            instructions !== null &&
            typeof instructions !== "string"
        ) {
            return res.status(400).json({
                message: "Instructions must be a string"
            });
        }

        // Validate issue date
        if (issueDate !== undefined && !isValidDate(issueDate)) {
            return res.status(400).json({
                message: "Invalid prescription issue date"
            });
        }

        // Validate medical record
        const validation = await validateMedicalRecord(
            medicalRecord
        );

        if (!validation.valid) {
            return res.status(validation.status).json({
                message: validation.message
            });
        }

        // Check duplicate prescription
        const existingPrescription = await Prescription.findOne({
            medicalRecord
        });

        if (existingPrescription) {
            return res.status(409).json({
                message: "A prescription already exists for this medical record"
            });
        }

        const prescription = await Prescription.create({
            medicalRecord,
            medications,
            instructions,
            issueDate
        });

        const populatedPrescription = await populatePrescription(
            Prescription.findById(prescription._id)
        );

        res.status(201).json({
            message: "Prescription created successfully",
            prescription: populatedPrescription
        });

    } catch (error) {
        handleError(res, error, "creating prescription");
    }
};

// 2. GET all prescriptions
const getAllPrescriptions = async (req, res) => {
    try {
        const prescriptions = await populatePrescription(
            Prescription.find()
        );

        res.status(200).json({
            count: prescriptions.length,
            prescriptions
        });

    } catch (error) {
        handleError(res, error, "retrieving prescriptions");
    }
};

// 3. GET a prescription by ID
const getPrescriptionById = async (req, res) => {
    try {
        const { id } = req.params;

        if (!isValidId(id)) {
            return res.status(400).json({
                message: "Invalid prescription ID"
            });
        }

        const prescription = await populatePrescription(
            Prescription.findById(id)
        );

        if (!prescription) {
            return res.status(404).json({
                message: "Prescription not found"
            });
        }

        res.status(200).json(prescription);

    } catch (error) {
        handleError(res, error, "retrieving prescription");
    }
};

// 4. UPDATE a prescription
const updatePrescription = async (req, res) => {
    try {
        const { id } = req.params;

        if (!isValidId(id)) {
            return res.status(400).json({
                message: "Invalid prescription ID"
            });
        }

        const existingPrescription = await Prescription.findById(id);

        if (!existingPrescription) {
            return res.status(404).json({
                message: "Prescription not found"
            });
        }

        const allowedFields = [
            "medicalRecord",
            "medications",
            "instructions",
            "issueDate"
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

        // Validate resulting medical record
        const medicalRecordId = updates.medicalRecord !== undefined
            ? updates.medicalRecord
            : existingPrescription.medicalRecord;

        const validation = await validateMedicalRecord(
            medicalRecordId
        );

        if (!validation.valid) {
            return res.status(validation.status).json({
                message: validation.message
            });
        }

        // Validate resulting medications
        const newMedications = updates.medications !== undefined
            ? updates.medications
            : existingPrescription.medications;

        if (!validateMedications(newMedications)) {
            return res.status(400).json({
                message: "Provide at least one valid medication with name, dosage, frequency and duration"
            });
        }

        if (
            updates.instructions !== undefined &&
            updates.instructions !== null &&
            typeof updates.instructions !== "string"
        ) {
            return res.status(400).json({
                message: "Instructions must be a string"
            });
        }

        if (
            updates.issueDate !== undefined &&
            !isValidDate(updates.issueDate)
        ) {
            return res.status(400).json({
                message: "Invalid prescription issue date"
            });
        }

        // Check duplicate medical record usage
        const duplicatePrescription = await Prescription.findOne({
            medicalRecord: medicalRecordId,
            _id: { $ne: id }
        });

        if (duplicatePrescription) {
            return res.status(409).json({
                message: "Another prescription already exists for this medical record"
            });
        }

        const updatedPrescription = await Prescription.findByIdAndUpdate(
            id,
            { $set: updates },
            {
                new: true,
                runValidators: true
            }
        );

        const populatedPrescription = await populatePrescription(
            Prescription.findById(updatedPrescription._id)
        );

        res.status(200).json({
            message: "Prescription updated successfully",
            prescription: populatedPrescription
        });

    } catch (error) {
        handleError(res, error, "updating prescription");
    }
};

// 5. DELETE a prescription
const deletePrescription = async (req, res) => {
    try {
        const { id } = req.params;

        if (!isValidId(id)) {
            return res.status(400).json({
                message: "Invalid prescription ID"
            });
        }

        const prescription = await Prescription.findByIdAndDelete(id);

        if (!prescription) {
            return res.status(404).json({
                message: "Prescription not found"
            });
        }

        res.status(200).json({
            message: "Prescription deleted successfully"
        });

    } catch (error) {
        handleError(res, error, "deleting prescription");
    }
};

module.exports = {
    createPrescription,
    getAllPrescriptions,
    getPrescriptionById,
    updatePrescription,
    deletePrescription
};
