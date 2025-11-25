import React, { useState } from 'react';
import './Uploads.css';

const Uploads = ({ onNext, onBack, propertyData, currentStep = 3, totalSteps = 5 }) => {
  const [uploads, setUploads] = useState({
    flatTemplate: null,
    towerFloorPlan: null,
    particularFlatPlan: null
  });

  const [previews, setPreviews] = useState({
    flatTemplate: null,
    towerFloorPlan: null,
    particularFlatPlan: null
  });

  const handleFileUpload = (uploadType, file) => {
    if (file) {
      setUploads(prev => ({
        ...prev,
        [uploadType]: file
      }));

      // Create preview URL for images
      if (file.type.startsWith('image/')) {
        const previewUrl = URL.createObjectURL(file);
        setPreviews(prev => ({
          ...prev,
          [uploadType]: previewUrl
        }));
      }
    }
  };

  const handleDrop = (e, uploadType) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    handleFileUpload(uploadType, file);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
  };

  const removeFile = (uploadType) => {
    setUploads(prev => ({
      ...prev,
      [uploadType]: null
    }));
    setPreviews(prev => ({
      ...prev,
      [uploadType]: null
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const completeData = {
      ...propertyData,
      uploads: uploads
    };
    console.log('Complete data with uploads:', completeData);
    onNext(completeData);
  };

  const progressPercentage = (currentStep / totalSteps) * 100;

  return (
    <div className="uploads-container">
      <header className="uploads-header">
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

      <main className="uploads-main">
        <div className="form-container">
          <h2 className="form-title">Upload Documents</h2>
          
          <form onSubmit={handleSubmit} className="uploads-form">
            
            {/* Flat Template Upload */}
            <div className="upload-section">
              <h3>1. Whole Flat Template</h3>
              <div 
                className="upload-area"
                onDrop={(e) => handleDrop(e, 'flatTemplate')}
                onDragOver={handleDragOver}
              >
                {uploads.flatTemplate ? (
                  <div className="uploaded-file">
                    <div className="file-info">
                      <span className="file-icon">📄</span>
                      <span className="file-name">{uploads.flatTemplate.name}</span>
                      <button 
                        type="button" 
                        onClick={() => removeFile('flatTemplate')}
                        className="remove-btn"
                      >
                        ✕
                      </button>
                    </div>
                    {previews.flatTemplate && (
                      <div className="preview">
                        <img src={previews.flatTemplate} alt="Flat Template Preview" />
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="upload-placeholder">
                    <span className="upload-icon">📁</span>
                    <p>Drag & drop your flat template here</p>
                    <p>or</p>
                    <input
                      type="file"
                      id="flatTemplate"
                      accept="image/*,.pdf,.dwg"
                      onChange={(e) => handleFileUpload('flatTemplate', e.target.files[0])}
                      className="file-input"
                    />
                    <label htmlFor="flatTemplate" className="upload-btn">
                      Choose File
                    </label>
                  </div>
                )}
              </div>
            </div>

            {/* Tower Floor Plan Upload */}
            <div className="upload-section">
              <h3>2. Tower Floor Plan</h3>
              <div 
                className="upload-area"
                onDrop={(e) => handleDrop(e, 'towerFloorPlan')}
                onDragOver={handleDragOver}
              >
                {uploads.towerFloorPlan ? (
                  <div className="uploaded-file">
                    <div className="file-info">
                      <span className="file-icon">📄</span>
                      <span className="file-name">{uploads.towerFloorPlan.name}</span>
                      <button 
                        type="button" 
                        onClick={() => removeFile('towerFloorPlan')}
                        className="remove-btn"
                      >
                        ✕
                      </button>
                    </div>
                    {previews.towerFloorPlan && (
                      <div className="preview">
                        <img src={previews.towerFloorPlan} alt="Tower Floor Plan Preview" />
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="upload-placeholder">
                    <span className="upload-icon">🏢</span>
                    <p>Drag & drop your tower floor plan here</p>
                    <p>or</p>
                    <input
                      type="file"
                      id="towerFloorPlan"
                      accept="image/*,.pdf,.dwg"
                      onChange={(e) => handleFileUpload('towerFloorPlan', e.target.files[0])}
                      className="file-input"
                    />
                    <label htmlFor="towerFloorPlan" className="upload-btn">
                      Choose File
                    </label>
                  </div>
                )}
              </div>
            </div>

            {/* Particular Flat Floor Plan Upload */}
            <div className="upload-section">
              <h3>3. Particular Flat Floor Plan</h3>
              <div 
                className="upload-area"
                onDrop={(e) => handleDrop(e, 'particularFlatPlan')}
                onDragOver={handleDragOver}
              >
                {uploads.particularFlatPlan ? (
                  <div className="uploaded-file">
                    <div className="file-info">
                      <span className="file-icon">📄</span>
                      <span className="file-name">{uploads.particularFlatPlan.name}</span>
                      <button 
                        type="button" 
                        onClick={() => removeFile('particularFlatPlan')}
                        className="remove-btn"
                      >
                        ✕
                      </button>
                    </div>
                    {previews.particularFlatPlan && (
                      <div className="preview">
                        <img src={previews.particularFlatPlan} alt="Particular Flat Plan Preview" />
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="upload-placeholder">
                    <span className="upload-icon">🏠</span>
                    <p>Drag & drop your particular flat floor plan here</p>
                    <p>or</p>
                    <input
                      type="file"
                      id="particularFlatPlan"
                      accept="image/*,.pdf,.dwg"
                      onChange={(e) => handleFileUpload('particularFlatPlan', e.target.files[0])}
                      className="file-input"
                    />
                    <label htmlFor="particularFlatPlan" className="upload-btn">
                      Choose File
                    </label>
                  </div>
                )}
              </div>
            </div>

            <div className="form-actions">
              <button type="button" onClick={onBack} className="back-btn">
                ← Back
              </button>
              <button type="submit" className="next-btn">
                Next: Floor Similarity →
              </button>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
};

export default Uploads;
