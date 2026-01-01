import React from 'react';
import { useAuth } from '../context/AuthContext';

const Navbar = () => {
  const { agent, logout } = useAuth();

  return (
    <nav className="navbar">
      <div className="navbar-content">
        <div className="navbar-brand">
          Fleet Management
        </div>
        <div className="navbar-nav">
          <span className="navbar-link">
            {agent?.name}
          </span>
          <span className="badge badge-success">
            {agent?.status}
          </span>
          <button onClick={logout} className="btn btn-secondary btn-sm">
            Logout
          </button>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
