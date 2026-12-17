import { useEffect, useState } from "react";
import {
    Search,
    Pill,
    UserRound,
    Stethoscope,
    CalendarDays,
    Clock,
    FileText
} from "lucide-react";

import { getPrescriptions } from "../services/dashboardService";

function Prescriptions() {
    const [prescriptions, setPrescriptions] = useState([]);
    const [searchTerm, setSearchTerm] = useState("");
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        const fetchPrescriptions = async () => {
            try {
                const data = await getPrescriptions();
                setPrescriptions(data.prescriptions || []);
            } catch (error) {
                setError(
                    error.response?.data?.message ||
                    "Unable to load prescriptions."
                );
            } finally {
                setIsLoading(false);
            }
        };

        fetchPrescriptions();
    }, []);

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

    const formatDate = (date) => {
        if (!date) return "Not specified";

        return new Date(date).toLocaleDateString("en-GB", {
            day: "2-digit",
            month: "short",
            year: "numeric"
        });
    };

    return (
        <div className="prescriptions-page">
            <div className="prescriptions-heading">
                <div>
                    <h2>Prescriptions</h2>
                    <p>View prescribed medications and treatment instructions.</p>
                </div>

                <div className="prescriptions-count">
                    <Pill size={20} />
                    <span>{prescriptions.length} Prescriptions</span>
                </div>
            </div>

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
