
const mongoose = require("mongoose");

const Prescription = require("../models/Prescription");
const MedicalRecord = require("../models/MedicalRecord");

// Helper: Validate MongoDB ObjectIds
const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

// Helper: Validate dates
const isValidDate = (date) => {
    return (
        date !== undefined &&
        date !== null &&
        !Number.isNaN(new Date(date).getTime())
    );
};

// Helper: Validate and normalize medication array
const validateMedications = (medications) => {
    if (!Array.isArray(medications) || medications.length === 0) {
        return null;
    }

    const normalizedMedications = [];

    for (const medication of medications) {
        if (
            !medication ||
            typeof medication !== "object" ||
            Array.isArray(medication) ||
            typeof medication.name !== "string" ||
            !medication.name.trim() ||
            typeof medication.dosage !== "string" ||
            !medication.dosage.trim() ||
            typeof medication.frequency !== "string" ||
            !medication.frequency.trim() ||
            typeof medication.duration !== "string" ||
            !medication.duration.trim()
        ) {
            return null;
        }

        normalizedMedications.push({
            name: medication.name.trim(),
            dosage: medication.dosage.trim(),
            frequency: medication.frequency.trim(),
            duration: medication.duration.trim()
        });
    }

    return normalizedMedications;
};

// Helper: Populate prescription and related medical record information
const populatePrescription = (query) => {
    return query.populate({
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

    return {
        valid: true,
        medicalRecord
    };
};

// Helper: Validate prescription issue date
const validateIssueDate = (issueDate, consultationDate) => {
    if (!isValidDate(issueDate)) {
        return false;
    }

    return (
        new Date(issueDate).getTime() >=
        new Date(consultationDate).getTime()
    );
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

        // Validate and normalize medications
        const normalizedMedications = validateMedications(
            medications
        );

        if (!normalizedMedications) {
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

        // Validate medical record
        const validation = await validateMedicalRecord(
            medicalRecord
        );

        if (!validation.valid) {
            return res.status(validation.status).json({
                message: validation.message
            });
        }

        // Use the model default when issueDate is not provided
        const finalIssueDate = issueDate !== undefined
            ? issueDate
            : new Date();

        // Validate issue date against consultation date
        if (
            !validateIssueDate(
                finalIssueDate,
                validation.medicalRecord.consultationDate
            )
        ) {
            return res.status(400).json({
                message: "Prescription issue date cannot be before the consultation date or invalid"
            });
        }

        // Check whether a prescription already exists
        const existingPrescription = await Prescription.findOne({
            medicalRecord
        });

        if (existingPrescription) {
            return res.status(409).json({
                message: "A prescription already exists for this medical record"
            });
        }

        // Create prescription
        const prescription = await Prescription.create({
            medicalRecord,
            medications: normalizedMedications,
            instructions:
                typeof instructions === "string"
                    ? instructions.trim()
                    : instructions,
            issueDate: finalIssueDate
        });

        // Return populated prescription
        const populatedPrescription = await populatePrescription(
            Prescription.findById(prescription._id)
        );

        return res.status(201).json({
            message: "Prescription created successfully",
            prescription: populatedPrescription
        });

    } catch (error) {
        return handleError(res, error, "creating prescription");
    }
};

// 2. GET all prescriptions
const getAllPrescriptions = async (req, res) => {
    try {
        const prescriptions = await populatePrescription(
            Prescription.find()
        );

        return res.status(200).json({
            count: prescriptions.length,
            prescriptions
        });

    } catch (error) {
        return handleError(res, error, "retrieving prescriptions");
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

        return res.status(200).json(prescription);

    } catch (error) {
        return handleError(res, error, "retrieving prescription");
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

        // Only allow these fields to be updated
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

        // Determine resulting medical record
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
        if (updates.medications !== undefined) {
            const normalizedMedications = validateMedications(
                updates.medications
            );

            if (!normalizedMedications) {
                return res.status(400).json({
                    message: "Provide at least one valid medication with name, dosage, frequency and duration"
                });
            }

            updates.medications = normalizedMedications;
        }

        // Validate optional instructions
        if (
            updates.instructions !== undefined &&
            updates.instructions !== null &&
            typeof updates.instructions !== "string"
        ) {
            return res.status(400).json({
                message: "Instructions must be a string"
            });
        }

        if (typeof updates.instructions === "string") {
            updates.instructions = updates.instructions.trim();
        }

        // Determine resulting issue date
        const issueDate = updates.issueDate !== undefined
            ? updates.issueDate
            : existingPrescription.issueDate;

        // Validate issue date against the resulting medical record
        if (
            !validateIssueDate(
                issueDate,
                validation.medicalRecord.consultationDate
            )
        ) {
            return res.status(400).json({
                message: "Prescription issue date cannot be before the consultation date or invalid"
            });
        }

        // Check whether another prescription uses this medical record
        const duplicatePrescription = await Prescription.findOne({
            medicalRecord: medicalRecordId,
            _id: { $ne: id }
        });

        if (duplicatePrescription) {
            return res.status(409).json({
                message: "Another prescription already exists for this medical record"
            });
        }

        // Update prescription
        const updatedPrescription = await Prescription.findByIdAndUpdate(
            id,
            { $set: updates },
            {
                new: true,
                runValidators: true
            }
        );

        // Return populated prescription
        const populatedPrescription = await populatePrescription(
            Prescription.findById(updatedPrescription._id)
        );

        return res.status(200).json({
            message: "Prescription updated successfully",
            prescription: populatedPrescription
        });

    } catch (error) {
        return handleError(res, error, "updating prescription");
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

        const prescription = await Prescription.findById(id);

        if (!prescription) {
            return res.status(404).json({
                message: "Prescription not found"
            });
        }

        await Prescription.findByIdAndDelete(id);

        return res.status(200).json({
            message: "Prescription deleted successfully"
        });

    } catch (error) {
        return handleError(res, error, "deleting prescription");
    }
};

module.exports = {
    createPrescription,
    getAllPrescriptions,
    getPrescriptionById,
    updatePrescription,
    deletePrescription
};
