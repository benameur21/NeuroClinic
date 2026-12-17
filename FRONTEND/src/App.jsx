import { BrowserRouter, Routes, Route } from "react-router-dom";
import { useSelector } from "react-redux";


import DashboardLayout from "./components/layout/DashboardLayout";
import Dashboard from "./pages/Dashboard";
import Login from "./pages/Login";
import Patients from "./pages/Patients";
import Doctors from "./pages/Doctors";
import Appointments from "./pages/Appointments";
import MedicalRecords from "./pages/MedicalRecords";
import Prescriptions from "./pages/Prescriptions"; 

import ProtectedRoute from "./routes/ProtectedRoute";



function App() {
    const isInitializing = useSelector(
        (state) => state.auth.isInitializing
    );

    return (
        <BrowserRouter>
            {isInitializing ? (
                <div className="app-loading" role="status">
                    <p>Restoring your session...</p>
                </div>
            ) : (
                <Routes>
                    <Route path="/" element={<Login />} />

                    <Route
                        element={
                            <ProtectedRoute>
                                <DashboardLayout />
                            </ProtectedRoute>
                        }
                    >
                        <Route
                            path="/dashboard"
                            element={<Dashboard />}
                        />
                        <Route
                            path="/patients"
                            element={<Patients />}
                        />
                        <Route
                            path="/doctors"
                            element={<Doctors />}
                        />
                        <Route
                            path="/appointments"
                            element={<Appointments />}
                        />
                        <Route
                            path="/medical-records"
                            element={<MedicalRecords />}
                        />
                        <Route
                            path="/prescriptions"
                            element={<Prescriptions />}
                        />
                    </Route>
                </Routes>
            )}
        </BrowserRouter>
    );
}

export default App;
