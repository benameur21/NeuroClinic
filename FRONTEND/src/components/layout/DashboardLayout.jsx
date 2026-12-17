import { Outlet } from "react-router-dom";
import Sidebar from "./Sidebar";
import Header from "./Header";

function DashboardLayout() {
    return (
        <div className="dashboard-layout">
            <Sidebar />

            <div className="dashboard-content">
                <Header />

                <main className="dashboard-main">
                    <Outlet />
                </main>
            </div>
        </div>
    );
}

export default DashboardLayout;
