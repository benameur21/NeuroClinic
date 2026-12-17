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
    Save
} from "lucide-react";

import {
    getMedicalRecords,
    getAppointments,
    createMedicalRecord
} from "../services/dashboardService";

function MedicalRecords() {
    const user = useSelector((state) => state.auth.user);

    const [medicalRecords, setMedicalRecords] = useState([]);
    const [appointments, setAppointments] = useState([]);

    const [searchTerm, setSearchTerm] = useState("");
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState("");

    const [showCreateForm, setShowCreateForm] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [formError, setFormError] = useState("");
    const [successMessage, setSuccessMessage] = useState("");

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

    // Load medical records and appointments
    useEffect(() => {
        const fetchPageData = async () => {
            try {
                const [recordsData, appointmentsData] = await Promise.all([
                    getMedicalRecords(),
                    getAppointments()
                ]);

                setMedicalRecords(recordsData.medicalRecords || []);
                setAppointments(appointmentsData.appointments || []);
            } catch (error) {
                setError(
                    error.response?.data?.message ||
                    "Unable to load medical records."
                );
            } finally {
                setIsLoading(false);
            }
        };

        fetchPageData();
    }, []);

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

    // Format dates
    const formatDate = (date) => {
        if (!date) return "Not specified";

        return new Date(date).toLocaleDateString("en-GB", {
            day: "2-digit",
            month: "short",
            year: "numeric"
        });
    };

    // Update form fields
    const handleFormChange = (event) => {
        const { name, value } = event.target;

        setFormData((previousData) => ({
            ...previousData,
            [name]: value
        }));
    };

    // Open the creation form
    const handleOpenForm = () => {
        setFormError("");
        setSuccessMessage("");
        setShowCreateForm(true);
    };

    // Close and reset the form
    const handleCloseForm = () => {
        setShowCreateForm(false);
        setFormError("");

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

    // Create a medical record
    const handleCreateRecord = async (event) => {
        event.preventDefault();

        setFormError("");
        setSuccessMessage("");

        const selectedAppointment = appointments.find(
            (appointment) => appointment._id === formData.appointment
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

        const recordData = {
            patient: patientId,
            appointment: selectedAppointment._id,
            symptoms: formData.symptoms,
            examination: formData.examination,
            diagnosis: formData.diagnosis,
            treatmentPlan: formData.treatmentPlan,
            consultationDate: formData.consultationDate,
            followUpDate: formData.followUpDate || null
        };

        // Admin must explicitly provide the doctor ID
        if (user.role === "admin") {
            recordData.doctor = doctorId;
        }

        try {
            setIsSaving(true);

            await createMedicalRecord(recordData);

            setSuccessMessage("Medical record created successfully!");
            handleCloseForm();

            // Refresh the medical records list
            const recordsData = await getMedicalRecords();
            setMedicalRecords(recordsData.medicalRecords || []);

        } catch (error) {
            setFormError(
                error.response?.data?.message ||
                "Unable to create the medical record."
            );
        } finally {
            setIsSaving(false);
        }
    };

    // Exclude appointments that already have a medical record
    const availableAppointments = appointments.filter((appointment) => {
        return !medicalRecords.some((record) => {
            const recordAppointmentId =
                record.appointment?._id || record.appointment;

            return recordAppointmentId === appointment._id;
        });
    });

    // Get the currently selected appointment
    const selectedAppointment = appointments.find(
        (appointment) => appointment._id === formData.appointment
    );

    return (
        <div className="medical-records-page">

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
                            onClick={handleOpenForm}
                        >
                            <Plus size={18} />
                            New Medical Record
                        </button>
                    )}
                </div>
            </div>

            {successMessage && (
                <p className="medical-records-success" role="status">
                    {successMessage}
                </p>
            )}

            {/* CREATE MEDICAL RECORD FORM */}
            {showCreateForm && (
                <div className="medical-record-form-card">
                    <div className="medical-record-form-heading">
                        <div>
                            <h3>New Medical Record</h3>
                            <p>Complete the consultation information below.</p>
                        </div>

                        <button
                            type="button"
                            className="medical-record-close-button"
                            onClick={handleCloseForm}
                            aria-label="Close form"
                        >
                            <X size={20} />
                        </button>
                    </div>

                    <form
                        className="medical-record-form"
                        onSubmit={handleCreateRecord}
                    >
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
                                            {formatDate(appointment.date)} | {appointment.startTime} - {appointment.endTime} | {patientName} | {doctorName}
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
                            />
                        </div>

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

                        {formError && (
                            <p className="medical-records-error full-width" role="alert">
                                {formError}
                            </p>
                        )}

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
                                    availableAppointments.length === 0
                                }
                            >
                                <Save size={17} />
                                {isSaving ? "Saving..." : "Save Record"}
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

            {isLoading && (
                <p className="medical-records-message" role="status">
                    Loading medical records...
                </p>
            )}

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
                                            {record.diagnosis || "Medical Consultation"}
                                        </h3>

                                        <span>
                                            Consultation: {formatDate(record.consultationDate)}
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
                                    <p>{record.symptoms || "Not specified"}</p>
                                </div>

                                <div className="medical-record-section">
                                    <h4>Examination</h4>
                                    <p>{record.examination || "Not specified"}</p>
                                </div>

                                <div className="medical-record-section">
                                    <h4>Treatment Plan</h4>
                                    <p>{record.treatmentPlan || "Not specified"}</p>
                                </div>

                                <div className="medical-record-footer">
                                    <div>
                                        <CalendarDays size={16} />
                                        <span>
                                            Follow-up: {formatDate(record.followUpDate)}
                                        </span>
                                    </div>

                                    {record.appointment && (
                                        <div>
                                            <ClipboardList size={16} />
                                            <span>
                                                Appointment: {record.appointment.startTime} - {record.appointment.endTime}
                                            </span>
                                        </div>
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
        </div>
    );
}

export default MedicalRecords;
