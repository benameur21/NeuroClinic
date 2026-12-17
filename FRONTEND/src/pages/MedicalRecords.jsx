
import { useEffect, useState } from "react";
import {
    Search,
    FileText,
    UserRound,
    Stethoscope,
    CalendarDays,
    ClipboardList
} from "lucide-react";

import { getMedicalRecords } from "../services/dashboardService";

function MedicalRecords() {
    const [medicalRecords, setMedicalRecords] = useState([]);
    const [searchTerm, setSearchTerm] = useState("");
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        const fetchMedicalRecords = async () => {
            try {
                const data = await getMedicalRecords();
                setMedicalRecords(data.medicalRecords || []);
            } catch (error) {
                setError(
                    error.response?.data?.message ||
                    "Unable to load medical records."
                );
            } finally {
                setIsLoading(false);
            }
        };

        fetchMedicalRecords();
    }, []);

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

    const formatDate = (date) => {
        if (!date) return "Not specified";

        return new Date(date).toLocaleDateString("en-GB", {
            day: "2-digit",
            month: "short",
            year: "numeric"
        });
    };

    return (
        <div className="medical-records-page">
            <div className="medical-records-heading">
                <div>
                    <h2>Medical Records</h2>
                    <p>Access and review patient consultation records.</p>
                </div>

                <div className="medical-records-count">
                    <FileText size={20} />
                    <span>{medicalRecords.length} Records</span>
                </div>
            </div>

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
