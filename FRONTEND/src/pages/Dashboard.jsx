
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useSelector } from "react-redux";

import {
    Users,
    CalendarDays,
    Clock,
    ClipboardCheck
} from "lucide-react";

import {
    getAppointments,
    getPatients
} from "../services/dashboardService";

// Return a local date in YYYY-MM-DD format
const getDateKey = (dateValue) => {
    const date = new Date(dateValue);

    if (Number.isNaN(date.getTime())) {
        return "";
    }

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
};

function Dashboard() {
    const user = useSelector((state) => state.auth.user);
    const role = user?.role;

    const [appointments, setAppointments] = useState([]);
    const [patients, setPatients] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        const fetchDashboardData = async () => {
            try {
                setLoading(true);
                setError("");

                const [appointmentData, patientData] = await Promise.all([
                    getAppointments(),
                    role !== "patient"
                        ? getPatients()
                        : Promise.resolve({ patients: [] })
                ]);

                setAppointments(appointmentData.appointments || []);
                setPatients(patientData.patients || []);
            } catch (error) {
                setError(
                    error.response?.data?.message ||
                    "Unable to load dashboard information."
                );
            } finally {
                setLoading(false);
            }
        };

        if (role) {
            fetchDashboardData();
        }
    }, [role]);

    const today = getDateKey(new Date());

    const todayAppointments = appointments.filter(
        (appointment) => getDateKey(appointment.date) === today
    );

    const pendingAppointments = appointments.filter(
        (appointment) => appointment.status === "pending"
    );

    const completedToday = todayAppointments.filter(
        (appointment) => appointment.status === "completed"
    );

    const statistics = [
        {
            label: role === "patient" ? "My Appointments" : "Registered Patients",
            value: role === "patient" ? appointments.length : patients.length,
            detail: role === "patient"
                ? "Appointments on your account"
                : "Patients accessible to you",
            icon: Users,
            className: "patients-stat"
        },
        {
            label: "Today's Consultations",
            value: todayAppointments.length,
            detail: "Scheduled for today",
            icon: CalendarDays,
            className: "consultations-stat"
        },
        {
            label: "Pending Appointments",
            value: pendingAppointments.length,
            detail: "Awaiting confirmation",
            icon: Clock,
            className: "pending-stat"
        },
        {
            label: "Completed Today",
            value: completedToday.length,
            detail: "Consultations completed",
            icon: ClipboardCheck,
            className: "completed-stat"
        }
    ];

    if (loading) {
        return (
            <div className="dashboard-page">
                <p>Loading dashboard...</p>
            </div>
        );
    }

    if (error) {
        return (
            <div className="dashboard-page">
                <p>{error}</p>
            </div>
        );
    }

    return (
        <div className="dashboard-page">
            <section className="dashboard-intro">
                <div>
                    <span className="section-eyebrow">
                        CLINIC OVERVIEW
                    </span>

                    <h2>Daily activity</h2>

                    <p>
                        Here's an overview of what's happening
                        in your clinic today.
                    </p>
                </div>
            </section>

            <section className="statistics-grid">
                {statistics.map((statistic) => {
                    const Icon = statistic.icon;

                    return (
                        <article
                            className={`statistic-card ${statistic.className}`}
                            key={statistic.label}
                        >
                            <div className="statistic-top">
                                <span>{statistic.label}</span>
                                <Icon size={21} />
                            </div>

                            <h3>{statistic.value}</h3>

                            <p>{statistic.detail}</p>
                        </article>
                    );
                })}
            </section>

            <section className="appointments-section">
                <div className="appointments-heading">
                    <div>
                        <span className="section-eyebrow">
                            CLINICAL ACTIVITY
                        </span>

                        <h2>Today's appointments</h2>

                        <p>Consultations scheduled for today.</p>
                    </div>

                    <Link
                        to="/appointments"
                        className="view-all-button"
                    >
                        View all appointments
                    </Link>
                </div>

                <div className="appointments-table-wrapper">
                    <table className="appointments-table">
                        <thead>
                            <tr>
                                <th>Patient</th>
                                <th>Doctor</th>
                                <th>Time</th>
                                <th>Reason</th>
                                <th>Status</th>
                            </tr>
                        </thead>

                        <tbody>
                            {todayAppointments.length > 0 ? (
                                todayAppointments.map((appointment) => (
                                    <tr key={appointment._id}>
                                        <td>
                                            <div className="patient-cell">
                                                <strong>
                                                    {appointment.patient?.firstName}{" "}
                                                    {appointment.patient?.lastName}
                                                </strong>

                                                <span>
                                                    {appointment.patient?.email || "Patient"}
                                                </span>
                                            </div>
                                        </td>

                                        <td>
                                            Dr. {appointment.doctor?.firstName}{" "}
                                            {appointment.doctor?.lastName}
                                        </td>

                                        <td className="appointment-time">
                                            {appointment.startTime}
                                        </td>

                                        <td>
                                            {appointment.reason || "Consultation"}
                                        </td>

                                        <td>
                                            <span
                                                className={`appointment-status ${appointment.status}`}
                                            >
                                                {appointment.status}
                                            </span>
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan="5">
                                        No appointments scheduled for today.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </section>
        </div>
    );
}

export default Dashboard;
