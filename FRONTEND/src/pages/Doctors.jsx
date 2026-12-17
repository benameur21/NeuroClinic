import { useEffect, useState } from "react";
import { Search, Stethoscope, Users } from "lucide-react";

import { getUsers } from "../services/dashboardService";

function Doctors() {
    const [doctors, setDoctors] = useState([]);
    const [searchTerm, setSearchTerm] = useState("");
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        const fetchDoctors = async () => {
            try {
                const data = await getUsers();

                const doctorUsers = (data.users || []).filter(
                    (user) => user.role === "doctor"
                );

                setDoctors(doctorUsers);
            } catch (error) {
                setError(
                    error.response?.data?.message ||
                    "Unable to load doctors."
                );
            } finally {
                setIsLoading(false);
            }
        };

        fetchDoctors();
    }, []);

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
            </div>

            {isLoading && (
                <p className="doctors-message" role="status">
                    Loading doctors...
                </p>
            )}

            {error && (
                <p className="doctors-error" role="alert">
                    {error}
                </p>
            )}

            {!isLoading && !error && (
                <div className="doctors-list">
                    {filteredDoctors.length > 0 ? (
                        filteredDoctors.map((doctor) => (
                            <div className="doctor-card" key={doctor._id}>
                                <div className="doctor-avatar">
                                    <Stethoscope size={22} />
                                </div>

                                <div className="doctor-info">
                                    <h3>
                                        Dr. {doctor.firstName} {doctor.lastName}
                                    </h3>

                                    <span>
                                        {doctor.specialty || "Specialty not specified"}
                                    </span>

                                    <p>
                                        {doctor.email || "No email available"}
                                    </p>

                                    <p>
                                        {doctor.phone || "No phone available"}
                                    </p>
                                </div>
                            </div>
                        ))
                    ) : (
                        <p className="doctors-message">
                            No doctors found.
                        </p>
                    )}
                </div>
            )}
        </div>
    );
}

export default Doctors;
