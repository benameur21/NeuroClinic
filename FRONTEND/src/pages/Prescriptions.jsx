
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
    Trash2
} from "lucide-react";

import {
    getPrescriptions,
    getMedicalRecords,
    createPrescription
} from "../services/dashboardService";

function Prescriptions() {
    const user = useSelector((state) => state.auth.user);

    const [prescriptions, setPrescriptions] = useState([]);
    const [medicalRecords, setMedicalRecords] = useState([]);

    const [searchTerm, setSearchTerm] = useState("");
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState("");

    const [showCreateForm, setShowCreateForm] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [formError, setFormError] = useState("");
    const [successMessage, setSuccessMessage] = useState("");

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

    // Load prescriptions and medical records
    useEffect(() => {
        const fetchPageData = async () => {
            try {
                const [prescriptionsData, recordsData] = await Promise.all([
                    getPrescriptions(),
                    getMedicalRecords()
                ]);

                setPrescriptions(prescriptionsData.prescriptions || []);
                setMedicalRecords(recordsData.medicalRecords || []);
            } catch (error) {
                setError(
                    error.response?.data?.message ||
                    "Unable to load prescriptions."
                );
            } finally {
                setIsLoading(false);
            }
        };

        fetchPageData();
    }, []);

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

    // Format dates
    const formatDate = (date) => {
        if (!date) return "Not specified";

        return new Date(date).toLocaleDateString("en-GB", {
            day: "2-digit",
            month: "short",
            year: "numeric"
        });
    };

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
    };

    // Close form
    const handleCloseForm = () => {
        setShowCreateForm(false);
        setFormError("");
        resetForm();
    };

    // Create prescription
    const handleCreatePrescription = async (event) => {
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

        const prescriptionData = {
            medicalRecord: selectedRecord._id,
            issueDate: formData.issueDate,
            instructions: formData.instructions,
            medications: formData.medications
        };

        try {
            setIsSaving(true);

            await createPrescription(prescriptionData);

            setSuccessMessage("Prescription created successfully!");

            handleCloseForm();

            // Refresh prescriptions
            const data = await getPrescriptions();
            setPrescriptions(data.prescriptions || []);

        } catch (error) {
            setFormError(
                error.response?.data?.message ||
                "Unable to create prescription."
            );
        } finally {
            setIsSaving(false);
        }
    };

    // Exclude medical records that already have prescriptions
    const availableMedicalRecords = medicalRecords.filter((record) => {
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
                            onClick={() => {
                                setFormError("");
                                setSuccessMessage("");
                                setShowCreateForm(true);
                            }}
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

            {/* CREATE PRESCRIPTION FORM */}
            {showCreateForm && (
                <div className="prescription-form-card">

                    <div className="prescription-form-heading">
                        <div>
                            <h3>New Prescription</h3>
                            <p>
                                Select a medical record and add prescribed medications.
                            </p>
                        </div>

                        <button
                            type="button"
                            className="prescription-close-button"
                            onClick={handleCloseForm}
                            aria-label="Close form"
                        >
                            <X size={20} />
                        </button>
                    </div>

                    <form
                        className="prescription-form"
                        onSubmit={handleCreatePrescription}
                    >

                        <div className="prescription-form-group full-width">
                            <label htmlFor="medicalRecord">
                                Medical Record *
                            </label>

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

                            {availableMedicalRecords.length === 0 && (
                                <small>
                                    No medical records are available for a new prescription.
                                </small>
                            )}
                        </div>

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
                                        <strong>
                                            {selectedRecord.diagnosis}
                                        </strong>
                                    </span>
                                </div>
                            </div>
                        )}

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
                                    availableMedicalRecords.length === 0
                                }
                            >
                                <Save size={17} />
                                {isSaving ? "Saving..." : "Save Prescription"}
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
                                                            <span>
                                                                {medication.frequency}
                                                            </span>
                                                        </div>

                                                        <div>
                                                            <CalendarDays size={14} />
                                                            <span>
                                                                {medication.duration}
                                                            </span>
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
        </div>
    );
}

export default Prescriptions;
