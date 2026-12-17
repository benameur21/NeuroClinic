import { NavLink } from "react-router-dom";
import { useSelector } from "react-redux";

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

// Navigation items available for each role
const navigationByRole = {
    admin: [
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
    ],

    doctor: [
        {
            name: "Dashboard",
            path: "/dashboard",
            icon: LayoutDashboard
        },
        {
            name: "My Patients",
            path: "/patients",
            icon: Users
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
    ],

    receptionist: [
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
        }
    ],

    patient: [
        {
            name: "Dashboard",
            path: "/dashboard",
            icon: LayoutDashboard
        },
        {
            name: "My Appointments",
            path: "/appointments",
            icon: CalendarDays
        }
    ]
};

function Sidebar() {
    // Get the authenticated user's role from Redux
    const user = useSelector((state) => state.auth.user);

    const userRole = user?.role || "patient";

    // Get the navigation items for this role
    const navigationItems = navigationByRole[userRole] || [];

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
                            end={item.path === "/dashboard"}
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
