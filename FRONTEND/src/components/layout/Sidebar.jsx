import { NavLink } from "react-router-dom";
import {
    LayoutDashboard,
    Users,
    UserRound,
    CalendarDays,
    FileText,
    Pill,
    Settings,
    Brain
} from "lucide-react";

const navigationItems = [
    {
        name: "Dashboard",
        path: "/dashboard",
        icon: LayoutDashboard
    },
    {
        name: "Patients",
        path: "/patients",
        icon: Users
    },
    {
        name: "Doctors",
        path: "/doctors",
        icon: UserRound
    },
    {
        name: "Appointments",
        path: "/appointments",
        icon: CalendarDays
    },
    {
        name: "Medical Records",
        path: "/medical-records",
        icon: FileText
    },
    {
        name: "Prescriptions",
        path: "/prescriptions",
        icon: Pill
    }
];

function Sidebar() {
    return (
        <aside className="sidebar">

            <div className="sidebar-brand">
                <Brain size={28} />

                <div>
                    <h2>NeuroClinic</h2>
                    <span>Clinic Management</span>
                </div>
            </div>

            <nav className="sidebar-navigation">
                <p className="sidebar-section-title">
                    MAIN MENU
                </p>

                {navigationItems.map((item) => {
                    const Icon = item.icon;

                    return (
                        <NavLink
                            key={item.path}
                            to={item.path}
                            className={({ isActive }) =>
                                isActive
                                    ? "sidebar-link active"
                                    : "sidebar-link"
                            }
                        >
                            <Icon size={20} />
                            <span>{item.name}</span>
                        </NavLink>
                    );
                })}
            </nav>

            <div className="sidebar-bottom">
                <NavLink to="/settings" className="sidebar-link">
                    <Settings size={20} />
                    <span>Settings</span>
                </NavLink>
            </div>

        </aside>
    );
}

export default Sidebar;
