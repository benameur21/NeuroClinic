import { useEffect, useState } from "react";
import { useSelector } from "react-redux";

import {
    Search,
    CalendarDays,
    Clock,
    UserRound,
    Stethoscope,
    Plus,
    X,
    Eye,
    Pencil,
    Trash2
} from "lucide-react";

import {
    getAppointments,
    getAppointmentById,
    getPatients,
    getDoctors,
    getMyPatientProfile,
    createAppointment,
    updateAppointment,
    deleteAppointment
} from "../services/dashboardService";

function Appointments() {
    const { user } = useSelector((state) => state.auth);
    const role = user?.role;

    const [appointments, setAppointments] = useState([]);
    const [searchTerm, setSearchTerm] = useState("");
    const [selectedStatus, setSelectedStatus] = useState("all");

    const [patients, setPatients] = useState([]);
    const [doctors, setDoctors] = useState([]);

    const [showForm, setShowForm] = useState(false);
    const [formMode, setFormMode] = useState("create");

    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [deletingAppointmentId, setDeletingAppointmentId] = useState(null);
    const [pendingDeleteAppointmentId, setPendingDeleteAppointmentId] = useState(null);

    const [selectedAppointment, setSelectedAppointment] = useState(null);
    const [isLoadingDetails, setIsLoadingDetails] = useState(false);
    const [editingAppointmentId, setEditingAppointmentId] = useState(null);

    const [error, setError] = useState("");
    const [formError, setFormError] = useState("");
    const [successMessage, setSuccessMessage] = useState("");

    const [formData, setFormData] = useState({
        patient: "",
        doctor: "",
        date: "",
        startTime: "",
        endTime: "",
        reason: "",
        notes: "",
        status: "pending"
    });

    // Fetch appointments
    const fetchAppointments = async () => {
        try {
            const data = await getAppointments();

            setAppointments(data.appointments || []);
            setError("");
        } catch (error) {
            setError(
                error.response?.data?.message ||
                "Unable to load appointments."
            );
        } finally {
            setIsLoading(false);
        }
    };

    // Load appointments when the page opens
    useEffect(() => {
        let ignore = false;

        getAppointments()
            .then((data) => {
                if (!ignore) {
                    setAppointments(data.appointments || []);
                }
            })
            .catch((error) => {
                if (!ignore) {
                    setError(
                        error.response?.data?.message ||
                        "Unable to load appointments."
                    );
                }
            })
            .finally(() => {
                if (!ignore) {
                    setIsLoading(false);
                }
            });

        return () => {
            ignore = true;
        };
    }, []);

    // Reset the form
    const resetForm = () => {
        setFormData({
            patient: "",
            doctor: "",
            date: "",
            startTime: "",
            endTime: "",
            reason: "",
            notes: "",
            status: "pending"
        });

        setFormError("");
    };

    // Open the creation form
    const openCreateForm = async () => {
        setError("");
        setFormError("");
        setSuccessMessage("");
        setEditingAppointmentId(null);
        setFormMode("create");

        resetForm();

        try {
            if (role === "admin" || role === "receptionist") {
                const [patientData, doctorData] = await Promise.all([
                    getPatients(),
                    getDoctors()
                ]);

                setPatients(patientData.patients || []);
                setDoctors(doctorData.doctors || []);
            }

            if (role === "doctor") {
                const patientData = await getPatients();

                setPatients(patientData.patients || []);
            }

            if (role === "patient") {
                const profileData = await getMyPatientProfile();
                const patient = profileData.patient;

                setFormData((previous) => ({
                    ...previous,
                    patient: patient._id
                }));

                setDoctors(patient.doctors || []);
            }

            setShowForm(true);
        } catch (error) {
            setFormError(
                error.response?.data?.message ||
                "Unable to load the information needed to create an appointment."
            );

            setShowForm(true);
        }
    };

    // Get and display appointment details
    const openAppointmentDetails = async (appointmentId) => {
        setSelectedAppointment(null);
        setIsLoadingDetails(true);
        setError("");

        try {
            const data = await getAppointmentById(appointmentId);

            setSelectedAppointment(data);
        } catch (error) {
            setError(
                error.response?.data?.message ||
                "Unable to load appointment details."
            );
        } finally {
            setIsLoadingDetails(false);
        }
    };

    // Close appointment details
    const closeAppointmentDetails = () => {
        setSelectedAppointment(null);
        setIsLoadingDetails(false);
    };

    // Open the edit form
    const openEditForm = async () => {
        if (!selectedAppointment) {
            return;
        }

        setFormError("");
        setError("");
        setSuccessMessage("");

        try {
            // Admin and receptionist can edit all appointment fields
            if (role === "admin" || role === "receptionist") {
                const [patientData, doctorData] = await Promise.all([
                    getPatients(),
                    getDoctors()
                ]);

                setPatients(patientData.patients || []);
                setDoctors(doctorData.doctors || []);
            }

            // Save the appointment ID before closing the details popup
            setEditingAppointmentId(selectedAppointment._id);

            setFormData({
                patient: selectedAppointment.patient?._id || "",
                doctor: selectedAppointment.doctor?._id || "",
                date: selectedAppointment.date
                    ? new Date(selectedAppointment.date).toISOString().slice(0, 10)
                    : "",
                startTime: selectedAppointment.startTime || "",
                endTime: selectedAppointment.endTime || "",
                reason: selectedAppointment.reason || "",
                notes: selectedAppointment.notes || "",
                status: selectedAppointment.status || "pending"
            });

            setFormMode("edit");
            setSelectedAppointment(null);
            setShowForm(true);

        } catch (error) {
            setFormError(
                error.response?.data?.message ||
                "Unable to load appointment information for editing."
            );
        }
    };

    // Open the delete confirmation modal
    const requestDeleteAppointment = (appointmentId) => {
        if (role !== "admin" && role !== "receptionist") {
            return;
        }

        setError("");
        setSuccessMessage("");
        setPendingDeleteAppointmentId(appointmentId);
    };

    // Close the delete confirmation modal
    const cancelDeleteAppointment = () => {
        if (deletingAppointmentId) {
            return;
        }

        setPendingDeleteAppointmentId(null);
    };

    // Confirm and delete appointment
    const confirmDeleteAppointment = async () => {
        if (!pendingDeleteAppointmentId || deletingAppointmentId) {
            return;
        }

        const appointmentId = pendingDeleteAppointmentId;

        setDeletingAppointmentId(appointmentId);
        setError("");
        setSuccessMessage("");

        try {
            await deleteAppointment(appointmentId);

            // Close the details popup if it displays the deleted appointment
            if (selectedAppointment?._id === appointmentId) {
                closeAppointmentDetails();
            }

            setPendingDeleteAppointmentId(null);

            await fetchAppointments();

            setSuccessMessage("Appointment deleted successfully.");

        } catch (error) {
            setError(
                error.response?.data?.message ||
                "Unable to delete appointment."
            );
        } finally {
            setDeletingAppointmentId(null);
        }
    };

    // Update form fields
    const handleChange = (event) => {
        const { name, value } = event.target;

        setFormData((previous) => ({
            ...previous,
            [name]: value
        }));
    };

    // Create appointment
    const handleCreateAppointment = async (event) => {
        event.preventDefault();

        setFormError("");
        setIsSaving(true);

        try {
            const appointmentData = {
                date: formData.date,
                startTime: formData.startTime,
                endTime: formData.endTime,
                reason: formData.reason.trim(),
                notes: formData.notes.trim()
            };

            if (role === "admin" || role === "receptionist") {
                appointmentData.patient = formData.patient;
                appointmentData.doctor = formData.doctor;
            }

            if (role === "doctor") {
                appointmentData.patient = formData.patient;
            }

            if (role === "patient") {
                appointmentData.doctor = formData.doctor;
            }

            await createAppointment(appointmentData);

            setShowForm(false);
            setFormMode("create");
            setEditingAppointmentId(null);
            resetForm();

            await fetchAppointments();

            setSuccessMessage("Appointment created successfully.");

        } catch (error) {
            setFormError(
                error.response?.data?.message ||
                "Unable to create appointment."
            );
        } finally {
            setIsSaving(false);
        }
    };

    // Update appointment
    const handleUpdateAppointment = async (event) => {
        event.preventDefault();

        setFormError("");

        if (!editingAppointmentId) {
            setFormError("Appointment ID is missing. Please try again.");
            return;
        }

        setIsSaving(true);

        try {
            let appointmentData;

            if (role === "doctor") {
                // Doctors can only update status and notes
                appointmentData = {
                    status: formData.status,
                    notes: formData.notes.trim()
                };
            } else {
                // Admin and receptionist can update all fields
                appointmentData = {
                    patient: formData.patient,
                    doctor: formData.doctor,
                    date: formData.date,
                    startTime: formData.startTime,
                    endTime: formData.endTime,
                    reason: formData.reason.trim(),
                    notes: formData.notes.trim(),
                    status: formData.status
                };
            }

            await updateAppointment(
                editingAppointmentId,
                appointmentData
            );

            setEditingAppointmentId(null);
            setShowForm(false);
            setFormMode("create");
            resetForm();

            await fetchAppointments();

            setSuccessMessage("Appointment updated successfully.");

        } catch (error) {
            setFormError(
                error.response?.data?.message ||
                "Unable to update appointment."
            );
        } finally {
            setIsSaving(false);
        }
    };

    // Close the creation or editing form
    const closeForm = () => {
        setShowForm(false);
        setFormMode("create");
        setEditingAppointmentId(null);
        resetForm();
    };

    // Filter appointments
    const filteredAppointments = appointments.filter((appointment) => {
        const patientName = appointment.patient
            ? `${appointment.patient.firstName} ${appointment.patient.lastName}`
            : "";

        const doctorName = appointment.doctor
            ? `${appointment.doctor.firstName} ${appointment.doctor.lastName}`
            : "";

        const matchesSearch = (
            patientName.toLowerCase().includes(searchTerm.toLowerCase()) ||
            doctorName.toLowerCase().includes(searchTerm.toLowerCase()) ||
            (appointment.reason || "").toLowerCase().includes(searchTerm.toLowerCase())
        );

        const matchesStatus =
            selectedStatus === "all" ||
            appointment.status === selectedStatus;

        return matchesSearch && matchesStatus;
    });

    // Format date
    const formatDate = (date) => {
        if (!date) {
            return "—";
        }

        return new Date(date).toLocaleDateString("en-GB", {
            day: "2-digit",
            month: "short",
            year: "numeric"
        });
    };

    // Format appointment status
    const formatStatus = (status) => {
        if (!status) {
            return "Unknown";
        }

        return status.charAt(0).toUpperCase() + status.slice(1);
    };

    return (
        <div className="appointments-page">

            {/* Page heading */}
            <div className="appointments-heading">
                <div>
                    <h2>Appointments</h2>
                    <p>Manage and track your clinic appointments.</p>
                </div>

                <div className="appointments-heading-actions">
                    <div className="appointments-count">
                        <CalendarDays size={20} />
                        <span>{appointments.length} Appointments</span>
                    </div>

                    <button
                        type="button"
                        className="appointment-create-button"
                        onClick={openCreateForm}
                    >
                        <Plus size={17} />
                        New Appointment
                    </button>
                </div>
            </div>

            {successMessage && (
                <p className="appointment-success" role="status">
                    {successMessage}
                </p>
            )}

            {/* Create or edit form */}
            {showForm && (
                <div className="appointment-form-card">
                    <div className="appointment-form-heading">
                        <div>
                            <h3>
                                {formMode === "edit"
                                    ? "Edit Appointment"
                                    : "New Appointment"}
                            </h3>

                            <p>
                                {formMode === "edit"
                                    ? "Update the appointment information."
                                    : "Enter the appointment information below."}
                            </p>
                        </div>

                        <button
                            type="button"
                            className="appointment-close-button"
                            onClick={closeForm}
                            aria-label="Close appointment form"
                        >
                            <X size={20} />
                        </button>
                    </div>

                    {formError && (
                        <p className="appointments-error" role="alert">
                            {formError}
                        </p>
                    )}

                    <form
                        onSubmit={
                            formMode === "edit"
                                ? handleUpdateAppointment
                                : handleCreateAppointment
                        }
                    >
                        <div className="appointment-form-grid">

                            {/* Patient selection */}
                            {(formMode === "create" &&
                                (role === "admin" ||
                                    role === "receptionist" ||
                                    role === "doctor")) ||
                                (formMode === "edit" &&
                                    (role === "admin" || role === "receptionist")) ? (
                                <div className="appointment-form-group">
                                    <label htmlFor="appointment-patient">
                                        Patient
                                    </label>

                                    <select
                                        id="appointment-patient"
                                        name="patient"
                                        value={formData.patient}
                                        onChange={handleChange}
                                        required
                                    >
                                        <option value="">Select a patient</option>

                                        {patients.map((patient) => (
                                            <option
                                                key={patient._id}
                                                value={patient._id}
                                            >
                                                {patient.firstName} {patient.lastName}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            ) : null}

                            {/* Doctor selection */}
                            {(formMode === "create" &&
                                (role === "admin" ||
                                    role === "receptionist" ||
                                    role === "patient")) ||
                                (formMode === "edit" &&
                                    (role === "admin" || role === "receptionist")) ? (
                                <div className="appointment-form-group">
                                    <label htmlFor="appointment-doctor">
                                        Doctor
                                    </label>

                                    <select
                                        id="appointment-doctor"
                                        name="doctor"
                                        value={formData.doctor}
                                        onChange={handleChange}
                                        required
                                    >
                                        <option value="">Select a doctor</option>

                                        {doctors.map((doctor) => (
                                            <option
                                                key={doctor._id}
                                                value={doctor._id}
                                            >
                                                Dr. {doctor.firstName} {doctor.lastName}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            ) : null}

                            {/* Date, time and reason */}
                            {(formMode === "create" ||
                                role === "admin" ||
                                role === "receptionist") && (
                                <>
                                    <div className="appointment-form-group">
                                        <label htmlFor="appointment-date">
                                            Appointment Date
                                        </label>

                                        <input
                                            id="appointment-date"
                                            type="date"
                                            name="date"
                                            value={formData.date}
                                            onChange={handleChange}
                                            min={new Date().toISOString().slice(0, 10)}
                                            required
                                        />
                                    </div>

                                    <div className="appointment-form-group">
                                        <label htmlFor="appointment-start">
                                            Start Time
                                        </label>

                                        <input
                                            id="appointment-start"
                                            type="time"
                                            name="startTime"
                                            value={formData.startTime}
                                            onChange={handleChange}
                                            required
                                        />
                                    </div>

                                    <div className="appointment-form-group">
                                        <label htmlFor="appointment-end">
                                            End Time
                                        </label>

                                        <input
                                            id="appointment-end"
                                            type="time"
                                            name="endTime"
                                            value={formData.endTime}
                                            onChange={handleChange}
                                            required
                                        />
                                    </div>

                                    <div className="appointment-form-group appointment-form-full">
                                        <label htmlFor="appointment-reason">
                                            Reason for Consultation
                                        </label>

                                        <input
                                            id="appointment-reason"
                                            type="text"
                                            name="reason"
                                            placeholder="Enter the reason for the appointment"
                                            value={formData.reason}
                                            onChange={handleChange}
                                            required
                                        />
                                    </div>
                                </>
                            )}

                            {/* Status */}
                            {formMode === "edit" && (
                                <div className="appointment-form-group">
                                    <label htmlFor="appointment-status">
                                        Appointment Status
                                    </label>

                                    <select
                                        id="appointment-status"
                                        name="status"
                                        value={formData.status}
                                        onChange={handleChange}
                                        required
                                    >
                                        <option value="pending">Pending</option>
                                        <option value="confirmed">Confirmed</option>
                                        <option value="completed">Completed</option>
                                        <option value="cancelled">Cancelled</option>
                                    </select>
                                </div>
                            )}

                            {/* Notes */}
                            <div className="appointment-form-group appointment-form-full">
                                <label htmlFor="appointment-notes">
                                    Additional Notes (Optional)
                                </label>

                                <textarea
                                    id="appointment-notes"
                                    name="notes"
                                    placeholder="Additional information..."
                                    value={formData.notes}
                                    onChange={handleChange}
                                    rows="3"
                                />
                            </div>
                        </div>

                        <div className="appointment-form-actions">
                            <button
                                type="button"
                                className="appointment-cancel-button"
                                onClick={closeForm}
                                disabled={isSaving}
                            >
                                Cancel
                            </button>

                            <button
                                type="submit"
                                className="appointment-create-button"
                                disabled={isSaving}
                            >
                                {isSaving
                                    ? "Saving..."
                                    : formMode === "edit"
                                        ? "Save Changes"
                                        : "Create Appointment"}
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {/* Search and status filter */}
            <div className="appointments-toolbar">
                <div className="appointments-search">
                    <Search size={18} />

                    <input
                        type="text"
                        placeholder="Search by patient, doctor or reason..."
                        value={searchTerm}
                        onChange={(event) => setSearchTerm(event.target.value)}
                        aria-label="Search appointments"
                    />
                </div>

                <select
                    className="appointments-filter"
                    value={selectedStatus}
                    onChange={(event) => setSelectedStatus(event.target.value)}
                    aria-label="Filter by appointment status"
                >
                    <option value="all">All statuses</option>
                    <option value="pending">Pending</option>
                    <option value="confirmed">Confirmed</option>
                    <option value="completed">Completed</option>
                    <option value="cancelled">Cancelled</option>
                </select>
            </div>

            {/* Loading */}
            {isLoading && (
                <p className="appointments-message" role="status">
                    Loading appointments...
                </p>
            )}

            {error && (
                <p className="appointments-error" role="alert">
                    {error}
                </p>
            )}

            {/* Appointments list */}
            {!isLoading && !error && (
                <div className="appointments-list">
                    {filteredAppointments.length > 0 ? (
                        filteredAppointments.map((appointment) => (
                            <div
                                className="appointment-card"
                                key={appointment._id}
                            >
                                <div className="appointment-card-top">
                                    <span className={`appointment-status status-${appointment.status}`}>
                                        {formatStatus(appointment.status)}
                                    </span>

                                    <span className="appointment-reason">
                                        {appointment.reason}
                                    </span>
                                </div>

                                <div className="appointment-details">
                                    <div className="appointment-detail">
                                        <UserRound size={17} />

                                        <div>
                                            <small>Patient</small>
                                            <strong>
                                                {appointment.patient
                                                    ? `${appointment.patient.firstName} ${appointment.patient.lastName}`
                                                    : "Unknown patient"}
                                            </strong>
                                        </div>
                                    </div>

                                    <div className="appointment-detail">
                                        <Stethoscope size={17} />

                                        <div>
                                            <small>Doctor</small>
                                            <strong>
                                                {appointment.doctor
                                                    ? `Dr. ${appointment.doctor.firstName} ${appointment.doctor.lastName}`
                                                    : "Unknown doctor"}
                                            </strong>
                                        </div>
                                    </div>

                                    <div className="appointment-detail">
                                        <CalendarDays size={17} />

                                        <div>
                                            <small>Date</small>
                                            <strong>{formatDate(appointment.date)}</strong>
                                        </div>
                                    </div>

                                    <div className="appointment-detail">
                                        <Clock size={17} />

                                        <div>
                                            <small>Time</small>
                                            <strong>
                                                {appointment.startTime} - {appointment.endTime}
                                            </strong>
                                        </div>
                                    </div>
                                </div>

                                <div className="appointment-card-actions">
                                    <button
                                        type="button"
                                        className="appointment-details-button"
                                        onClick={() => openAppointmentDetails(appointment._id)}
                                    >
                                        <Eye size={16} />
                                        View Details
                                    </button>

                                    {(role === "admin" || role === "receptionist") && (
                                        <button
                                            type="button"
                                            className="appointment-delete-button"
                                            onClick={() => requestDeleteAppointment(appointment._id)}
                                        >
                                            <Trash2 size={16} />
                                            Delete
                                        </button>
                                    )}
                                </div>
                            </div>
                        ))
                    ) : (
                        <p className="appointments-message">
                            No appointments found.
                        </p>
                    )}
                </div>
            )}

            {/* Appointment details popup */}
            {(isLoadingDetails || selectedAppointment) && (
                <div
                    className="appointment-modal-overlay"
                    onClick={closeAppointmentDetails}
                >
                    <div
                        className="appointment-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="appointment-modal-title"
                        onClick={(event) => event.stopPropagation()}
                    >
                        <div className="appointment-modal-header">
                            <div>
                                <h3 id="appointment-modal-title">
                                    Appointment Details
                                </h3>

                                <p>Complete appointment information</p>
                            </div>

                            <button
                                type="button"
                                className="appointment-close-button"
                                onClick={closeAppointmentDetails}
                                aria-label="Close appointment details"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        {isLoadingDetails ? (
                            <p className="appointments-message" role="status">
                                Loading appointment details...
                            </p>
                        ) : selectedAppointment ? (
                            <>
                                <div className="appointment-modal-status">
                                    <span className={`appointment-status status-${selectedAppointment.status}`}>
                                        {formatStatus(selectedAppointment.status)}
                                    </span>
                                </div>

                                <div className="appointment-modal-grid">

                                    <div className="appointment-modal-section">
                                        <h4>
                                            <UserRound size={17} />
                                            Patient Information
                                        </h4>

                                        <p>
                                            <small>Full Name</small>
                                            <strong>
                                                {selectedAppointment.patient
                                                    ? `${selectedAppointment.patient.firstName} ${selectedAppointment.patient.lastName}`
                                                    : "—"}
                                            </strong>
                                        </p>

                                        <p>
                                            <small>Email</small>
                                            <strong>
                                                {selectedAppointment.patient?.email || "—"}
                                            </strong>
                                        </p>

                                        <p>
                                            <small>Phone</small>
                                            <strong>
                                                {selectedAppointment.patient?.phone || "—"}
                                            </strong>
                                        </p>
                                    </div>

                                    <div className="appointment-modal-section">
                                        <h4>
                                            <Stethoscope size={17} />
                                            Doctor Information
                                        </h4>

                                        <p>
                                            <small>Full Name</small>
                                            <strong>
                                                {selectedAppointment.doctor
                                                    ? `Dr. ${selectedAppointment.doctor.firstName} ${selectedAppointment.doctor.lastName}`
                                                    : "—"}
                                            </strong>
                                        </p>

                                        <p>
                                            <small>Email</small>
                                            <strong>
                                                {selectedAppointment.doctor?.email || "—"}
                                            </strong>
                                        </p>

                                        <p>
                                            <small>Specialty</small>
                                            <strong>
                                                {selectedAppointment.doctor?.specialty || "—"}
                                            </strong>
                                        </p>
                                    </div>

                                    <div className="appointment-modal-section">
                                        <h4>
                                            <CalendarDays size={17} />
                                            Appointment Information
                                        </h4>

                                        <p>
                                            <small>Date</small>
                                            <strong>
                                                {formatDate(selectedAppointment.date)}
                                            </strong>
                                        </p>

                                        <p>
                                            <small>Start Time</small>
                                            <strong>
                                                {selectedAppointment.startTime || "—"}
                                            </strong>
                                        </p>

                                        <p>
                                            <small>End Time</small>
                                            <strong>
                                                {selectedAppointment.endTime || "—"}
                                            </strong>
                                        </p>
                                    </div>

                                    <div className="appointment-modal-section">
                                        <h4>
                                            <Clock size={17} />
                                            Consultation Details
                                        </h4>

                                        <p>
                                            <small>Reason</small>
                                            <strong>
                                                {selectedAppointment.reason || "—"}
                                            </strong>
                                        </p>

                                        <p>
                                            <small>Additional Notes</small>
                                            <strong>
                                                {selectedAppointment.notes || "No additional notes"}
                                            </strong>
                                        </p>
                                    </div>
                                </div>

                                <div className="appointment-modal-actions">
                                    {(role === "admin" ||
                                        role === "receptionist" ||
                                        role === "doctor") && (
                                        <button
                                            type="button"
                                            className="appointment-edit-button"
                                            onClick={openEditForm}
                                        >
                                            <Pencil size={16} />
                                            Edit Appointment
                                        </button>
                                    )}

                                    {(role === "admin" || role === "receptionist") && (
                                        <button
                                            type="button"
                                            className="appointment-delete-button"
                                            onClick={() => requestDeleteAppointment(selectedAppointment._id)}
                                        >
                                            <Trash2 size={16} />
                                            Delete Appointment
                                        </button>
                                    )}
                                </div>
                            </>
                        ) : null}
                    </div>
                </div>
            )}

            {/* Delete confirmation modal */}
            {pendingDeleteAppointmentId && (
                <div
                    className="appointment-confirm-overlay"
                    onClick={cancelDeleteAppointment}
                >
                    <div
                        className="appointment-confirm-modal"
                        role="alertdialog"
                        aria-modal="true"
                        aria-labelledby="delete-modal-title"
                        aria-describedby="delete-modal-description"
                        onClick={(event) => event.stopPropagation()}
                    >
                        <div className="appointment-confirm-icon">
                            <Trash2 size={25} />
                        </div>

                        <h3 id="delete-modal-title">
                            Delete Appointment?
                        </h3>

                        <p id="delete-modal-description">
                            Are you sure you want to delete this appointment?
                            This action cannot be undone.
                        </p>

                        <div className="appointment-confirm-actions">
                            <button
                                type="button"
                                className="appointment-confirm-cancel"
                                onClick={cancelDeleteAppointment}
                                disabled={Boolean(deletingAppointmentId)}
                            >
                                Cancel
                            </button>

                            <button
                                type="button"
                                className="appointment-confirm-delete"
                                onClick={confirmDeleteAppointment}
                                disabled={Boolean(deletingAppointmentId)}
                            >
                                <Trash2 size={16} />

                                {deletingAppointmentId
                                    ? "Deleting..."
                                    : "Yes, Delete"}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default Appointments;
