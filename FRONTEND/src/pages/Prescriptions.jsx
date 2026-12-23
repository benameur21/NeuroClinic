
import { useEffect, useState } from "react";
import { useSelector } from "react-redux";

import {
    Search,
    Pill,
    UserRound,
    Stethoscope,
    CalendarDays,
    Clock,
    FileText,
    Plus,
    X,
    Save,
    Trash2,
    Eye,
    Pencil
} from "lucide-react";

import {
    getPrescriptions,
    getPrescriptionById,
    getMedicalRecords,
    createPrescription,
    updatePrescription,
    deletePrescription
} from "../services/dashboardService";

function Prescriptions() {
    const user = useSelector((state) => state.auth.user);

    const [prescriptions, setPrescriptions] = useState([]);
    const [medicalRecords, setMedicalRecords] = useState([]);

    const [searchTerm, setSearchTerm] = useState("");
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState("");

    // Create and edit form
    const [showForm, setShowForm] = useState(false);
    const [editingPrescription, setEditingPrescription] = useState(null);
    const [isSaving, setIsSaving] = useState(false);
    const [formError, setFormError] = useState("");
    const [successMessage, setSuccessMessage] = useState("");

    // Details modal
    const [selectedPrescription, setSelectedPrescription] = useState(null);
    const [isLoadingDetails, setIsLoadingDetails] = useState(false);
    const [detailsError, setDetailsError] = useState("");

    // Delete confirmation
    const [prescriptionToDelete, setPrescriptionToDelete] = useState(null);
    const [isDeleting, setIsDeleting] = useState(false);
    const [deleteError, setDeleteError] = useState("");

    const [formData, setFormData] = useState({
        medicalRecord: "",
        issueDate: new Date().toISOString().split("T")[0],
        instructions: "",
        medications: [
            {
                name: "",
                dosage: "",
                frequency: "",
                duration: ""
            }
        ]
    });

    const canCreate =
        user?.role === "admin" || user?.role === "doctor";

    const canEdit =
        user?.role === "admin" || user?.role === "doctor";

    const canDelete = user?.role === "admin";

    // Load prescriptions and medical records
    useEffect(() => {
        let isMounted = true;

        const fetchPageData = async () => {
            try {
                const [prescriptionsData, recordsData] = await Promise.all([
                    getPrescriptions(),
                    getMedicalRecords()
                ]);

                if (isMounted) {
                    setPrescriptions(prescriptionsData.prescriptions || []);
                    setMedicalRecords(recordsData.medicalRecords || []);
                    setError("");
                }
            } catch (error) {
                if (isMounted) {
                    setError(
                        error.response?.data?.message ||
                        "Unable to load prescriptions."
                    );
                }
            } finally {
                if (isMounted) {
                    setIsLoading(false);
                }
            }
        };

        fetchPageData();

        return () => {
            isMounted = false;
        };
    }, []);

    // Refresh prescriptions
    const refreshPrescriptions = async () => {
        const data = await getPrescriptions();
        setPrescriptions(data.prescriptions || []);
    };

    // Format dates for display
    const formatDate = (date) => {
        if (!date) return "Not specified";

        return new Date(date).toLocaleDateString("en-GB", {
            day: "2-digit",
            month: "short",
            year: "numeric"
        });
    };

    // Format a date for the date input
    const formatDateForInput = (date) => {
        if (!date) return "";

        const parsedDate = new Date(date);

        if (Number.isNaN(parsedDate.getTime())) return "";

        const year = parsedDate.getFullYear();
        const month = String(parsedDate.getMonth() + 1).padStart(2, "0");
        const day = String(parsedDate.getDate()).padStart(2, "0");

        return `${year}-${month}-${day}`;
    };

    // Search prescriptions
    const filteredPrescriptions = prescriptions.filter((prescription) => {
        const medicalRecord = prescription.medicalRecord;

        const patientName = medicalRecord?.patient
            ? `${medicalRecord.patient.firstName} ${medicalRecord.patient.lastName}`
            : "";

        const doctorName = medicalRecord?.doctor
            ? `${medicalRecord.doctor.firstName} ${medicalRecord.doctor.lastName}`
            : "";

        const medicationNames = (prescription.medications || [])
            .map((medication) => medication.name)
            .join(" ");

        const searchValue = searchTerm.toLowerCase();

        return (
            patientName.toLowerCase().includes(searchValue) ||
            doctorName.toLowerCase().includes(searchValue) ||
            (medicalRecord?.diagnosis || "")
                .toLowerCase()
                .includes(searchValue) ||
            medicationNames.toLowerCase().includes(searchValue)
        );
    });

    // Update general form fields
    const handleFormChange = (event) => {
        const { name, value } = event.target;

        setFormData((previousData) => ({
            ...previousData,
            [name]: value
        }));
    };

    // Update a medication field
    const handleMedicationChange = (index, event) => {
        const { name, value } = event.target;

        setFormData((previousData) => ({
            ...previousData,
            medications: previousData.medications.map((medication, i) =>
                i === index
                    ? { ...medication, [name]: value }
                    : medication
            )
        }));
    };

    // Add another medication
    const handleAddMedication = () => {
        setFormData((previousData) => ({
            ...previousData,
            medications: [
                ...previousData.medications,
                {
                    name: "",
                    dosage: "",
                    frequency: "",
                    duration: ""
                }
            ]
        }));
    };

    // Remove a medication
    const handleRemoveMedication = (index) => {
        setFormData((previousData) => ({
            ...previousData,
            medications: previousData.medications.filter(
                (_, i) => i !== index
            )
        }));
    };

    // Reset form
    const resetForm = () => {
        setFormData({
            medicalRecord: "",
            issueDate: new Date().toISOString().split("T")[0],
            instructions: "",
            medications: [
                {
                    name: "",
                    dosage: "",
                    frequency: "",
                    duration: ""
                }
            ]
        });

        setEditingPrescription(null);
    };

    // Close form
    const handleCloseForm = () => {
        if (isSaving) return;

        setShowForm(false);
        setFormError("");
        resetForm();
    };

    // Open create form
    const handleOpenCreateForm = () => {
        resetForm();
        setFormError("");
        setSuccessMessage("");
        setShowForm(true);
        setSelectedPrescription(null);
    };

    // Open edit form
    const handleOpenEditForm = (prescription) => {
        const medicalRecordId =
            prescription.medicalRecord?._id ||
            prescription.medicalRecord ||
            "";

        setEditingPrescription(prescription);

        setFormData({
            medicalRecord: medicalRecordId,
            issueDate: formatDateForInput(prescription.issueDate),
            instructions: prescription.instructions || "",
            medications: prescription.medications?.length
                ? prescription.medications.map((medication) => ({
                    name: medication.name || "",
                    dosage: medication.dosage || "",
                    frequency: medication.frequency || "",
                    duration: medication.duration || ""
                }))
                : [
                    {
                        name: "",
                        dosage: "",
                        frequency: "",
                        duration: ""
                    }
                ]
        });

        setFormError("");
        setSuccessMessage("");
        setShowForm(true);
        setSelectedPrescription(null);
    };

    // Create or update prescription
    const handleSubmitPrescription = async (event) => {
        event.preventDefault();

        setFormError("");
        setSuccessMessage("");

        const selectedRecord = medicalRecords.find(
            (record) => record._id === formData.medicalRecord
        );

        if (!selectedRecord) {
            setFormError("Please select a valid medical record.");
            return;
        }

        const medications = formData.medications.map((medication) => ({
            name: medication.name.trim(),
            dosage: medication.dosage.trim(),
            frequency: medication.frequency.trim(),
            duration: medication.duration.trim()
        }));

        if (
            medications.some((medication) =>
                !medication.name ||
                !medication.dosage ||
                !medication.frequency ||
                !medication.duration
            )
        ) {
            setFormError("Please complete all medication fields.");
            return;
        }

        const prescriptionData = {
            issueDate: formData.issueDate,
            instructions: formData.instructions.trim(),
            medications
        };

        // Only admins can change the linked medical record.
        if (!editingPrescription || user?.role === "admin") {
            prescriptionData.medicalRecord = selectedRecord._id;
        }

        try {
            setIsSaving(true);

            if (editingPrescription) {
                await updatePrescription(
                    editingPrescription._id,
                    prescriptionData
                );

                setSuccessMessage("Prescription updated successfully!");
            } else {
                await createPrescription({
                    ...prescriptionData,
                    medicalRecord: selectedRecord._id
                });

                setSuccessMessage("Prescription created successfully!");
            }

            setShowForm(false);
            resetForm();

            await refreshPrescriptions();
        } catch (error) {
            setFormError(
                error.response?.data?.message ||
                `Unable to ${editingPrescription ? "update" : "create"} prescription.`
            );
        } finally {
            setIsSaving(false);
        }
    };

    // View prescription details
    const handleOpenDetails = async (prescriptionId) => {
        setSelectedPrescription(null);
        setDetailsError("");
        setIsLoadingDetails(true);

        try {
            const data = await getPrescriptionById(prescriptionId);

            setSelectedPrescription(data.prescription || data);
        } catch (error) {
            setDetailsError(
                error.response?.data?.message ||
                "Unable to load prescription details."
            );
        } finally {
            setIsLoadingDetails(false);
        }
    };

    // Close details modal
    const handleCloseDetails = () => {
        if (isLoadingDetails) return;

        setSelectedPrescription(null);
        setDetailsError("");
    };

    // Open delete confirmation
    const handleOpenDeleteModal = (prescription) => {
        setPrescriptionToDelete(prescription);
        setDeleteError("");
    };

    // Close delete confirmation
    const handleCloseDeleteModal = () => {
        if (isDeleting) return;

        setPrescriptionToDelete(null);
        setDeleteError("");
    };

    // Delete prescription
    const handleDeletePrescription = async () => {
        if (!prescriptionToDelete) return;

        try {
            setIsDeleting(true);
            setDeleteError("");

            await deletePrescription(prescriptionToDelete._id);

            setPrescriptionToDelete(null);
            setSuccessMessage("Prescription deleted successfully!");

            await refreshPrescriptions();
        } catch (error) {
            setDeleteError(
                error.response?.data?.message ||
                "Unable to delete prescription."
            );
        } finally {
            setIsDeleting(false);
        }
    };

    // Exclude medical records that already have prescriptions.
    // Keep the current record available when editing.
    const availableMedicalRecords = medicalRecords.filter((record) => {
        const isCurrentRecord =
            editingPrescription &&
            (
                editingPrescription.medicalRecord?._id ||
                editingPrescription.medicalRecord
            ) === record._id;

        if (isCurrentRecord) return true;

        return !prescriptions.some((prescription) => {
            const prescriptionRecordId =
                prescription.medicalRecord?._id ||
                prescription.medicalRecord;

            return prescriptionRecordId === record._id;
        });
    });

    // Selected medical record
    const selectedRecord = medicalRecords.find(
        (record) => record._id === formData.medicalRecord
    );

    return (
        <div className="prescriptions-page">

            {/* PAGE HEADING */}
            <div className="prescriptions-heading">
                <div>
                    <h2>Prescriptions</h2>
                    <p>View prescribed medications and treatment instructions.</p>
                </div>

                <div className="prescriptions-header-actions">
                    <div className="prescriptions-count">
                        <Pill size={20} />
                        <span>{prescriptions.length} Prescriptions</span>
                    </div>

                    {canCreate && (
                        <button
                            type="button"
                            className="prescription-create-button"
                            onClick={handleOpenCreateForm}
                        >
                            <Plus size={18} />
                            New Prescription
                        </button>
                    )}
                </div>
            </div>

            {successMessage && (
                <p className="prescriptions-success" role="status">
                    {successMessage}
                </p>
            )}

            {/* CREATE / EDIT FORM */}
            {showForm && (
                <div className="prescription-form-card">

                    <div className="prescription-form-heading">
                        <div>
                            <h3>
                                {editingPrescription
                                    ? "Edit Prescription"
                                    : "New Prescription"}
                            </h3>

                            <p>
                                {editingPrescription
                                    ? "Update the prescription and its medications."
                                    : "Select a medical record and add prescribed medications."}
                            </p>
                        </div>

                        <button
                            type="button"
                            className="prescription-close-button"
                            onClick={handleCloseForm}
                            aria-label="Close form"
                            disabled={isSaving}
                        >
                            <X size={20} />
                        </button>
                    </div>

                    <form
                        className="prescription-form"
                        onSubmit={handleSubmitPrescription}
                    >

                        {/* MEDICAL RECORD */}
                        <div className="prescription-form-group full-width">
                            <label htmlFor="medicalRecord">
                                Medical Record *
                            </label>

                            {editingPrescription && user?.role === "doctor" ? (
                                <div className="prescription-selected-record">
                                    <div>
                                        <FileText size={18} />
                                        <span>
                                            {selectedRecord?.diagnosis || "Medical record"}
                                        </span>
                                    </div>

                                    <small>
                                        Doctors cannot change the linked medical record.
                                    </small>
                                </div>
                            ) : (
                                <select
                                    id="medicalRecord"
                                    name="medicalRecord"
                                    value={formData.medicalRecord}
                                    onChange={handleFormChange}
                                    required
                                >
                                    <option value="">
                                        Select a medical record
                                    </option>

                                    {availableMedicalRecords.map((record) => (
                                        <option
                                            key={record._id}
                                            value={record._id}
                                        >
                                            {record.diagnosis} - {
                                                record.patient
                                                    ? `${record.patient.firstName} ${record.patient.lastName}`
                                                    : "Unknown patient"
                                            }
                                        </option>
                                    ))}
                                </select>
                            )}

                            {!editingPrescription &&
                                availableMedicalRecords.length === 0 && (
                                    <small>
                                        No medical records are available for a new prescription.
                                    </small>
                                )}
                        </div>

                        {/* SELECTED RECORD INFORMATION */}
                        {selectedRecord && (
                            <div className="prescription-selected-record">
                                <div>
                                    <UserRound size={18} />
                                    <span>
                                        Patient:{" "}
                                        <strong>
                                            {selectedRecord.patient
                                                ? `${selectedRecord.patient.firstName} ${selectedRecord.patient.lastName}`
                                                : "Unknown patient"}
                                        </strong>
                                    </span>
                                </div>

                                <div>
                                    <Stethoscope size={18} />
                                    <span>
                                        Doctor:{" "}
                                        <strong>
                                            {selectedRecord.doctor
                                                ? `Dr. ${selectedRecord.doctor.firstName} ${selectedRecord.doctor.lastName}`
                                                : "Unknown doctor"}
                                        </strong>
                                    </span>
                                </div>

                                <div>
                                    <FileText size={18} />
                                    <span>
                                        Diagnosis:{" "}
                                        <strong>{selectedRecord.diagnosis}</strong>
                                    </span>
                                </div>
                            </div>
                        )}

                        {/* ISSUE DATE */}
                        <div className="prescription-form-group">
                            <label htmlFor="issueDate">
                                Issue Date *
                            </label>

                            <input
                                id="issueDate"
                                type="date"
                                name="issueDate"
                                value={formData.issueDate}
                                onChange={handleFormChange}
                                required
                            />
                        </div>

                        {/* MEDICATIONS */}
                        <div className="prescription-medication-form-section full-width">

                            <div className="prescription-medication-form-heading">
                                <div>
                                    <h4>Medications</h4>
                                    <p>Add one or more medications.</p>
                                </div>

                                <button
                                    type="button"
                                    className="prescription-add-medication-button"
                                    onClick={handleAddMedication}
                                >
                                    <Plus size={16} />
                                    Add Medication
                                </button>
                            </div>

                            {formData.medications.map((medication, index) => (
                                <div
                                    className="prescription-medication-form-item"
                                    key={index}
                                >
                                    <div className="prescription-medication-form-top">
                                        <strong>Medication {index + 1}</strong>

                                        {formData.medications.length > 1 && (
                                            <button
                                                type="button"
                                                className="prescription-remove-medication-button"
                                                onClick={() =>
                                                    handleRemoveMedication(index)
                                                }
                                                aria-label={`Remove medication ${index + 1}`}
                                            >
                                                <Trash2 size={16} />
                                            </button>
                                        )}
                                    </div>

                                    <div className="prescription-medication-fields">

                                        <div className="prescription-form-group">
                                            <label>
                                                Medication Name *
                                            </label>

                                            <input
                                                type="text"
                                                name="name"
                                                value={medication.name}
                                                onChange={(event) =>
                                                    handleMedicationChange(index, event)
                                                }
                                                placeholder="Medication name"
                                                required
                                            />
                                        </div>

                                        <div className="prescription-form-group">
                                            <label>
                                                Dosage *
                                            </label>

                                            <input
                                                type="text"
                                                name="dosage"
                                                value={medication.dosage}
                                                onChange={(event) =>
                                                    handleMedicationChange(index, event)
                                                }
                                                placeholder="e.g. 500 mg"
                                                required
                                            />
                                        </div>

                                        <div className="prescription-form-group">
                                            <label>
                                                Frequency *
                                            </label>

                                            <input
                                                type="text"
                                                name="frequency"
                                                value={medication.frequency}
                                                onChange={(event) =>
                                                    handleMedicationChange(index, event)
                                                }
                                                placeholder="e.g. Twice daily"
                                                required
                                            />
                                        </div>

                                        <div className="prescription-form-group">
                                            <label>
                                                Duration *
                                            </label>

                                            <input
                                                type="text"
                                                name="duration"
                                                value={medication.duration}
                                                onChange={(event) =>
                                                    handleMedicationChange(index, event)
                                                }
                                                placeholder="e.g. 7 days"
                                                required
                                            />
                                        </div>

                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* INSTRUCTIONS */}
                        <div className="prescription-form-group full-width">
                            <label htmlFor="instructions">
                                Instructions
                            </label>

                            <textarea
                                id="instructions"
                                name="instructions"
                                value={formData.instructions}
                                onChange={handleFormChange}
                                placeholder="Additional instructions for the patient..."
                                rows="3"
                            />
                        </div>

                        {formError && (
                            <p className="prescriptions-error full-width" role="alert">
                                {formError}
                            </p>
                        )}

                        <div className="prescription-form-actions full-width">
                            <button
                                type="button"
                                className="prescription-cancel-button"
                                onClick={handleCloseForm}
                                disabled={isSaving}
                            >
                                Cancel
                            </button>

                            <button
                                type="submit"
                                className="prescription-save-button"
                                disabled={
                                    isSaving ||
                                    (
                                        !editingPrescription &&
                                        availableMedicalRecords.length === 0
                                    )
                                }
                            >
                                <Save size={17} />
                                {isSaving
                                    ? "Saving..."
                                    : editingPrescription
                                        ? "Update Prescription"
                                        : "Save Prescription"}
                            </button>
                        </div>

                    </form>
                </div>
            )}

            {/* SEARCH */}
            <div className="prescriptions-toolbar">
                <div className="prescriptions-search">
                    <Search size={18} />

                    <input
                        type="text"
                        placeholder="Search by patient, doctor, diagnosis or medication..."
                        value={searchTerm}
                        onChange={(event) => setSearchTerm(event.target.value)}
                        aria-label="Search prescriptions"
                    />
                </div>
            </div>

            {isLoading && (
                <p className="prescriptions-message" role="status">
                    Loading prescriptions...
                </p>
            )}

            {error && (
                <p className="prescriptions-error" role="alert">
                    {error}
                </p>
            )}

            {/* PRESCRIPTIONS LIST */}
            {!isLoading && !error && (
                <div className="prescriptions-list">
                    {filteredPrescriptions.length > 0 ? (
                        filteredPrescriptions.map((prescription) => {
                            const medicalRecord = prescription.medicalRecord;

                            return (
                                <div
                                    className="prescription-card"
                                    key={prescription._id}
                                >
                                    <div className="prescription-card-top">
                                        <div className="prescription-icon">
                                            <Pill size={22} />
                                        </div>

                                        <div className="prescription-title">
                                            <h3>
                                                {medicalRecord?.diagnosis ||
                                                    "Medical Prescription"}
                                            </h3>

                                            <span>
                                                Issued on {formatDate(prescription.issueDate)}
                                            </span>
                                        </div>
                                    </div>

                                    <div className="prescription-people">
                                        <div className="prescription-detail">
                                            <UserRound size={17} />
                                            <div>
                                                <small>Patient</small>
                                                <strong>
                                                    {medicalRecord?.patient
                                                        ? `${medicalRecord.patient.firstName} ${medicalRecord.patient.lastName}`
                                                        : "Unknown patient"}
                                                </strong>
                                            </div>
                                        </div>

                                        <div className="prescription-detail">
                                            <Stethoscope size={17} />
                                            <div>
                                                <small>Doctor</small>
                                                <strong>
                                                    {medicalRecord?.doctor
                                                        ? `Dr. ${medicalRecord.doctor.firstName} ${medicalRecord.doctor.lastName}`
                                                        : "Unknown doctor"}
                                                </strong>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="prescription-medications">
                                        <h4>
                                            <Pill size={17} />
                                            Prescribed Medications
                                        </h4>

                                        {(prescription.medications || []).map(
                                            (medication, index) => (
                                                <div
                                                    className="medication-item"
                                                    key={index}
                                                >
                                                    <div className="medication-name">
                                                        <strong>{medication.name}</strong>
                                                        <span>{medication.dosage}</span>
                                                    </div>

                                                    <div className="medication-info">
                                                        <div>
                                                            <Clock size={14} />
                                                            <span>{medication.frequency}</span>
                                                        </div>

                                                        <div>
                                                            <CalendarDays size={14} />
                                                            <span>{medication.duration}</span>
                                                        </div>
                                                    </div>
                                                </div>
                                            )
                                        )}
                                    </div>

                                    {prescription.instructions && (
                                        <div className="prescription-instructions">
                                            <h4>
                                                <FileText size={16} />
                                                Instructions
                                            </h4>

                                            <p>{prescription.instructions}</p>
                                        </div>
                                    )}

                                    {/* CRUD ACTIONS */}
                                    <div className="prescription-actions">

                                        <button
                                            type="button"
                                            className="prescription-view-button"
                                            onClick={() =>
                                                handleOpenDetails(prescription._id)
                                            }
                                        >
                                            <Eye size={16} />
                                            View Details
                                        </button>

                                        {canEdit && (
                                            <button
                                                type="button"
                                                className="prescription-edit-button"
                                                onClick={() =>
                                                    handleOpenEditForm(prescription)
                                                }
                                            >
                                                <Pencil size={16} />
                                                Edit
                                            </button>
                                        )}

                                        {canDelete && (
                                            <button
                                                type="button"
                                                className="prescription-delete-button"
                                                onClick={() =>
                                                    handleOpenDeleteModal(prescription)
                                                }
                                            >
                                                <Trash2 size={16} />
                                                Delete
                                            </button>
                                        )}

                                    </div>
                                </div>
                            );
                        })
                    ) : (
                        <p className="prescriptions-message">
                            No prescriptions found.
                        </p>
                    )}
                </div>
            )}

            {/* DETAILS MODAL */}
            {(isLoadingDetails || selectedPrescription || detailsError) && (
                <div className="prescription-modal-overlay">
                    <div
                        className="prescription-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="prescription-details-title"
                    >
                        <div className="prescription-modal-heading">
                            <div>
                                <h3 id="prescription-details-title">
                                    Prescription Details
                                </h3>
                                <p>Complete prescription information</p>
                            </div>

                            <button
                                type="button"
                                className="prescription-close-button"
                                onClick={handleCloseDetails}
                                disabled={isLoadingDetails}
                                aria-label="Close details"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        {isLoadingDetails && (
                            <p className="prescriptions-message">
                                Loading prescription details...
                            </p>
                        )}

                        {detailsError && (
                            <p className="prescriptions-error" role="alert">
                                {detailsError}
                            </p>
                        )}

                        {selectedPrescription && (
                            <div className="prescription-details-content">
                                <div className="prescription-details-grid">
                                    <div className="prescription-info-item">
                                        <span>Patient</span>
                                        <strong>
                                            {selectedPrescription.medicalRecord?.patient
                                                ? `${selectedPrescription.medicalRecord.patient.firstName} ${selectedPrescription.medicalRecord.patient.lastName}`
                                                : "Unknown patient"}
                                        </strong>
                                    </div>

                                    <div className="prescription-info-item">
                                        <span>Doctor</span>
                                        <strong>
                                            {selectedPrescription.medicalRecord?.doctor
                                                ? `Dr. ${selectedPrescription.medicalRecord.doctor.firstName} ${selectedPrescription.medicalRecord.doctor.lastName}`
                                                : "Unknown doctor"}
                                        </strong>
                                    </div>

                                    <div className="prescription-info-item">
                                        <span>Diagnosis</span>
                                        <strong>
                                            {selectedPrescription.medicalRecord?.diagnosis || "Not specified"}
                                        </strong>
                                    </div>

                                    <div className="prescription-info-item">
                                        <span>Issue Date</span>
                                        <strong>
                                            {formatDate(selectedPrescription.issueDate)}
                                        </strong>
                                    </div>
                                </div>

                                <div className="prescription-detail-section">
                                    <h4>
                                        <Pill size={17} />
                                        Prescribed Medications
                                    </h4>

                                    {(selectedPrescription.medications || []).map(
                                        (medication, index) => (
                                            <div
                                                className="prescription-detail-medication"
                                                key={index}
                                            >
                                                <strong>
                                                    {index + 1}. {medication.name}
                                                </strong>

                                                <p>
                                                    <span>Dosage:</span> {medication.dosage}
                                                </p>

                                                <p>
                                                    <span>Frequency:</span> {medication.frequency}
                                                </p>

                                                <p>
                                                    <span>Duration:</span> {medication.duration}
                                                </p>
                                            </div>
                                        )
                                    )}
                                </div>

                                <div className="prescription-detail-section">
                                    <h4>
                                        <FileText size={17} />
                                        Instructions
                                    </h4>

                                    <p>
                                        {selectedPrescription.instructions ||
                                            "No additional instructions."}
                                    </p>
                                </div>

                                {selectedPrescription.medicalRecord?.appointment && (
                                    <div className="prescription-detail-section">
                                        <h4>Related Appointment</h4>

                                        <p>
                                            Date: {formatDate(
                                                selectedPrescription.medicalRecord.appointment.date
                                            )}
                                        </p>

                                        <p>
                                            Time: {
                                                selectedPrescription.medicalRecord.appointment.startTime ||
                                                "Not specified"
                                            }
                                        </p>

                                        <p>
                                            Reason: {
                                                selectedPrescription.medicalRecord.appointment.reason ||
                                                "Not specified"
                                            }
                                        </p>
                                    </div>
                                )}
                            </div>
                        )}

                        <div className="prescription-modal-actions">
                            <button
                                type="button"
                                className="prescription-cancel-button"
                                onClick={handleCloseDetails}
                                disabled={isLoadingDetails}
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* DELETE CONFIRMATION MODAL */}
            {prescriptionToDelete && (
                <div className="prescription-modal-overlay">
                    <div
                        className="prescription-modal prescription-delete-modal"
                        role="alertdialog"
                        aria-modal="true"
                        aria-labelledby="prescription-delete-title"
                        aria-describedby="prescription-delete-description"
                    >
                        <div className="prescription-delete-icon">
                            <Trash2 size={25} />
                        </div>

                        <h3 id="prescription-delete-title">
                            Delete Prescription?
                        </h3>

                        <p id="prescription-delete-description">
                            Are you sure you want to delete this prescription?
                            This action cannot be undone.
                        </p>

                        {deleteError && (
                            <p className="prescriptions-error" role="alert">
                                {deleteError}
                            </p>
                        )}

                        <div className="prescription-modal-actions">
                            <button
                                type="button"
                                className="prescription-cancel-button"
                                onClick={handleCloseDeleteModal}
                                disabled={isDeleting}
                            >
                                Cancel
                            </button>

                            <button
                                type="button"
                                className="prescription-confirm-delete-button"
                                onClick={handleDeletePrescription}
                                disabled={isDeleting}
                            >
                                <Trash2 size={16} />
                                {isDeleting ? "Deleting..." : "Delete"}
                            </button>
                        </div>
                    </div>
                </div>
            )}

        </div>
    );
}

export default Prescriptions;
