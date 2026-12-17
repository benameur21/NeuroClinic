import { useEffect, useState } from "react";
import {
    Search,
    CalendarDays,
    Clock,
    UserRound,
    Stethoscope
} from "lucide-react";

import { getAppointments } from "../services/dashboardService";

function Appointments() {
    const [appointments, setAppointments] = useState([]);
    const [searchTerm, setSearchTerm] = useState("");
    const [selectedStatus, setSelectedStatus] = useState("all");
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        const fetchAppointments = async () => {
            try {
                const data = await getAppointments();
                setAppointments(data.appointments || []);
            } catch (error) {
                setError(
                    error.response?.data?.message ||
                    "Unable to load appointments."
                );
            } finally {
                setIsLoading(false);
            }
        };

        fetchAppointments();
    }, []);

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

    const formatDate = (date) => {
        return new Date(date).toLocaleDateString("en-GB", {
            day: "2-digit",
            month: "short",
            year: "numeric"
        });
    };

    const formatStatus = (status) => {
        return status.charAt(0).toUpperCase() + status.slice(1);
    };

    return (
        <div className="appointments-page">
            <div className="appointments-heading">
                <div>
                    <h2>Appointments</h2>
                    <p>Manage and track your clinic appointments.</p>
                </div>

                <div className="appointments-count">
                    <CalendarDays size={20} />
                    <span>{appointments.length} Appointments</span>
                </div>
            </div>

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
                                            <strong>
                                                {formatDate(appointment.date)}
                                            </strong>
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
                            </div>
                        ))
                    ) : (
                        <p className="appointments-message">
                            No appointments found.
                        </p>
                    )}
                </div>
            )}
        </div>
    );
}

export default Appointments;
