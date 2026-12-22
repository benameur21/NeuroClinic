import { useEffect, useState } from "react";
import { useSelector } from "react-redux";

import {
    Search,
    Stethoscope,
    Users,
    Plus,
    X,
    Save,
    Pencil,
    Trash2,
    AlertTriangle
} from "lucide-react";

import {
    getUsers,
    createDoctor,
    updateDoctor,
    deleteDoctor
} from "../services/dashboardService";

function Doctors() {
    const user = useSelector((state) => state.auth.user);
    const role = user?.role;

    const [doctors, setDoctors] = useState([]);
    const [searchTerm, setSearchTerm] = useState("");
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState("");

    const [showForm, setShowForm] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [successMessage, setSuccessMessage] = useState("");

    // Doctor details
    const [selectedDoctor, setSelectedDoctor] = useState(null);
    const [detailsError, setDetailsError] = useState("");

    // Update doctor
    const [isEditing, setIsEditing] = useState(false);
    const [editingDoctorId, setEditingDoctorId] = useState(null);

    // Delete doctor
    const [showDeleteConfirmation, setShowDeleteConfirmation] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);
    const [deleteError, setDeleteError] = useState("");

    // Doctor form
    const [formData, setFormData] = useState({
        firstName: "",
        lastName: "",
        email: "",
        password: "",
        phone: "",
        specialty: ""
    });

    const canCreateDoctor = role === "admin";
    const canEditDoctor = role === "admin";
    const canDeleteDoctor = role === "admin";

    // Refresh the doctor list
    const fetchDoctors = async () => {
        try {
            const data = await getUsers();

            const doctorUsers = (data.users || []).filter(
                (user) => user.role === "doctor"
            );

            setDoctors(doctorUsers);
            setError("");
        } catch (error) {
            setError(
                error.response?.data?.message ||
                "Unable to load doctors."
            );
        } finally {
            setIsLoading(false);
        }
    };

    // Load doctors when the page opens
    useEffect(() => {
        let isMounted = true;

        const loadDoctors = async () => {
            try {
                const data = await getUsers();

                const doctorUsers = (data.users || []).filter(
                    (user) => user.role === "doctor"
                );

                if (isMounted) {
                    setDoctors(doctorUsers);
                }
            } catch (error) {
                if (isMounted) {
                    setError(
                        error.response?.data?.message ||
                        "Unable to load doctors."
                    );
                }
            } finally {
                if (isMounted) {
                    setIsLoading(false);
                }
            }
        };

        loadDoctors();

        return () => {
            isMounted = false;
        };
    }, []);

    // Close the delete modal with Escape
    useEffect(() => {
        if (!showDeleteConfirmation) {
            return;
        }

        const handleKeyDown = (event) => {
            if (event.key === "Escape" && !isDeleting) {
                setShowDeleteConfirmation(false);
                setDeleteError("");
            }
        };

        document.addEventListener("keydown", handleKeyDown);

        return () => {
            document.removeEventListener("keydown", handleKeyDown);
        };
    }, [showDeleteConfirmation, isDeleting]);

    // Reset the doctor form
    const resetForm = () => {
        setFormData({
            firstName: "",
            lastName: "",
            email: "",
            password: "",
            phone: "",
            specialty: ""
        });

        setIsEditing(false);
        setEditingDoctorId(null);
    };

    // Open the form to create a doctor
    const handleOpenCreateForm = () => {
        resetForm();
        setError("");
        setSuccessMessage("");
        setShowForm(true);
    };

    // Open the form to edit a doctor
    const handleEditDoctor = () => {
        if (!selectedDoctor || !canEditDoctor) {
            return;
        }

        setFormData({
            firstName: selectedDoctor.firstName || "",
            lastName: selectedDoctor.lastName || "",
            email: selectedDoctor.email || "",
            password: "",
            phone: selectedDoctor.phone || "",
            specialty: selectedDoctor.specialty || ""
        });

        setEditingDoctorId(selectedDoctor._id);
        setIsEditing(true);

        setError("");
        setDetailsError("");
        setSuccessMessage("");

        setSelectedDoctor(null);
        setShowForm(true);
    };

    // Close the doctor form
    const handleCloseForm = () => {
        if (isSubmitting) {
            return;
        }

        setShowForm(false);
        resetForm();
    };

    // View doctor details
    const handleViewDoctor = (doctor) => {
        setSelectedDoctor(doctor);
        setDetailsError("");
        setError("");
        setSuccessMessage("");
    };

    // Close doctor details
    const handleCloseDetails = () => {
        if (isDeleting || showDeleteConfirmation) {
            return;
        }

        setSelectedDoctor(null);
        setDetailsError("");
    };

    // Handle doctor form changes
    const handleChange = (event) => {
        const { name, value } = event.target;

        setFormData((previousData) => ({
            ...previousData,
            [name]: value
        }));
    };

    // Create or update a doctor
    const handleSubmitDoctor = async (event) => {
        event.preventDefault();

        setError("");
        setSuccessMessage("");
        setIsSubmitting(true);

        try {
            const doctorData = {
                firstName: formData.firstName.trim(),
                lastName: formData.lastName.trim(),
                email: formData.email.trim(),
                phone: formData.phone.trim(),
                specialty: formData.specialty.trim()
            };

            if (isEditing) {
                await updateDoctor(editingDoctorId, doctorData);

                setSuccessMessage("Doctor updated successfully.");
                setSelectedDoctor(null);
            } else {
                await createDoctor({
                    ...doctorData,
                    password: formData.password,
                    role: "doctor"
                });

                setSuccessMessage("Doctor created successfully.");
            }

            resetForm();
            setShowForm(false);

            await fetchDoctors();
        } catch (error) {
            setError(
                error.response?.data?.message ||
                `Unable to ${isEditing ? "update" : "create"} doctor.`
            );
        } finally {
            setIsSubmitting(false);
        }
    };

    // Open the delete confirmation modal
    const handleOpenDeleteConfirmation = () => {
        if (!selectedDoctor || !canDeleteDoctor || isDeleting) {
            return;
        }

        setDeleteError("");
        setShowDeleteConfirmation(true);
    };

    // Close the delete confirmation modal
    const handleCloseDeleteConfirmation = () => {
        if (isDeleting) {
            return;
        }

        setShowDeleteConfirmation(false);
        setDeleteError("");
    };

    // Confirm and delete a doctor
    const handleDeleteDoctor = async () => {
        if (!selectedDoctor || !canDeleteDoctor || isDeleting) {
            return;
        }

        setIsDeleting(true);
        setDeleteError("");
        setDetailsError("");
        setSuccessMessage("");

        try {
            await deleteDoctor(selectedDoctor._id);

            setShowDeleteConfirmation(false);
            setSelectedDoctor(null);
            setSuccessMessage("Doctor deleted successfully.");

            await fetchDoctors();
        } catch (error) {
            setDeleteError(
                error.response?.data?.message ||
                "Unable to delete doctor."
            );
        } finally {
            setIsDeleting(false);
        }
    };

    // Filter doctors by name or specialty
    const filteredDoctors = doctors.filter((doctor) => {
        const fullName = `${doctor.firstName} ${doctor.lastName}`;
        const specialty = doctor.specialty || "";

        return (
            fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
            specialty.toLowerCase().includes(searchTerm.toLowerCase())
        );
    });

    return (
        <div className="doctors-page">

            {/* Page Heading */}
            <div className="doctors-heading">
                <div>
                    <h2>Doctors</h2>
                    <p>Manage and view your clinic's medical team.</p>
                </div>

                <div className="doctors-count">
                    <Users size={20} />
                    <span>{doctors.length} Doctors</span>
                </div>
            </div>

            {/* Search and Add Doctor */}
            <div className="doctors-toolbar">
                <div className="doctors-search">
                    <Search size={18} />

                    <input
                        type="text"
                        placeholder="Search doctors by name or specialty..."
                        aria-label="Search doctors"
                        value={searchTerm}
                        onChange={(event) => setSearchTerm(event.target.value)}
                    />
                </div>

                {canCreateDoctor && (
                    <button
                        type="button"
                        className="doctors-add-button"
                        onClick={handleOpenCreateForm}
                    >
                        <Plus size={18} />
                        Add Doctor
                    </button>
                )}
            </div>

            {/* Success Message */}
            {successMessage && (
                <p className="doctors-success" role="status">
                    {successMessage}
                </p>
            )}

            {/* Error Message */}
            {error && (
                <p className="doctors-error" role="alert">
                    {error}
                </p>
            )}

            {/* Create and Update Doctor Form */}
            {showForm && canCreateDoctor && (
                <form
                    className="doctor-form"
                    onSubmit={handleSubmitDoctor}
                >
                    <div className="doctor-form-heading">
                        <div>
                            <h3>
                                {isEditing ? "Update Doctor" : "New Doctor"}
                            </h3>

                            <p>
                                {isEditing
                                    ? "Modify the doctor's information."
                                    : "Enter the doctor's account information."}
                            </p>
                        </div>

                        <button
                            type="button"
                            className="patient-modal-close"
                            onClick={handleCloseForm}
                            disabled={isSubmitting}
                            aria-label="Close form"
                        >
                            <X size={20} />
                        </button>
                    </div>

                    <div className="doctor-form-grid">
                        <div className="doctor-form-field">
                            <label htmlFor="doctor-firstName">
                                First Name *
                            </label>

                            <input
                                id="doctor-firstName"
                                name="firstName"
                                type="text"
                                value={formData.firstName}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <div className="doctor-form-field">
                            <label htmlFor="doctor-lastName">
                                Last Name *
                            </label>

                            <input
                                id="doctor-lastName"
                                name="lastName"
                                type="text"
                                value={formData.lastName}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <div className="doctor-form-field">
                            <label htmlFor="doctor-email">
                                Email *
                            </label>

                            <input
                                id="doctor-email"
                                name="email"
                                type="email"
                                value={formData.email}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        {!isEditing && (
                            <div className="doctor-form-field">
                                <label htmlFor="doctor-password">
                                    Password *
                                </label>

                                <input
                                    id="doctor-password"
                                    name="password"
                                    type="password"
                                    minLength={8}
                                    value={formData.password}
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                        )}

                        <div className="doctor-form-field">
                            <label htmlFor="doctor-phone">
                                Phone *
                            </label>

                            <input
                                id="doctor-phone"
                                name="phone"
                                type="tel"
                                value={formData.phone}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <div className="doctor-form-field">
                            <label htmlFor="doctor-specialty">
                                Specialty *
                            </label>

                            <input
                                id="doctor-specialty"
                                name="specialty"
                                type="text"
                                value={formData.specialty}
                                onChange={handleChange}
                                placeholder="e.g. Neurology"
                                required
                            />
                        </div>
                    </div>

                    <div className="doctor-form-actions">
                        <button
                            type="button"
                            className="patient-cancel-button"
                            onClick={handleCloseForm}
                            disabled={isSubmitting}
                        >
                            Cancel
                        </button>

                        <button
                            type="submit"
                            className="doctors-add-button"
                            disabled={isSubmitting}
                        >
                            <Save size={17} />

                            {isSubmitting
                                ? "Saving..."
                                : isEditing
                                    ? "Update Doctor"
                                    : "Save Doctor"}
                        </button>
                    </div>
                </form>
            )}

            {/* Doctors List */}
            {isLoading && (
                <p className="doctors-message" role="status">
                    Loading doctors...
                </p>
            )}

            {!isLoading && !error && (
                <div className="doctors-list">
                    {filteredDoctors.length > 0 ? (
                        filteredDoctors.map((doctor) => (
                            <button
                                type="button"
                                className="doctor-card"
                                key={doctor._id}
                                onClick={() => handleViewDoctor(doctor)}
                                aria-label={`View details for Dr. ${doctor.firstName} ${doctor.lastName}`}
                            >
                                <div className="doctor-avatar">
                                    <Stethoscope size={22} />
                                </div>

                                <div className="doctor-info">
                                    <h3>
                                        Dr. {doctor.firstName} {doctor.lastName}
                                    </h3>

                                    <span>
                                        {doctor.specialty ||
                                            "Specialty not specified"}
                                    </span>

                                    <p>
                                        {doctor.email || "No email available"}
                                    </p>

                                    <p>
                                        {doctor.phone || "No phone available"}
                                    </p>
                                </div>
                            </button>
                        ))
                    ) : (
                        <p className="doctors-message">
                            No doctors found.
                        </p>
                    )}
                </div>
            )}

            {/* Doctor Details Popup */}
            {selectedDoctor && (
                <div
                    className="patient-modal-overlay"
                    onClick={handleCloseDetails}
                >
                    <div
                        className="patient-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="doctor-details-title"
                        onClick={(event) => event.stopPropagation()}
                    >
                        <div className="patient-modal-heading">
                            <div>
                                <h3 id="doctor-details-title">
                                    Doctor Details
                                </h3>

                                <p>Complete doctor information</p>
                            </div>

                            <button
                                type="button"
                                className="patient-modal-close"
                                onClick={handleCloseDetails}
                                disabled={isDeleting || showDeleteConfirmation}
                                aria-label="Close doctor details"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        {detailsError && (
                            <p className="doctors-error" role="alert">
                                {detailsError}
                            </p>
                        )}

                        <div className="patient-details-content">

                            {/* Doctor Profile */}
                            <div className="patient-details-profile">
                                <div className="patient-avatar">
                                    <Stethoscope size={28} />
                                </div>

                                <div>
                                    <h4>
                                        Dr. {selectedDoctor.firstName}{" "}
                                        {selectedDoctor.lastName}
                                    </h4>

                                    <p>
                                        {selectedDoctor.specialty ||
                                            "Specialty not specified"}
                                    </p>
                                </div>
                            </div>

                            {/* Doctor Information */}
                            <div className="patient-details-grid">
                                <div>
                                    <span>Email</span>

                                    <strong>
                                        {selectedDoctor.email || "Not provided"}
                                    </strong>
                                </div>

                                <div>
                                    <span>Phone</span>

                                    <strong>
                                        {selectedDoctor.phone || "Not provided"}
                                    </strong>
                                </div>

                                <div className="patient-details-full">
                                    <span>Doctor ID</span>

                                    <strong>{selectedDoctor._id}</strong>
                                </div>
                            </div>

                            {/* Edit and Delete Actions */}
                            <div className="patient-form-actions">
                                {canEditDoctor && (
                                    <button
                                        type="button"
                                        className="doctors-add-button"
                                        onClick={handleEditDoctor}
                                        disabled={isDeleting || showDeleteConfirmation}
                                    >
                                        <Pencil size={17} />
                                        Edit Doctor
                                    </button>
                                )}

                                {canDeleteDoctor && (
                                    <button
                                        type="button"
                                        className="patient-delete-button"
                                        onClick={handleOpenDeleteConfirmation}
                                        disabled={isDeleting || showDeleteConfirmation}
                                    >
                                        <Trash2 size={17} />
                                        Delete Doctor
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Delete Confirmation Modal */}
            {showDeleteConfirmation && selectedDoctor && (
                <div
                    className="doctor-delete-modal-overlay"
                    onClick={handleCloseDeleteConfirmation}
                >
                    <div
                        className="doctor-delete-modal"
                        role="alertdialog"
                        aria-modal="true"
                        aria-labelledby="doctor-delete-title"
                        aria-describedby="doctor-delete-description"
                        onClick={(event) => event.stopPropagation()}
                    >
                        <div className="doctor-delete-icon">
                            <AlertTriangle size={26} />
                        </div>

                        <h3 id="doctor-delete-title">
                            Delete Doctor?
                        </h3>

                        <p id="doctor-delete-description">
                            Are you sure you want to delete{" "}
                            <strong>
                                Dr. {selectedDoctor.firstName}{" "}
                                {selectedDoctor.lastName}
                            </strong>
                            ? This action cannot be undone.
                        </p>

                        {deleteError && (
                            <p className="doctors-error" role="alert">
                                {deleteError}
                            </p>
                        )}

                        <div className="doctor-delete-modal-actions">
                            <button
                                type="button"
                                className="doctor-delete-cancel-button"
                                onClick={handleCloseDeleteConfirmation}
                                disabled={isDeleting}
                            >
                                Cancel
                            </button>

                            <button
                                type="button"
                                className="doctor-delete-confirm-button"
                                onClick={handleDeleteDoctor}
                                disabled={isDeleting}
                            >
                                <Trash2 size={16} />

                                {isDeleting
                                    ? "Deleting..."
                                    : "Delete Doctor"}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default Doctors;
