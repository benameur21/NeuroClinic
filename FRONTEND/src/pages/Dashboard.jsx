import { Users,CalendarDays, Clock,ClipboardCheck} from "lucide-react";

const statistics = [
    {
        label: "Registered Patients",
        value: "248",
        detail: "Patients in the clinic",
        icon: Users,
        className: "patients-stat"
    },
    {
        label: "Today's Consultations",
        value: "18",
        detail: "Scheduled for today",
        icon: CalendarDays,
        className: "consultations-stat"
    },
    {
        label: "Pending Appointments",
        value: "06",
        detail: "Awaiting confirmation",
        icon: Clock,
        className: "pending-stat"
    },
    {
        label: "Completed Today",
        value: "12",
        detail: "Consultations completed",
        icon: ClipboardCheck,
        className: "completed-stat"
    }
]

const appointments = [
    {
        id: "NC-001",
        patient: "Sara Trabelsi",
        patientId: "PAT-001",
        doctor: "Dr. Ahmed Ben Ali",
        time: "09:00",
        reason: "Neurological consultation",
        status: "Confirmed"
    },
    {
        id: "NC-002",
        patient: "Youssef Mansour",
        patientId: "PAT-002",
        doctor: "Dr. Amira Khalfallah",
        time: "10:30",
        reason: "Follow-up examination",
        status: "Pending"
    },
    {
        id: "NC-003",
        patient: "Mariam Gharbi",
        patientId: "PAT-003",
        doctor: "Dr. Ahmed Ben Ali",
        time: "11:15",
        reason: "Headache assessment",
        status: "Completed"
    },
    {
        id: "NC-004",
        patient: "Omar Ben Salem",
        patientId: "PAT-004",
        doctor: "Dr. Amira Khalfallah",
        time: "14:00",
        reason: "Neurological follow-up",
        status: "Confirmed"
    }
];


function Dashboard() {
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

                    <button className="view-all-button" type="button">
                        View all appointments
                    </button>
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
                            {appointments.map((appointment) => (
                                <tr key={appointment.id}>
                                    <td>
                                        <div className="patient-cell">
                                            <strong>{appointment.patient}</strong>
                                            <span>{appointment.patientId}</span>
                                        </div>
                                    </td>

                                    <td>{appointment.doctor}</td>

                                    <td className="appointment-time">
                                        {appointment.time}
                                    </td>

                                    <td>{appointment.reason}</td>

                                    <td>
                                        <span
                                            className={`appointment-status ${appointment.status.toLowerCase()}`}
                                        >
                                            {appointment.status}
                                        </span>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </section>

        </div>
    );
}

export default Dashboard;
