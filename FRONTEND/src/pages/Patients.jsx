import { useEffect, useState } from "react";
import { Search, UserRound, Users } from "lucide-react";

import { getPatients } from "../services/dashboardService";

function Patients() {
    const [patients, setPatients] = useState([]);
    const [searchTerm, setSearchTerm] = useState("");
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        const fetchPatients = async () => {
            try {
                const data = await getPatients();

                setPatients(data.patients || []);
            } catch (error) {
                setError(
                    error.response?.data?.message ||
                    "Unable to load patients."
                );
            } finally {
                setIsLoading(false);
            }
        };

        fetchPatients();
    }, []);

    const filteredPatients = patients.filter((patient) => {
        const fullName = `${patient.firstName} ${patient.lastName}`;

        return fullName
            .toLowerCase()
            .includes(searchTerm.toLowerCase());
    });

    return (
        <div className="patients-page">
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

            <div className="patients-toolbar">
                <div className="patients-search">
                    <Search size={18} />

                    <input
                        type="text"
                        placeholder="Search patients by name..."
                        value={searchTerm}
                        onChange={(event) =>
                            setSearchTerm(event.target.value)
                        }
                    />
                </div>
            </div>

            {isLoading && (
                <p className="patients-message" role="status">
                    Loading patients...
                </p>
            )}

            {error && (
                <p className="patients-error" role="alert">
                    {error}
                </p>
            )}

            {!isLoading && !error && (
                <div className="patients-list">
                    {filteredPatients.length > 0 ? (
                        filteredPatients.map((patient) => (
                            <div
                                className="patient-card"
                                key={patient._id}
                            >
                                <div className="patient-avatar">
                                    <UserRound size={22} />
                                </div>

                                <div className="patient-info">
                                    <h3>
                                        {patient.firstName} {patient.lastName}
                                    </h3>

                                    <p>{patient.email || "No email available"}</p>
                                    <span>
                                        {patient.phone || "No phone available"}
                                    </span>
                                </div>
                            </div>
                        ))
                    ) : (
                        <p className="patients-message">
                            No patients found.
                        </p>
                    )}
                </div>
            )}
        </div>
    );
}

export default Patients;
