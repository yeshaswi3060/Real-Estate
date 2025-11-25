import React, { useState } from 'react';
import './PropertyDetails.css';

const PropertyDetails = ({ onNext, onBack, currentStep = 1, totalSteps = 5 }) => {
  const [formData, setFormData] = useState({
    clientName: '',
    projectName: '',
    usageType: '',
    sectorLocality: '',
    city: '',
    latitude: '',
    longitude: '',
    fullAddress: '',
    pinCode: '',
    totalBlocks: ''
  });

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    console.log('Property Details:', formData);
    onNext(formData);
  };

  const progressPercentage = (currentStep / totalSteps) * 100;

  return (
    <div className="property-details-container">
      <header className="property-header">
        <div className="header-content">
          <div className="logo">
            <span className="logo-icon">🏠</span>
            <h1>Real Estate Management</h1>
          </div>
          <div className="progress-section">
            <div className="progress-info">
              <span>Step {currentStep} of {totalSteps}</span>
              <span>{Math.round(progressPercentage)}% Complete</span>
            </div>
            <div className="progress-bar">
              <div 
                className="progress-fill" 
                style={{ width: `${progressPercentage}%` }}
              ></div>
            </div>
          </div>
          <button onClick={onBack} className="back-button">
            ← Back to Dashboard
          </button>
        </div>
      </header>

      <main className="property-main">
        <div className="form-container">
          <h2 className="form-title">Property Details</h2>
          
          <form onSubmit={handleSubmit} className="property-form">
            <div className="form-row">
              <div className="form-group full-width">
                <label htmlFor="clientName">
                  Your Name (for report) <span className="required">*</span>
                </label>
                <input
                  type="text"
                  id="clientName"
                  name="clientName"
                  value={formData.clientName}
                  onChange={handleInputChange}
                  required
                />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group full-width">
                <label htmlFor="projectName">
                  Project / Society Name <span className="required">*</span>
                </label>
                <input
                  type="text"
                  id="projectName"
                  name="projectName"
                  value={formData.projectName}
                  onChange={handleInputChange}
                  required
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="usageType">
                  Usage / Type <span className="required">*</span>
                </label>
                <select
                  id="usageType"
                  name="usageType"
                  value={formData.usageType}
                  onChange={handleInputChange}
                  required
                >
                  <option value="">Select</option>
                  <option value="residential">Residential</option>
                  <option value="commercial">Commercial</option>
                  <option value="industrial">Industrial</option>
                  <option value="mixed">Mixed Use</option>
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="city">
                  City <span className="required">*</span>
                </label>
                <input
                  type="text"
                  id="city"
                  name="city"
                  value={formData.city}
                  onChange={handleInputChange}
                  required
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="sectorLocality">
                  Sector / Locality <span className="required">*</span>
                </label>
                <input
                  type="text"
                  id="sectorLocality"
                  name="sectorLocality"
                  value={formData.sectorLocality}
                  onChange={handleInputChange}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="latitude">
                  Latitude <span className="required">*</span>
                </label>
                <input
                  type="number"
                  id="latitude"
                  name="latitude"
                  value={formData.latitude}
                  onChange={handleInputChange}
                  step="any"
                  required
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="longitude">
                  Longitude <span className="required">*</span>
                </label>
                <input
                  type="number"
                  id="longitude"
                  name="longitude"
                  value={formData.longitude}
                  onChange={handleInputChange}
                  step="any"
                  required
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group full-width">
                <label htmlFor="fullAddress">
                  Full Address <span className="required">*</span>
                </label>
                <textarea
                  id="fullAddress"
                  name="fullAddress"
                  value={formData.fullAddress}
                  onChange={handleInputChange}
                  rows="4"
                  required
                ></textarea>
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="pinCode">
                  Pin Code <span className="required">*</span>
                </label>
                <input
                  type="text"
                  id="pinCode"
                  name="pinCode"
                  value={formData.pinCode}
                  onChange={handleInputChange}
                  pattern="[0-9]{6}"
                  maxLength="6"
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="totalBlocks">
                  Total Blocks / Towers <span className="required">*</span>
                </label>
                <input
                  type="number"
                  id="totalBlocks"
                  name="totalBlocks"
                  value={formData.totalBlocks}
                  onChange={handleInputChange}
                  min="1"
                  required
                />
              </div>
            </div>

            <div className="form-actions">
              <button type="submit" className="next-button">
                Next: Flat Details →
              </button>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
};

export default PropertyDetails;
