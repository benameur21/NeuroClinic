import { Search, Bell, UserRound } from "lucide-react";

function Header() {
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
                        <strong>Admin User</strong>
                        <span>Administrator</span>
                    </div>
                </div>
            </div>
        </header>
    );
}

export default Header;
