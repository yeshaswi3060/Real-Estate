import React from 'react';
import './Dashboard.css';

const Dashboard = ({ onLogout, onStartCreating }) => {
  return (
    <div className="dashboard-container">
      <header className="dashboard-header">
        <div className="header-content">
          <div className="logo">
            <span className="logo-icon">🏠</span>
            <h1>Real Estate Dashboard</h1>
          </div>
          <button onClick={onLogout} className="logout-button">
            Logout
          </button>
        </div>
      </header>

      <main className="dashboard-main">
        <div className="welcome-section">
          <h2>Welcome to Real Estate Management</h2>
          <p>Start managing your real estate properties with our comprehensive platform.</p>
          <p>Create detailed property listings, track client information, and manage your real estate portfolio efficiently.</p>
          
          <button onClick={onStartCreating} className="start-button">
            Start Creating Data
          </button>
        </div>
      </main>
    </div>
  );
};

export default Dashboard;
