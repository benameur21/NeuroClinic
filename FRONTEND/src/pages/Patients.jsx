
import { useEffect, useState } from "react";
import { useSelector } from "react-redux";

import {
    Search,
    UserRound,
    Users,
    Plus,
    X,
    Save,
    Pencil,
    Trash2,
    AlertTriangle,
    Check
} from "lucide-react";

import {
    getPatients,
    getDoctors,
    createPatient,
    getPatientById,
    updatePatient,
    deletePatient
} from "../services/dashboardService";

function Patients() {
    const user = useSelector((state) => state.auth.user);
    const role = user?.role;

    const [patients, setPatients] = useState([]);
    const [searchTerm, setSearchTerm] = useState("");
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState("");

    const [showForm, setShowForm] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [successMessage, setSuccessMessage] = useState("");

    // Doctors available for patient assignment
    const [doctors, setDoctors] = useState([]);
    const [selectedDoctorIds, setSelectedDoctorIds] = useState([]);
    const [isLoadingDoctors, setIsLoadingDoctors] = useState(false);
    const [doctorSearch, setDoctorSearch] = useState("");

    // Patient details
    const [selectedPatient, setSelectedPatient] = useState(null);
    const [isDetailsLoading, setIsDetailsLoading] = useState(false);
    const [detailsError, setDetailsError] = useState("");

    // Update patient
    const [isEditing, setIsEditing] = useState(false);
    const [editingPatientId, setEditingPatientId] = useState(null);

    // Delete patient
    const [showDeleteConfirmation, setShowDeleteConfirmation] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);
    const [deleteError, setDeleteError] = useState("");

    // Patient form
    const [formData, setFormData] = useState({
        firstName: "",
        lastName: "",
        dateOfBirth: "",
        gender: "",
        email: "",
        phone: "",
        address: ""
    });

    const canCreatePatient = ["admin", "receptionist"].includes(role);
    const canEditPatient = ["admin", "receptionist"].includes(role);
    const canDeletePatient = role === "admin";

    // Refresh the patient list
    const fetchPatients = async () => {
        try {
            const data = await getPatients();

            setPatients(data.patients || []);
            setError("");
        } catch (error) {
            setError(
                error.response?.data?.message ||
                "Unable to load patients."
            );
        } finally {
            setIsLoading(false);
        }
    };

    // Load patients when the page opens
    useEffect(() => {
        let isMounted = true;

        const loadPatients = async () => {
            try {
                const data = await getPatients();

                if (isMounted) {
                    setPatients(data.patients || []);
                }
            } catch (error) {
                if (isMounted) {
                    setError(
                        error.response?.data?.message ||
                        "Unable to load patients."
                    );
                }
            } finally {
                if (isMounted) {
                    setIsLoading(false);
                }
            }
        };

        loadPatients();

        return () => {
            isMounted = false;
        };
    }, []);

    // Load one patient's details
    const handleViewPatient = async (patientId) => {
        setSelectedPatient(null);
        setDetailsError("");
        setIsDetailsLoading(true);

        try {
            const data = await getPatientById(patientId);

            setSelectedPatient(data);
        } catch (error) {
            setDetailsError(
                error.response?.data?.message ||
                "Unable to load patient details."
            );
        } finally {
            setIsDetailsLoading(false);
        }
    };

    // Close patient details
    const handleCloseDetails = () => {
        if (isDeleting || showDeleteConfirmation) {
            return;
        }

        setSelectedPatient(null);
        setDetailsError("");
        setIsDetailsLoading(false);
    };

    // Reset the patient form
    const resetForm = () => {
        setFormData({
            firstName: "",
            lastName: "",
            dateOfBirth: "",
            gender: "",
            email: "",
            phone: "",
            address: ""
        });

        setSelectedDoctorIds([]);
        setDoctorSearch("");
        setIsEditing(false);
        setEditingPatientId(null);
    };

    // Open the form to create a patient
    const handleOpenCreateForm = async () => {
        resetForm();
        setError("");
        setSuccessMessage("");
        setShowForm(true);

        setIsLoadingDoctors(true);

        try {
            const data = await getDoctors();

            setDoctors(data.doctors || []);
        } catch (error) {
            setError(
                error.response?.data?.message ||
                "Unable to load doctors."
            );
        } finally {
            setIsLoadingDoctors(false);
        }
    };

    // Open the form to edit a patient
    const handleEditPatient = () => {
        if (!selectedPatient || !canEditPatient) {
            return;
        }

        setFormData({
            firstName: selectedPatient.firstName || "",
            lastName: selectedPatient.lastName || "",
            dateOfBirth: selectedPatient.dateOfBirth
                ? selectedPatient.dateOfBirth.split("T")[0]
                : "",
            gender: selectedPatient.gender || "",
            email: selectedPatient.email || "",
            phone: selectedPatient.phone || "",
            address: selectedPatient.address || ""
        });

        setEditingPatientId(selectedPatient._id);
        setIsEditing(true);
        setError("");
        setSuccessMessage("");
        setSelectedPatient(null);
        setShowForm(true);
    };

    // Open the delete confirmation popup
    const handleOpenDeleteConfirmation = () => {
        if (!selectedPatient || !canDeletePatient || isDeleting) {
            return;
        }

        setDeleteError("");
        setShowDeleteConfirmation(true);
    };

    // Close the delete confirmation popup
    const handleCloseDeleteConfirmation = () => {
        if (isDeleting) {
            return;
        }

        setShowDeleteConfirmation(false);
        setDeleteError("");
    };

    // Confirm and delete patient
    const handleDeletePatient = async () => {
        if (!selectedPatient || !canDeletePatient || isDeleting) {
            return;
        }

        setIsDeleting(true);
        setDeleteError("");
        setError("");
        setSuccessMessage("");

        try {
            await deletePatient(selectedPatient._id);

            setShowDeleteConfirmation(false);
            setSelectedPatient(null);
            setSuccessMessage("Patient deleted successfully.");

            await fetchPatients();
        } catch (error) {
            setDeleteError(
                error.response?.data?.message ||
                "Unable to delete patient."
            );
        } finally {
            setIsDeleting(false);
        }
    };

    // Update form fields
    const handleChange = (event) => {
        const { name, value } = event.target;

        setFormData((previousData) => ({
            ...previousData,
            [name]: value
        }));
    };

    // Select or deselect a doctor
    const handleDoctorSelection = (doctorId) => {
        setSelectedDoctorIds((previousIds) => {
            if (previousIds.includes(doctorId)) {
                return previousIds.filter((id) => id !== doctorId);
            }

            return [...previousIds, doctorId];
        });
    };

    // Filter doctors by name or specialty
    const filteredDoctors = doctors.filter((doctor) => {
        const fullName =
            `${doctor.firstName} ${doctor.lastName}`.toLowerCase();

        const specialty = (doctor.specialty || "").toLowerCase();
        const search = doctorSearch.toLowerCase().trim();

        return fullName.includes(search) || specialty.includes(search);
    });

    // Create or update a patient
    const handleSubmitPatient = async (event) => {
        event.preventDefault();

        setError("");
        setSuccessMessage("");
        setIsSubmitting(true);

        try {
            const patientData = {
                firstName: formData.firstName.trim(),
                lastName: formData.lastName.trim(),
                dateOfBirth: formData.dateOfBirth,
                gender: formData.gender,
                phone: formData.phone.trim(),
                email: formData.email.trim(),
                address: formData.address.trim()
            };

            if (isEditing) {
                await updatePatient(
                    editingPatientId,
                    patientData
                );

                setSuccessMessage("Patient updated successfully.");
            } else {
                await createPatient({
                    ...patientData,
                    doctors: selectedDoctorIds
                });

                setSuccessMessage("Patient created successfully.");
            }

            resetForm();
            setShowForm(false);

            await fetchPatients();
        } catch (error) {
            setError(
                error.response?.data?.message ||
                `Unable to ${isEditing ? "update" : "create"} patient.`
            );
        } finally {
            setIsSubmitting(false);
        }
    };

    // Filter patients by name
    const filteredPatients = patients.filter((patient) => {
        const fullName = `${patient.firstName} ${patient.lastName}`;

        return fullName
            .toLowerCase()
            .includes(searchTerm.toLowerCase());
    });

    return (
        <div className="patients-page">

            {/* Page Heading */}
            <div className="patients-heading">
                <div>
                    <h2>Patients</h2>
                    <p>Manage and view your clinic patients.</p>
                </div>

                <div className="patients-count">
                    <Users size={20} />
                    <span>{patients.length} Patients</span>
                </div>
            </div>

            {/* Search and Add Patient */}
            <div className="patients-toolbar">
                <div className="patients-search">
                    <Search size={18} />

                    <input
                        type="text"
                        placeholder="Search patients by name..."
                        value={searchTerm}
                        onChange={(event) => setSearchTerm(event.target.value)}
                    />
                </div>

                {canCreatePatient && (
                    <button
                        type="button"
                        className="patients-add-button"
                        onClick={handleOpenCreateForm}
                    >
                        <Plus size={18} />
                        Add Patient
                    </button>
                )}
            </div>

            {/* Success Message */}
            {successMessage && (
                <p className="patients-success" role="status">
                    {successMessage}
                </p>
            )}

            {/* Error Message */}
            {error && (
                <p className="patients-error" role="alert">
                    {error}
                </p>
            )}

            {/* Create and Update Patient Form */}
            {showForm && canCreatePatient && (
                <form
                    className="patient-form"
                    onSubmit={handleSubmitPatient}
                >
                    <div className="patient-form-heading">
                        <div>
                            <h3>
                                {isEditing ? "Update Patient" : "New Patient"}
                            </h3>

                            <p>
                                {isEditing
                                    ? "Modify the patient's information."
                                    : "Enter the patient's personal information."}
                            </p>
                        </div>

                        <button
                            type="button"
                            className="patient-modal-close"
                            onClick={() => {
                                setShowForm(false);
                                resetForm();
                            }}
                            disabled={isSubmitting}
                            aria-label="Close form"
                        >
                            <X size={20} />
                        </button>
                    </div>

                    <div className="patient-form-grid">
                        <div className="patient-form-field">
                            <label htmlFor="firstName">First Name *</label>
                            <input
                                id="firstName"
                                name="firstName"
                                type="text"
                                value={formData.firstName}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <div className="patient-form-field">
                            <label htmlFor="lastName">Last Name *</label>
                            <input
                                id="lastName"
                                name="lastName"
                                type="text"
                                value={formData.lastName}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <div className="patient-form-field">
                            <label htmlFor="dateOfBirth">Date of Birth *</label>
                            <input
                                id="dateOfBirth"
                                name="dateOfBirth"
                                type="date"
                                value={formData.dateOfBirth}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <div className="patient-form-field">
                            <label htmlFor="gender">Gender *</label>
                            <select
                                id="gender"
                                name="gender"
                                value={formData.gender}
                                onChange={handleChange}
                                required
                            >
                                <option value="">Select gender</option>
                                <option value="male">Male</option>
                                <option value="female">Female</option>
                            </select>
                        </div>

                        <div className="patient-form-field">
                            <label htmlFor="phone">Phone *</label>
                            <input
                                id="phone"
                                name="phone"
                                type="tel"
                                value={formData.phone}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <div className="patient-form-field">
                            <label htmlFor="email">Email</label>
                            <input
                                id="email"
                                name="email"
                                type="email"
                                value={formData.email}
                                onChange={handleChange}
                            />
                        </div>

                        <div className="patient-form-field patient-form-full">
                            <label htmlFor="address">Address</label>
                            <input
                                id="address"
                                name="address"
                                type="text"
                                value={formData.address}
                                onChange={handleChange}
                            />
                        </div>

                        {/* Doctor Assignment - Create Patient Only */}
                        {!isEditing && (
                            <div className="patient-form-field patient-form-full">
                                <div className="doctor-assignment-heading">
                                    <div>
                                        <label>Assign Doctors</label>
                                        <p>
                                            Select one or more doctors for this patient.
                                        </p>
                                    </div>

                                    <span className="doctor-selection-count">
                                        {selectedDoctorIds.length} selected
                                    </span>
                                </div>

                                {isLoadingDoctors ? (
                                    <p className="patients-message">
                                        Loading doctors...
                                    </p>
                                ) : doctors.length > 0 ? (
                                    <div className="doctor-assignment-panel">

                                        <div className="doctor-search">
                                            <Search size={17} />

                                            <input
                                                type="text"
                                                placeholder="Search by doctor name or specialty..."
                                                value={doctorSearch}
                                                onChange={(event) =>
                                                    setDoctorSearch(event.target.value)
                                                }
                                            />

                                            {doctorSearch && (
                                                <button
                                                    type="button"
                                                    onClick={() => setDoctorSearch("")}
                                                    aria-label="Clear search"
                                                >
                                                    <X size={16} />
                                                </button>
                                            )}
                                        </div>

                                        <div className="doctor-selection-list">
                                            {filteredDoctors.length > 0 ? (
                                                filteredDoctors.map((doctor) => {
                                                    const isSelected =
                                                        selectedDoctorIds.includes(
                                                            doctor._id
                                                        );

                                                    return (
                                                        <label
                                                            key={doctor._id}
                                                            className={`doctor-selection-card ${
                                                                isSelected ? "selected" : ""
                                                            }`}
                                                        >
                                                            <input
                                                                type="checkbox"
                                                                checked={isSelected}
                                                                onChange={() =>
                                                                    handleDoctorSelection(
                                                                        doctor._id
                                                                    )
                                                                }
                                                            />

                                                            <span className="doctor-selection-checkbox">
                                                                {isSelected && (
                                                                    <Check size={15} />
                                                                )}
                                                            </span>

                                                            <span className="doctor-selection-avatar">
                                                                <UserRound size={19} />
                                                            </span>

                                                            <span className="doctor-selection-info">
                                                                <strong>
                                                                    Dr. {doctor.firstName}{" "}
                                                                    {doctor.lastName}
                                                                </strong>

                                                                <small>
                                                                    {doctor.specialty || "General"}
                                                                </small>
                                                            </span>

                                                            {isSelected && (
                                                                <span className="doctor-selected-label">
                                                                    Selected
                                                                </span>
                                                            )}
                                                        </label>
                                                    );
                                                })
                                            ) : (
                                                <p className="patients-message">
                                                    No doctors match your search.
                                                </p>
                                            )}
                                        </div>
                                    </div>
                                ) : (
                                    <p className="patients-message">
                                        No doctors available.
                                    </p>
                                )}
                            </div>
                        )}
                    </div>

                    <div className="patient-form-actions">
                        <button
                            type="button"
                            className="patient-cancel-button"
                            onClick={() => {
                                setShowForm(false);
                                resetForm();
                            }}
                            disabled={isSubmitting}
                        >
                            Cancel
                        </button>

                        <button
                            type="submit"
                            className="patients-add-button"
                            disabled={isSubmitting || isLoadingDoctors}
                        >
                            <Save size={17} />

                            {isSubmitting
                                ? "Saving..."
                                : isEditing
                                    ? "Update Patient"
                                    : "Save Patient"}
                        </button>
                    </div>
                </form>
            )}

            {/* Patient List */}
            {isLoading && (
                <p className="patients-message" role="status">
                    Loading patients...
                </p>
            )}

            {!isLoading && !error && (
                <div className="patients-list">
                    {filteredPatients.length > 0 ? (
                        filteredPatients.map((patient) => (
                            <button
                                type="button"
                                className="patient-card"
                                key={patient._id}
                                onClick={() => handleViewPatient(patient._id)}
                            >
                                <div className="patient-avatar">
                                    <UserRound size={22} />
                                </div>

                                <div className="patient-info">
                                    <h3>
                                        {patient.firstName} {patient.lastName}
                                    </h3>

                                    <p>
                                        {patient.email || "No email available"}
                                    </p>

                                    <span>
                                        {patient.phone || "No phone available"}
                                    </span>
                                </div>
                            </button>
                        ))
                    ) : (
                        <p className="patients-message">
                            No patients found.
                        </p>
                    )}
                </div>
            )}

            {/* Patient Details Popup */}
            {(isDetailsLoading || detailsError || selectedPatient) && (
                <div
                    className="patient-modal-overlay"
                    onClick={handleCloseDetails}
                >
                    <div
                        className="patient-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="patient-details-title"
                        onClick={(event) => event.stopPropagation()}
                    >
                        <div className="patient-modal-heading">
                            <div>
                                <h3 id="patient-details-title">
                                    Patient Details
                                </h3>

                                <p>Complete patient information</p>
                            </div>

                            <button
                                type="button"
                                className="patient-modal-close"
                                onClick={handleCloseDetails}
                                aria-label="Close patient details"
                                disabled={isDeleting || showDeleteConfirmation}
                            >
                                <X size={20} />
                            </button>
                        </div>

                        {isDetailsLoading && (
                            <p className="patients-message" role="status">
                                Loading patient details...
                            </p>
                        )}

                        {detailsError && (
                            <p className="patients-error" role="alert">
                                {detailsError}
                            </p>
                        )}

                        {selectedPatient && (
                            <div className="patient-details-content">
                                <div className="patient-details-profile">
                                    <div className="patient-avatar">
                                        <UserRound size={28} />
                                    </div>

                                    <div>
                                        <h4>
                                            {selectedPatient.firstName}{" "}
                                            {selectedPatient.lastName}
                                        </h4>

                                        <p>
                                            {selectedPatient.email ||
                                                "No email available"}
                                        </p>
                                    </div>
                                </div>

                                <div className="patient-details-grid">
                                    <div>
                                        <span>Date of Birth</span>
                                        <strong>
                                            {selectedPatient.dateOfBirth
                                                ? new Date(
                                                    selectedPatient.dateOfBirth
                                                ).toLocaleDateString()
                                                : "Not provided"}
                                        </strong>
                                    </div>

                                    <div>
                                        <span>Gender</span>
                                        <strong>
                                            {selectedPatient.gender || "Not provided"}
                                        </strong>
                                    </div>

                                    <div>
                                        <span>Phone</span>
                                        <strong>
                                            {selectedPatient.phone || "Not provided"}
                                        </strong>
                                    </div>

                                    <div>
                                        <span>Email</span>
                                        <strong>
                                            {selectedPatient.email || "Not provided"}
                                        </strong>
                                    </div>

                                    <div className="patient-details-full">
                                        <span>Address</span>
                                        <strong>
                                            {selectedPatient.address || "Not provided"}
                                        </strong>
                                    </div>
                                </div>

                                <div className="patient-form-actions">
                                    {canEditPatient && (
                                        <button
                                            type="button"
                                            className="patients-add-button"
                                            onClick={handleEditPatient}
                                            disabled={isDeleting}
                                        >
                                            <Pencil size={17} />
                                            Edit Patient
                                        </button>
                                    )}

                                    {canDeletePatient && (
                                        <button
                                            type="button"
                                            className="patient-delete-button"
                                            onClick={handleOpenDeleteConfirmation}
                                            disabled={isDeleting}
                                        >
                                            <Trash2 size={17} />
                                            Delete Patient
                                        </button>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* Delete Confirmation Popup */}
            {showDeleteConfirmation && selectedPatient && (
                <div
                    className="patient-modal-overlay delete-confirmation-overlay"
                    onClick={handleCloseDeleteConfirmation}
                >
                    <div
                        className="delete-confirmation-modal"
                        role="alertdialog"
                        aria-modal="true"
                        aria-labelledby="delete-patient-title"
                        aria-describedby="delete-patient-description"
                        onClick={(event) => event.stopPropagation()}
                    >
                        <div className="delete-confirmation-icon">
                            <AlertTriangle size={28} />
                        </div>

                        <button
                            type="button"
                            className="patient-modal-close delete-confirmation-close"
                            onClick={handleCloseDeleteConfirmation}
                            disabled={isDeleting}
                            aria-label="Close confirmation"
                        >
                            <X size={20} />
                        </button>

                        <div className="delete-confirmation-content">
                            <h3 id="delete-patient-title">
                                Delete Patient?
                            </h3>

                            <p id="delete-patient-description">
                                Are you sure you want to delete{" "}
                                <strong>
                                    {selectedPatient.firstName}{" "}
                                    {selectedPatient.lastName}
                                </strong>
                                ? This action cannot be undone.
                            </p>

                            <p className="delete-confirmation-warning">
                                <AlertTriangle size={15} />
                                All deletion restrictions will be checked before proceeding.
                            </p>

                            {deleteError && (
                                <p className="patients-error" role="alert">
                                    {deleteError}
                                </p>
                            )}
                        </div>

                        <div className="delete-confirmation-actions">
                            <button
                                type="button"
                                className="patient-cancel-button"
                                onClick={handleCloseDeleteConfirmation}
                                disabled={isDeleting}
                            >
                                Cancel
                            </button>

                            <button
                                type="button"
                                className="patient-delete-button"
                                onClick={handleDeletePatient}
                                disabled={isDeleting}
                            >
                                <Trash2 size={17} />

                                {isDeleting
                                    ? "Deleting..."
                                    : "Yes, Delete Patient"}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default Patients;
