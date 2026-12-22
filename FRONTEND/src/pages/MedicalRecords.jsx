import { useEffect, useState } from "react";
import { useSelector } from "react-redux";

import {
    Search,
    FileText,
    UserRound,
    Stethoscope,
    CalendarDays,
    ClipboardList,
    Plus,
    X,
    Save,
    Eye,
    Pencil,
    Trash2
} from "lucide-react";

import {
    getMedicalRecords,
    getAppointments,
    getMedicalRecordById,
    createMedicalRecord,
    updateMedicalRecord,
    deleteMedicalRecord
} from "../services/dashboardService";

function MedicalRecords() {
    const user = useSelector((state) => state.auth.user);

    const [medicalRecords, setMedicalRecords] = useState([]);
    const [appointments, setAppointments] = useState([]);

    const [searchTerm, setSearchTerm] = useState("");
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState("");

    const [showForm, setShowForm] = useState(false);
    const [editingRecord, setEditingRecord] = useState(null);
    const [isSaving, setIsSaving] = useState(false);
    const [formError, setFormError] = useState("");
    const [successMessage, setSuccessMessage] = useState("");

    const [selectedRecord, setSelectedRecord] = useState(null);
    const [isLoadingDetails, setIsLoadingDetails] = useState(false);
    const [detailsError, setDetailsError] = useState("");

    const [recordToDelete, setRecordToDelete] = useState(null);
    const [isDeleting, setIsDeleting] = useState(false);
    const [deleteError, setDeleteError] = useState("");

    const [formData, setFormData] = useState({
        appointment: "",
        symptoms: "",
        examination: "",
        diagnosis: "",
        treatmentPlan: "",
        consultationDate: "",
        followUpDate: ""
    });

    const canCreate =
        user?.role === "admin" || user?.role === "doctor";

    const canEdit =
        user?.role === "admin" || user?.role === "doctor";

    const canDelete = user?.role === "admin";


    // Load medical records and appointments
    useEffect(() => {
        let isMounted = true;

        const loadPageData = async () => {
            try {
                const [recordsData, appointmentsData] = await Promise.all([
                    getMedicalRecords(),
                    getAppointments()
                ]);

                if (isMounted) {
                    setMedicalRecords(recordsData.medicalRecords || []);
                    setAppointments(appointmentsData.appointments || []);
                    setError("");
                }
            } catch (error) {
                if (isMounted) {
                    setError(
                        error.response?.data?.message ||
                        "Unable to load medical records."
                    );
                }
            } finally {
                if (isMounted) {
                    setIsLoading(false);
                }
            }
        };

        loadPageData();

        return () => {
            isMounted = false;
        };
    }, []);
    // Refresh only the medical records list
    const refreshMedicalRecords = async () => {
        const recordsData = await getMedicalRecords();
        setMedicalRecords(recordsData.medicalRecords || []);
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

    // Format a date for an HTML date input using local date values
    const formatDateForInput = (date) => {
        if (!date) return "";

        const parsedDate = new Date(date);

        if (Number.isNaN(parsedDate.getTime())) {
            return "";
        }

        const year = parsedDate.getFullYear();
        const month = String(parsedDate.getMonth() + 1).padStart(2, "0");
        const day = String(parsedDate.getDate()).padStart(2, "0");

        return `${year}-${month}-${day}`;
    };

    // Update form fields
    const handleFormChange = (event) => {
        const { name, value } = event.target;

        setFormData((previousData) => ({
            ...previousData,
            [name]: value
        }));
    };

    // Reset form data
    const resetForm = () => {
        setFormData({
            appointment: "",
            symptoms: "",
            examination: "",
            diagnosis: "",
            treatmentPlan: "",
            consultationDate: "",
            followUpDate: ""
        });
    };

    // Open the creation form
    const handleOpenCreateForm = () => {
        setEditingRecord(null);
        resetForm();
        setFormError("");
        setSuccessMessage("");
        setShowForm(true);
    };

    // Open the edit form
    const handleOpenEditForm = (record) => {
        setEditingRecord(record);

        const appointmentId =
            record.appointment?._id || record.appointment || "";

        setFormData({
            appointment: appointmentId,
            symptoms: record.symptoms || "",
            examination: record.examination || "",
            diagnosis: record.diagnosis || "",
            treatmentPlan: record.treatmentPlan || "",
            consultationDate: formatDateForInput(
                record.consultationDate
            ),
            followUpDate: formatDateForInput(record.followUpDate)
        });

        setFormError("");
        setSuccessMessage("");
        setSelectedRecord(null);
        setShowForm(true);
    };

    // Close and reset the form
    const handleCloseForm = () => {
        if (isSaving) return;

        setShowForm(false);
        setEditingRecord(null);
        setFormError("");
        resetForm();
    };

    // Validate the form dates
    const validateFormDates = () => {
        if (
            formData.followUpDate &&
            formData.consultationDate &&
            formData.followUpDate < formData.consultationDate
        ) {
            setFormError(
                "Follow-up date cannot be before consultation date."
            );

            return false;
        }

        return true;
    };

    // Create or update a medical record
    const handleSubmitRecord = async (event) => {
        event.preventDefault();

        setFormError("");
        setSuccessMessage("");

        if (!validateFormDates()) {
            return;
        }

        const recordData = {
            symptoms: formData.symptoms,
            examination: formData.examination,
            diagnosis: formData.diagnosis,
            treatmentPlan: formData.treatmentPlan,
            consultationDate: formData.consultationDate,
            followUpDate: formData.followUpDate || null
        };

        try {
            setIsSaving(true);

            if (editingRecord) {
                // Doctors can only update the medical information.
                // Administrators can also update the linked appointment.
                if (user?.role === "admin") {
                    const selectedAppointment = appointments.find(
                        (appointment) =>
                            appointment._id === formData.appointment
                    );

                    if (!selectedAppointment) {
                        setFormError("Please select a valid appointment.");
                        return;
                    }

                    const patientId =
                        selectedAppointment.patient?._id ||
                        selectedAppointment.patient;

                    const doctorId =
                        selectedAppointment.doctor?._id ||
                        selectedAppointment.doctor;

                    if (!patientId || !doctorId) {
                        setFormError(
                            "The selected appointment is missing patient or doctor information."
                        );

                        return;
                    }

                    recordData.patient = patientId;
                    recordData.doctor = doctorId;
                    recordData.appointment = selectedAppointment._id;
                }

                await updateMedicalRecord(
                    editingRecord._id,
                    recordData
                );

                setSuccessMessage(
                    "Medical record updated successfully!"
                );
            } else {
                const selectedAppointment = appointments.find(
                    (appointment) =>
                        appointment._id === formData.appointment
                );

                if (!selectedAppointment) {
                    setFormError("Please select a valid appointment.");
                    return;
                }

                const patientId =
                    selectedAppointment.patient?._id ||
                    selectedAppointment.patient;

                const doctorId =
                    selectedAppointment.doctor?._id ||
                    selectedAppointment.doctor;

                if (!patientId || !doctorId) {
                    setFormError(
                        "The selected appointment is missing patient or doctor information."
                    );

                    return;
                }

                recordData.patient = patientId;
                recordData.appointment = selectedAppointment._id;

                // Doctors cannot create records under another doctor's identity.
                if (user?.role === "admin") {
                    recordData.doctor = doctorId;
                }

                await createMedicalRecord(recordData);

                setSuccessMessage(
                    "Medical record created successfully!"
                );
            }

            setShowForm(false);
            setEditingRecord(null);
            resetForm();

            await refreshMedicalRecords();

        } catch (error) {
            setFormError(
                error.response?.data?.message ||
                `Unable to ${editingRecord ? "update" : "create"} the medical record.`
            );
        } finally {
            setIsSaving(false);
        }
    };

    // Open the details popup
    const handleOpenDetails = async (record) => {
        try {
            setDetailsError("");
            setSelectedRecord(null);
            setIsLoadingDetails(true);

            const recordData = await getMedicalRecordById(record._id);

            setSelectedRecord(
                recordData.medicalRecord || recordData
            );
        } catch (error) {
            setDetailsError(
                error.response?.data?.message ||
                "Unable to load medical record details."
            );
        } finally {
            setIsLoadingDetails(false);
        }
    };

    // Close the details popup
    const handleCloseDetails = () => {
        setSelectedRecord(null);
        setDetailsError("");
    };

    // Open the delete confirmation popup
    const handleOpenDeleteModal = (record) => {
        setRecordToDelete(record);
        setDeleteError("");
    };

    // Close the delete confirmation popup
    const handleCloseDeleteModal = () => {
        if (isDeleting) return;

        setRecordToDelete(null);
        setDeleteError("");
    };

    // Confirm medical record deletion
    const handleConfirmDelete = async () => {
        if (!recordToDelete) return;

        try {
            setIsDeleting(true);
            setDeleteError("");

            await deleteMedicalRecord(recordToDelete._id);

            setRecordToDelete(null);
            setSelectedRecord(null);

            setSuccessMessage(
                "Medical record deleted successfully!"
            );

            await refreshMedicalRecords();

        } catch (error) {
            setDeleteError(
                error.response?.data?.message ||
                "Unable to delete the medical record."
            );
        } finally {
            setIsDeleting(false);
        }
    };

    // Exclude appointments that already have a medical record.
    // During editing, keep the current appointment available.
    const availableAppointments = appointments.filter((appointment) => {
        const alreadyUsed = medicalRecords.some((record) => {
            const recordAppointmentId =
                record.appointment?._id || record.appointment;

            return (
                recordAppointmentId === appointment._id &&
                record._id !== editingRecord?._id
            );
        });

        return !alreadyUsed;
    });

    // Get the currently selected appointment
    const selectedAppointment = appointments.find(
        (appointment) => appointment._id === formData.appointment
    );

    // Search medical records
    const filteredRecords = medicalRecords.filter((record) => {
        const patientName = record.patient
            ? `${record.patient.firstName} ${record.patient.lastName}`
            : "";

        const doctorName = record.doctor
            ? `${record.doctor.firstName} ${record.doctor.lastName}`
            : "";

        const searchValue = searchTerm.toLowerCase();

        return (
            patientName.toLowerCase().includes(searchValue) ||
            doctorName.toLowerCase().includes(searchValue) ||
            (record.diagnosis || "").toLowerCase().includes(searchValue) ||
            (record.symptoms || "").toLowerCase().includes(searchValue)
        );
    });

    return (
        <div className="medical-records-page">

            {/* PAGE HEADER */}
            <div className="medical-records-heading">
                <div>
                    <h2>Medical Records</h2>
                    <p>Access and review patient consultation records.</p>
                </div>

                <div className="medical-records-header-actions">
                    <div className="medical-records-count">
                        <FileText size={20} />
                        <span>{medicalRecords.length} Records</span>
                    </div>

                    {canCreate && (
                        <button
                            className="medical-record-create-button"
                            type="button"
                            onClick={handleOpenCreateForm}
                        >
                            <Plus size={18} />
                            New Medical Record
                        </button>
                    )}
                </div>
            </div>

            {/* SUCCESS MESSAGE */}
            {successMessage && (
                <p className="medical-records-success" role="status">
                    {successMessage}
                </p>
            )}

            {/* CREATE / EDIT FORM */}
            {showForm && (
                <div className="medical-record-form-card">
                    <div className="medical-record-form-heading">
                        <div>
                            <h3>
                                {editingRecord
                                    ? "Edit Medical Record"
                                    : "New Medical Record"}
                            </h3>

                            <p>
                                {editingRecord
                                    ? "Update the consultation information below."
                                    : "Complete the consultation information below."}
                            </p>
                        </div>

                        <button
                            type="button"
                            className="medical-record-close-button"
                            onClick={handleCloseForm}
                            disabled={isSaving}
                            aria-label="Close form"
                        >
                            <X size={20} />
                        </button>
                    </div>

                    <form
                        className="medical-record-form"
                        onSubmit={handleSubmitRecord}
                    >
                        {/* APPOINTMENT SELECTION */}
                        {(!editingRecord || user?.role === "admin") && (
                            <div className="medical-record-form-group full-width">
                                <label htmlFor="appointment">
                                    Select Appointment *
                                </label>

                                <select
                                    id="appointment"
                                    name="appointment"
                                    value={formData.appointment}
                                    onChange={handleFormChange}
                                    required
                                >
                                    <option value="">
                                        Select an appointment
                                    </option>

                                    {availableAppointments.map((appointment) => {
                                        const patient = appointment.patient;
                                        const doctor = appointment.doctor;

                                        const patientName = patient?.firstName
                                            ? `${patient.firstName} ${patient.lastName}`
                                            : "Unknown patient";

                                        const doctorName = doctor?.firstName
                                            ? `Dr. ${doctor.firstName} ${doctor.lastName}`
                                            : "Unknown doctor";

                                        return (
                                            <option
                                                key={appointment._id}
                                                value={appointment._id}
                                            >
                                                {formatDate(appointment.date)} |
                                                {" "}{appointment.startTime} - {appointment.endTime} |
                                                {" "}{patientName} | {doctorName}
                                            </option>
                                        );
                                    })}
                                </select>

                                {availableAppointments.length === 0 && (
                                    <small>
                                        No appointments are available for creating a medical record.
                                    </small>
                                )}
                            </div>
                        )}

                        {/* CURRENT APPOINTMENT FOR DOCTOR EDITING */}
                        {editingRecord && user?.role === "doctor" && (
                            <div className="medical-record-selected-appointment">
                                <div>
                                    <ClipboardList size={18} />
                                    <span>
                                        Appointment:{" "}
                                        <strong>
                                            {editingRecord.appointment?.date
                                                ? formatDate(editingRecord.appointment.date)
                                                : "Existing appointment"}
                                        </strong>
                                    </span>
                                </div>
                            </div>
                        )}

                        {/* SELECTED APPOINTMENT INFORMATION */}
                        {selectedAppointment && (
                            <div className="medical-record-selected-appointment">
                                <div>
                                    <UserRound size={18} />
                                    <span>
                                        Patient:{" "}
                                        <strong>
                                            {selectedAppointment.patient?.firstName
                                                ? `${selectedAppointment.patient.firstName} ${selectedAppointment.patient.lastName}`
                                                : "Unknown patient"}
                                        </strong>
                                    </span>
                                </div>

                                <div>
                                    <Stethoscope size={18} />
                                    <span>
                                        Doctor:{" "}
                                        <strong>
                                            {selectedAppointment.doctor?.firstName
                                                ? `Dr. ${selectedAppointment.doctor.firstName} ${selectedAppointment.doctor.lastName}`
                                                : "Unknown doctor"}
                                        </strong>
                                    </span>
                                </div>
                            </div>
                        )}

                        {/* CONSULTATION DATE */}
                        <div className="medical-record-form-group">
                            <label htmlFor="consultationDate">
                                Consultation Date *
                            </label>

                            <input
                                id="consultationDate"
                                type="date"
                                name="consultationDate"
                                value={formData.consultationDate}
                                onChange={handleFormChange}
                                required
                            />
                        </div>

                        {/* FOLLOW-UP DATE */}
                        <div className="medical-record-form-group">
                            <label htmlFor="followUpDate">
                                Follow-up Date
                            </label>

                            <input
                                id="followUpDate"
                                type="date"
                                name="followUpDate"
                                value={formData.followUpDate}
                                onChange={handleFormChange}
                                min={formData.consultationDate || undefined}
                            />
                        </div>

                        {/* SYMPTOMS */}
                        <div className="medical-record-form-group full-width">
                            <label htmlFor="symptoms">
                                Symptoms *
                            </label>

                            <textarea
                                id="symptoms"
                                name="symptoms"
                                value={formData.symptoms}
                                onChange={handleFormChange}
                                placeholder="Describe the patient's symptoms..."
                                rows="3"
                                required
                            />
                        </div>

                        {/* EXAMINATION */}
                        <div className="medical-record-form-group full-width">
                            <label htmlFor="examination">
                                Examination
                            </label>

                            <textarea
                                id="examination"
                                name="examination"
                                value={formData.examination}
                                onChange={handleFormChange}
                                placeholder="Describe the examination findings..."
                                rows="3"
                            />
                        </div>

                        {/* DIAGNOSIS */}
                        <div className="medical-record-form-group full-width">
                            <label htmlFor="diagnosis">
                                Diagnosis *
                            </label>

                            <textarea
                                id="diagnosis"
                                name="diagnosis"
                                value={formData.diagnosis}
                                onChange={handleFormChange}
                                placeholder="Enter the medical diagnosis..."
                                rows="3"
                                required
                            />
                        </div>

                        {/* TREATMENT PLAN */}
                        <div className="medical-record-form-group full-width">
                            <label htmlFor="treatmentPlan">
                                Treatment Plan
                            </label>

                            <textarea
                                id="treatmentPlan"
                                name="treatmentPlan"
                                value={formData.treatmentPlan}
                                onChange={handleFormChange}
                                placeholder="Describe the recommended treatment..."
                                rows="3"
                            />
                        </div>

                        {/* FORM ERROR */}
                        {formError && (
                            <p
                                className="medical-records-error full-width"
                                role="alert"
                            >
                                {formError}
                            </p>
                        )}

                        {/* FORM ACTIONS */}
                        <div className="medical-record-form-actions full-width">
                            <button
                                type="button"
                                className="medical-record-cancel-button"
                                onClick={handleCloseForm}
                                disabled={isSaving}
                            >
                                Cancel
                            </button>

                            <button
                                type="submit"
                                className="medical-record-save-button"
                                disabled={
                                    isSaving ||
                                    (
                                        (!editingRecord ||
                                            user?.role === "admin") &&
                                        availableAppointments.length === 0
                                    )
                                }
                            >
                                <Save size={17} />
                                {isSaving
                                    ? "Saving..."
                                    : editingRecord
                                        ? "Update Record"
                                        : "Save Record"}
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {/* SEARCH */}
            <div className="medical-records-toolbar">
                <div className="medical-records-search">
                    <Search size={18} />

                    <input
                        type="text"
                        placeholder="Search by patient, doctor, diagnosis or symptoms..."
                        value={searchTerm}
                        onChange={(event) => setSearchTerm(event.target.value)}
                        aria-label="Search medical records"
                    />
                </div>
            </div>

            {/* LOADING */}
            {isLoading && (
                <p className="medical-records-message" role="status">
                    Loading medical records...
                </p>
            )}

            {/* PAGE ERROR */}
            {error && (
                <p className="medical-records-error" role="alert">
                    {error}
                </p>
            )}

            {/* MEDICAL RECORDS LIST */}
            {!isLoading && !error && (
                <div className="medical-records-list">
                    {filteredRecords.length > 0 ? (
                        filteredRecords.map((record) => (
                            <div
                                className="medical-record-card"
                                key={record._id}
                            >
                                <div className="medical-record-card-top">
                                    <div className="medical-record-icon">
                                        <FileText size={22} />
                                    </div>

                                    <div className="medical-record-title">
                                        <h3>
                                            {record.diagnosis ||
                                                "Medical Consultation"}
                                        </h3>

                                        <span>
                                            Consultation:{" "}
                                            {formatDate(record.consultationDate)}
                                        </span>
                                    </div>
                                </div>

                                <div className="medical-record-people">
                                    <div className="medical-record-detail">
                                        <UserRound size={17} />

                                        <div>
                                            <small>Patient</small>
                                            <strong>
                                                {record.patient
                                                    ? `${record.patient.firstName} ${record.patient.lastName}`
                                                    : "Unknown patient"}
                                            </strong>
                                        </div>
                                    </div>

                                    <div className="medical-record-detail">
                                        <Stethoscope size={17} />

                                        <div>
                                            <small>Doctor</small>
                                            <strong>
                                                {record.doctor
                                                    ? `Dr. ${record.doctor.firstName} ${record.doctor.lastName}`
                                                    : "Unknown doctor"}
                                            </strong>
                                        </div>
                                    </div>
                                </div>

                                <div className="medical-record-section">
                                    <h4>Symptoms</h4>
                                    <p>
                                        {record.symptoms || "Not specified"}
                                    </p>
                                </div>

                                <div className="medical-record-section">
                                    <h4>Examination</h4>
                                    <p>
                                        {record.examination || "Not specified"}
                                    </p>
                                </div>

                                <div className="medical-record-section">
                                    <h4>Treatment Plan</h4>
                                    <p>
                                        {record.treatmentPlan || "Not specified"}
                                    </p>
                                </div>

                                <div className="medical-record-footer">
                                    <div>
                                        <CalendarDays size={16} />
                                        <span>
                                            Follow-up:{" "}
                                            {formatDate(record.followUpDate)}
                                        </span>
                                    </div>

                                    {record.appointment && (
                                        <div>
                                            <ClipboardList size={16} />
                                            <span>
                                                Appointment:{" "}
                                                {record.appointment.startTime} -{" "}
                                                {record.appointment.endTime}
                                            </span>
                                        </div>
                                    )}
                                </div>

                                {/* RECORD ACTIONS */}
                                <div className="medical-record-actions">
                                    <button
                                        type="button"
                                        className="medical-record-view-button"
                                        onClick={() =>
                                            handleOpenDetails(record)
                                        }
                                    >
                                        <Eye size={16} />
                                        View Details
                                    </button>

                                    {canEdit && (
                                        <button
                                            type="button"
                                            className="medical-record-edit-button"
                                            onClick={() =>
                                                handleOpenEditForm(record)
                                            }
                                        >
                                            <Pencil size={16} />
                                            Edit
                                        </button>
                                    )}

                                    {canDelete && (
                                        <button
                                            type="button"
                                            className="medical-record-delete-button"
                                            onClick={() =>
                                                handleOpenDeleteModal(record)
                                            }
                                        >
                                            <Trash2 size={16} />
                                            Delete
                                        </button>
                                    )}
                                </div>
                            </div>
                        ))
                    ) : (
                        <p className="medical-records-message">
                            No medical records found.
                        </p>
                    )}
                </div>
            )}

            {/* MEDICAL RECORD DETAILS MODAL */}
            {(selectedRecord || isLoadingDetails || detailsError) && (
                <div className="medical-record-modal-overlay">
                    <div
                        className="medical-record-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="medical-record-details-title"
                    >
                        <div className="medical-record-modal-heading">
                            <div>
                                <h3 id="medical-record-details-title">
                                    Medical Record Details
                                </h3>
                                <p>Complete consultation information</p>
                            </div>

                            <button
                                type="button"
                                className="medical-record-close-button"
                                onClick={handleCloseDetails}
                                aria-label="Close details"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        {isLoadingDetails && (
                            <p className="medical-records-message">
                                Loading record details...
                            </p>
                        )}

                        {detailsError && (
                            <p className="medical-records-error" role="alert">
                                {detailsError}
                            </p>
                        )}

                        {selectedRecord && (
                            <div className="medical-record-details-content">
                                <div className="medical-record-detail-header">
                                    <FileText size={24} />
                                    <div>
                                        <h4>
                                            {selectedRecord.diagnosis ||
                                                "Medical Consultation"}
                                        </h4>
                                        <span>
                                            {formatDate(
                                                selectedRecord.consultationDate
                                            )}
                                        </span>
                                    </div>
                                </div>

                                <div className="medical-record-details-grid">
                                    <div className="medical-record-info-item">
                                        <small>Patient</small>
                                        <strong>
                                            {selectedRecord.patient
                                                ? `${selectedRecord.patient.firstName} ${selectedRecord.patient.lastName}`
                                                : "Unknown patient"}
                                        </strong>
                                    </div>

                                    <div className="medical-record-info-item">
                                        <small>Doctor</small>
                                        <strong>
                                            {selectedRecord.doctor
                                                ? `Dr. ${selectedRecord.doctor.firstName} ${selectedRecord.doctor.lastName}`
                                                : "Unknown doctor"}
                                        </strong>
                                    </div>

                                    <div className="medical-record-info-item">
                                        <small>Consultation Date</small>
                                        <strong>
                                            {formatDate(
                                                selectedRecord.consultationDate
                                            )}
                                        </strong>
                                    </div>

                                    <div className="medical-record-info-item">
                                        <small>Follow-up Date</small>
                                        <strong>
                                            {formatDate(
                                                selectedRecord.followUpDate
                                            )}
                                        </strong>
                                    </div>
                                </div>

                                <div className="medical-record-detail-section">
                                    <h4>Symptoms</h4>
                                    <p>
                                        {selectedRecord.symptoms ||
                                            "Not specified"}
                                    </p>
                                </div>

                                <div className="medical-record-detail-section">
                                    <h4>Examination</h4>
                                    <p>
                                        {selectedRecord.examination ||
                                            "Not specified"}
                                    </p>
                                </div>

                                <div className="medical-record-detail-section">
                                    <h4>Diagnosis</h4>
                                    <p>
                                        {selectedRecord.diagnosis ||
                                            "Not specified"}
                                    </p>
                                </div>

                                <div className="medical-record-detail-section">
                                    <h4>Treatment Plan</h4>
                                    <p>
                                        {selectedRecord.treatmentPlan ||
                                            "Not specified"}
                                    </p>
                                </div>

                                {selectedRecord.appointment && (
                                    <div className="medical-record-detail-section">
                                        <h4>Linked Appointment</h4>

                                        <p>
                                            Date:{" "}
                                            {formatDate(
                                                selectedRecord.appointment.date
                                            )}
                                        </p>

                                        <p>
                                            Time:{" "}
                                            {selectedRecord.appointment.startTime}{" "}
                                            -{" "}
                                            {selectedRecord.appointment.endTime}
                                        </p>

                                        <p>
                                            Reason:{" "}
                                            {selectedRecord.appointment.reason ||
                                                "Not specified"}
                                        </p>

                                        <p>
                                            Status:{" "}
                                            {selectedRecord.appointment.status ||
                                                "Not specified"}
                                        </p>
                                    </div>
                                )}

                                <div className="medical-record-modal-actions">
                                    <button
                                        type="button"
                                        className="medical-record-cancel-button"
                                        onClick={handleCloseDetails}
                                    >
                                        Close
                                    </button>

                                    {canEdit && (
                                        <button
                                            type="button"
                                            className="medical-record-save-button"
                                            onClick={() =>
                                                handleOpenEditForm(
                                                    selectedRecord
                                                )
                                            }
                                        >
                                            <Pencil size={16} />
                                            Edit Record
                                        </button>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* DELETE CONFIRMATION MODAL */}
            {recordToDelete && (
                <div className="medical-record-modal-overlay">
                    <div
                        className="medical-record-delete-modal"
                        role="alertdialog"
                        aria-modal="true"
                        aria-labelledby="medical-record-delete-title"
                    >
                        <div className="medical-record-delete-icon">
                            <Trash2 size={24} />
                        </div>

                        <h3 id="medical-record-delete-title">
                            Delete Medical Record?
                        </h3>

                        <p>
                            Are you sure you want to delete this medical
                            record? This action cannot be undone.
                        </p>

                        <p className="medical-record-delete-description">
                            Record:{" "}
                            <strong>
                                {recordToDelete.diagnosis ||
                                    "Medical Consultation"}
                            </strong>
                        </p>

                        {deleteError && (
                            <p
                                className="medical-records-error"
                                role="alert"
                            >
                                {deleteError}
                            </p>
                        )}

                        <div className="medical-record-modal-actions">
                            <button
                                type="button"
                                className="medical-record-cancel-button"
                                onClick={handleCloseDeleteModal}
                                disabled={isDeleting}
                            >
                                Cancel
                            </button>

                            <button
                                type="button"
                                className="medical-record-delete-button"
                                onClick={handleConfirmDelete}
                                disabled={isDeleting}
                            >
                                <Trash2 size={16} />
                                {isDeleting ? "Deleting..." : "Delete Record"}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default MedicalRecords;
