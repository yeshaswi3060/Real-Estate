import React, { useState } from 'react';
import './FlatDetails.css';

const FlatDetails = ({ onNext, onBack, propertyData, currentStep = 2, totalSteps = 5 }) => {
  const [formData, setFormData] = useState({
    towerNo: '',
    unitNo: '',
    propertyType: '',
    area: '',
    totalFloors: '',
    defaultFlatsPerFloor: 4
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
    console.log('Flat Details:', formData);
    onNext({ ...propertyData, flatDetails: formData });
  };

  const progressPercentage = (currentStep / totalSteps) * 100;

  return (
    <div className="flat-details-container">
      <header className="flat-header">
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
        </div>
      </header>

      <main className="flat-main">
        <div className="form-container">
          <h2 className="form-title">Flat Details</h2>
          
          <form onSubmit={handleSubmit} className="flat-form">
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="towerNo">Tower No.</label>
                <input
                  type="text"
                  id="towerNo"
                  name="towerNo"
                  value={formData.towerNo}
                  onChange={handleInputChange}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="unitNo">Unit No.</label>
                <input
                  type="text"
                  id="unitNo"
                  name="unitNo"
                  value={formData.unitNo}
                  onChange={handleInputChange}
                  required
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="propertyType">
                  Property Type <span className="required">*</span>
                </label>
                <select
                  id="propertyType"
                  name="propertyType"
                  value={formData.propertyType}
                  onChange={handleInputChange}
                  required
                >
                  <option value="">Select</option>
                  <option value="1bhk">1 BHK</option>
                  <option value="2bhk">2 BHK</option>
                  <option value="3bhk">3 BHK</option>
                  <option value="4bhk">4 BHK</option>
                  <option value="studio">Studio</option>
                  <option value="penthouse">Penthouse</option>
                  <option value="duplex">Duplex</option>
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="area">Area (Sq. Feet)</label>
                <input
                  type="number"
                  id="area"
                  name="area"
                  value={formData.area}
                  onChange={handleInputChange}
                  min="1"
                  step="0.01"
                  required
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="totalFloors">Total Floors</label>
                <input
                  type="number"
                  id="totalFloors"
                  name="totalFloors"
                  value={formData.totalFloors}
                  onChange={handleInputChange}
                  min="1"
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="defaultFlatsPerFloor">Default Flats per Floor</label>
                <input
                  type="number"
                  id="defaultFlatsPerFloor"
                  name="defaultFlatsPerFloor"
                  value={formData.defaultFlatsPerFloor}
                  onChange={handleInputChange}
                  min="1"
                  max="20"
                  required
                />
                <small className="input-help">This will be used as the default count for all floors</small>
              </div>
            </div>

            <div className="form-actions">
              <button type="button" onClick={onBack} className="back-btn">
                ← Back
              </button>
              <button type="submit" className="next-btn">
                Next: Directions →
              </button>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
};

export default FlatDetails;
