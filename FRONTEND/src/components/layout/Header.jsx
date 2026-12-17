
import { Search, Bell, UserRound, LogOut } from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";

import { logout } from "../../features/auth/authSlice";

function Header() {
    const dispatch = useDispatch();
    const navigate = useNavigate();

    const user = useSelector((state) => state.auth.user);

    const handleLogout = () => {
        dispatch(logout());
        navigate("/");
    };

    const fullName = user
        ? `${user.firstName} ${user.lastName}`
        : "User";

    const role = user?.role
        ? user.role.charAt(0).toUpperCase() + user.role.slice(1)
        : "User";

    return (
        <header className="dashboard-header">
            <div className="header-title">
                <h1>NeuroClinic</h1>
                <p>Welcome back! Here's what's happening today.</p>
            </div>

            <div className="header-actions">
                <div className="header-search">
                    <Search size={18} />
                    <input
                        type="text"
                        placeholder="Search..."
                        aria-label="Search"
                    />
                </div>

                <button
                    className="notification-button"
                    type="button"
                    aria-label="Notifications"
                >
                    <Bell size={20} />
                </button>

                <div className="header-profile">
                    <div className="profile-avatar">
                        <UserRound size={20} />
                    </div>

                    <div className="profile-info">
                        <strong>{fullName}</strong>
                        <span>{role}</span>
                    </div>
                </div>

                <button
                    className="logout-button"
                    type="button"
                    onClick={handleLogout}
                    aria-label="Log out"
                    title="Log out"
                >
                    <LogOut size={19} />
                </button>
            </div>
        </header>
    );
}

export default Header;
