const mongoose = require("mongoose");

const Prescription = require("../models/Prescription");
const MedicalRecord = require("../models/MedicalRecord");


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


// Helper: Validate medical record ID
const validateMedicalRecord = async (medicalRecordId) => {

    if (!mongoose.Types.ObjectId.isValid(medicalRecordId)) {
        return {
            valid: false,
            status: 400,
            message: "Invalid medical record ID"
        };
    }

    const medicalRecord = await MedicalRecord.findById(medicalRecordId);

    if (!medicalRecord) {
        return {
            valid: false,
            status: 404,
            message: "Medical record not found"
        };
    }

    return {
        valid: true
    };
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

        // Validate medical record
        const validation = await validateMedicalRecord(medicalRecord);

        if (!validation.valid) {
            return res.status(validation.status).json({
                message: validation.message
            });
        }

        // Check whether a prescription already exists for this medical record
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
        res.status(500).json({
            message: "Error creating prescription",
            error: error.message
        });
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
        res.status(500).json({
            message: "Error retrieving prescriptions",
            error: error.message
        });
    }
};


// 3. GET a prescription by ID
const getPrescriptionById = async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({
                message: "Invalid prescription ID"
            });
        }

        const prescription = await populatePrescription(
            Prescription.findById(req.params.id)
        );

        if (!prescription) {
            return res.status(404).json({
                message: "Prescription not found"
            });
        }

        res.status(200).json(prescription);

    } catch (error) {
        res.status(500).json({
            message: "Error retrieving prescription",
            error: error.message
        });
    }
};


// 4. UPDATE a prescription
const updatePrescription = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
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

        const {
            medicalRecord,
            medications,
            instructions,
            issueDate
        } = req.body;

        // Use existing medical record if not provided
        const medicalRecordId = medicalRecord || existingPrescription.medicalRecord;

        // Validate medical record
        const validation = await validateMedicalRecord(medicalRecordId);

        if (!validation.valid) {
            return res.status(validation.status).json({
                message: validation.message
            });
        }

        // Check whether another prescription already uses this medical record
        const duplicatePrescription = await Prescription.findOne({
            medicalRecord: medicalRecordId,
            _id: { $ne: id }
        });

        if (duplicatePrescription) {
            return res.status(409).json({
                message: "Another prescription already exists for this medical record"
            });
        }

        // Build partial update
        const updates = {};

        if (medicalRecord !== undefined) updates.medicalRecord = medicalRecordId;
        if (medications !== undefined) updates.medications = medications;
        if (instructions !== undefined) updates.instructions = instructions;
        if (issueDate !== undefined) updates.issueDate = issueDate;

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
        res.status(500).json({
            message: "Error updating prescription",
            error: error.message
        });
    }
};


// 5. DELETE a prescription
const deletePrescription = async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({
                message: "Invalid prescription ID"
            });
        }

        const prescription = await Prescription.findByIdAndDelete(
            req.params.id
        );

        if (!prescription) {
            return res.status(404).json({
                message: "Prescription not found"
            });
        }

        res.status(200).json({
            message: "Prescription deleted successfully"
        });

    } catch (error) {
        res.status(500).json({
            message: "Error deleting prescription",
            error: error.message
        });
    }
};


// Export controller functions
module.exports = {
    createPrescription,
    getAllPrescriptions,
    getPrescriptionById,
    updatePrescription,
    deletePrescription
};
