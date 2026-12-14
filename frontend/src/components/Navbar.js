import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
    Keyboard,
    LayoutDashboard,
    PlusCircle,
    Trophy,
    BarChart3,
    LogOut,
    User,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const Navbar = () => {
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    if (!user) return null;

    return (
        <header className="navbar">
            <div className="navbar-inner">
                <NavLink to="/dashboard" className="brand-logo">
                    <Keyboard size={22} />
                    <span>WBPSC Clerkship Typing</span>
                </NavLink>

                <nav className="nav-links">
                    <NavLink to="/dashboard" className="nav-link">
                        <LayoutDashboard size={17} />
                        <span>Dashboard</span>
                    </NavLink>

                    <NavLink to="/create-test" className="nav-link">
                        <PlusCircle size={17} />
                        <span>New Practice</span>
                    </NavLink>

                    <NavLink to="/live-contest" className="nav-link live-link">
                        <Trophy size={17} />
                        <span>7 PM Live Mock</span>
                    </NavLink>

                    <NavLink to="/progress" className="nav-link">
                        <BarChart3 size={17} />
                        <span>Analytics</span>
                    </NavLink>
                </nav>

                <div className="nav-user">
                    <span className="user-badge">
                        <User size={15} />
                        {user.name}
                    </span>
                    <button onClick={handleLogout} className="btn btn-outline btn-sm">
                        <LogOut size={15} />
                        <span>Logout</span>
                    </button>
                </div>
            </div>
        </header>
    );
};

export default Navbar;