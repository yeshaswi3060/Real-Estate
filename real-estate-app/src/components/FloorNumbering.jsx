import React, { useState, useEffect } from 'react';
import './FloorNumbering.css';

const FloorNumbering = ({ onNext, onBack, propertyData, currentStep = 5, totalSteps = 6 }) => {
  const [selectedFloor, setSelectedFloor] = useState(1);
  const [floorNumberings, setFloorNumberings] = useState({});
  const [isComplete, setIsComplete] = useState(false);

  // Extract data from previous steps
  const totalFloors = parseInt(propertyData?.flatDetails?.totalFloors || 0);
  const floorSimilarityData = propertyData?.floorSimilarity || {};
  const defaultFlatsPerFloor = floorSimilarityData.defaultFlatsPerFloor || 4;
  const differentFloorConfigs = floorSimilarityData.differentFloorConfigs || {};
  const uploadedFloorPlan = propertyData?.uploads?.towerFloorPlan;

  // Function to get flats count for a specific floor
  const getFlatsCountForFloor = (floorNumber) => {
    if (differentFloorConfigs[floorNumber]) {
      return differentFloorConfigs[floorNumber].flatsCount;
    }
    return defaultFlatsPerFloor;
  };

  // Function to get floor plan for a specific floor
  const getFloorPlanForFloor = (floorNumber) => {
    if (differentFloorConfigs[floorNumber]?.floorPlan) {
      return differentFloorConfigs[floorNumber].floorPlan;
    }
    return uploadedFloorPlan;
  };

  useEffect(() => {
    // Initialize floor numberings for all floors
    if (totalFloors > 0) {
      const initialNumberings = {};
      for (let floor = 1; floor <= totalFloors; floor++) {
        const flatsCount = getFlatsCountForFloor(floor);
        initialNumberings[floor] = Array(flatsCount).fill('');
      }
      setFloorNumberings(initialNumberings);
    }
  }, [totalFloors, defaultFlatsPerFloor, differentFloorConfigs]);

  useEffect(() => {
    // Check if all floors are complete
    const allComplete = Object.keys(floorNumberings).every(floor => 
      floorNumberings[floor].every(flatNumber => flatNumber.trim() !== '')
    );
    setIsComplete(allComplete);
  }, [floorNumberings]);

  const handleFlatNumberChange = (flatIndex, value) => {
    setFloorNumberings(prev => ({
      ...prev,
      [selectedFloor]: prev[selectedFloor].map((flatNum, index) => 
        index === flatIndex ? value : flatNum
      )
    }));
  };

  const handleAutoNumber = () => {
    const currentFloorFlatsCount = getFlatsCountForFloor(selectedFloor);
    let startNumber = 1;
    
    // Calculate start number based on previous floors
    for (let floor = 1; floor < selectedFloor; floor++) {
      startNumber += getFlatsCountForFloor(floor);
    }
    
    const autoNumbers = Array.from({ length: currentFloorFlatsCount }, (_, i) => 
      (startNumber + i).toString()
    );
    
    setFloorNumberings(prev => ({
      ...prev,
      [selectedFloor]: autoNumbers
    }));
  };

  const handleClearFloor = () => {
    const currentFloorFlatsCount = getFlatsCountForFloor(selectedFloor);
    setFloorNumberings(prev => ({
      ...prev,
      [selectedFloor]: Array(currentFloorFlatsCount).fill('')
    }));
  };

  const handleCopyFromFloor = (sourceFloor) => {
    if (floorNumberings[sourceFloor]) {
      setFloorNumberings(prev => ({
        ...prev,
        [selectedFloor]: [...floorNumberings[sourceFloor]]
      }));
    }
  };

  const handleSubmit = () => {
    const numberingData = {
      floorNumberings,
      totalFloors,
      defaultFlatsPerFloor
    };

    const completeData = {
      ...propertyData,
      floorNumbering: numberingData
    };

    console.log('Complete data with floor numbering:', completeData);
    onNext(completeData);
  };

  const progressPercentage = (currentStep / totalSteps) * 100;

  const getFloorCompletionStatus = (floor) => {
    if (!floorNumberings[floor]) return 'empty';
    const filledFlats = floorNumberings[floor].filter(num => num.trim() !== '').length;
    const totalFlatsForFloor = getFlatsCountForFloor(floor);
    if (filledFlats === 0) return 'empty';
    if (filledFlats === totalFlatsForFloor) return 'complete';
    return 'partial';
  };

  const renderFloorPlan = () => {
    const currentFloorFlatsCount = getFlatsCountForFloor(selectedFloor);
    const currentFloorNumbers = floorNumberings[selectedFloor] || Array(currentFloorFlatsCount).fill('');
    const currentFloorPlan = getFloorPlanForFloor(selectedFloor);
    
    return (
      <div className="floor-plan-container">
        <div className="floor-plan-header">
          <h3>Floor {selectedFloor} - Flat Numbering</h3>
          <div className="floor-info">
            <span className="flats-count-badge">{currentFloorFlatsCount} flats</span>
            {differentFloorConfigs[selectedFloor] && (
              <span className="different-floor-badge">Different Layout</span>
            )}
          </div>
          <div className="floor-actions">
            <button 
              type="button" 
              onClick={handleAutoNumber}
              className="auto-number-btn"
            >
              Auto Number
            </button>
            <button 
              type="button" 
              onClick={handleClearFloor}
              className="clear-btn"
            >
              Clear All
            </button>
          </div>
        </div>

        {currentFloorPlan && (
          <div className="reference-plan">
            <h4>Floor Plan Reference:</h4>
            <img src={URL.createObjectURL(currentFloorPlan)} alt="Floor Plan Reference" />
          </div>
        )}

        <div className="floor-layout">
          <div className="floor-grid">
            {currentFloorNumbers.map((flatNumber, index) => (
              <div key={index} className="flat-position">
                <label className="flat-label">Flat {index + 1}</label>
                <input
                  type="text"
                  value={flatNumber}
                  onChange={(e) => handleFlatNumberChange(index, e.target.value)}
                  placeholder={`${(() => {
                    let startNum = 1;
                    for (let f = 1; f < selectedFloor; f++) {
                      startNum += getFlatsCountForFloor(f);
                    }
                    return startNum + index;
                  })()}`}
                  className="flat-number-input"
                />
                <div className="flat-visual">
                  <div className="flat-box">
                    <span className="flat-number-display">
                      {flatNumber || `${(() => {
                        let startNum = 1;
                        for (let f = 1; f < selectedFloor; f++) {
                          startNum += getFlatsCountForFloor(f);
                        }
                        return startNum + index;
                      })()}`}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {selectedFloor > 1 && (
          <div className="copy-options">
            <label>Copy numbering from another floor:</label>
            <div className="copy-buttons">
              {Array.from({ length: totalFloors }, (_, i) => i + 1)
                .filter(floor => floor !== selectedFloor)
                .map(floor => (
                  <button
                    key={floor}
                    type="button"
                    onClick={() => handleCopyFromFloor(floor)}
                    className="copy-btn"
                    disabled={getFloorCompletionStatus(floor) === 'empty'}
                  >
                    Copy from Floor {floor}
                  </button>
                ))}
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="floor-numbering-container">
      <header className="numbering-header">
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

      <main className="numbering-main">
        <div className="form-container">
          <h2 className="form-title">Floor Numbering Configuration</h2>
          
          <div className="floor-selector-section">
            <div className="floor-selector">
              <label htmlFor="floorSelect">Select Floor to Configure:</label>
              <select
                id="floorSelect"
                value={selectedFloor}
                onChange={(e) => setSelectedFloor(parseInt(e.target.value))}
                className="floor-dropdown"
              >
                {Array.from({ length: totalFloors }, (_, i) => i + 1).map(floor => (
                  <option key={floor} value={floor}>
                    Floor {floor}
                  </option>
                ))}
              </select>
            </div>

            <div className="floor-status-overview">
              <h4>Configuration Status:</h4>
              <div className="floor-status-grid">
                {Array.from({ length: totalFloors }, (_, i) => i + 1).map(floor => (
                  <div 
                    key={floor} 
                    className={`floor-status-item ${getFloorCompletionStatus(floor)} ${floor === selectedFloor ? 'selected' : ''}`}
                    onClick={() => setSelectedFloor(floor)}
                  >
                    <span className="floor-number">Floor {floor}</span>
                    <div className="status-indicator">
                      {getFloorCompletionStatus(floor) === 'complete' && '✓'}
                      {getFloorCompletionStatus(floor) === 'partial' && '◐'}
                      {getFloorCompletionStatus(floor) === 'empty' && '○'}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {renderFloorPlan()}

          <div className="completion-summary">
            <div className="summary-stats">
              <div className="stat-item">
                <span className="stat-label">Total Floors:</span>
                <span className="stat-value">{totalFloors}</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">Avg Flats per Floor:</span>
                <span className="stat-value">
                  {Math.round(Array.from({ length: totalFloors }, (_, i) => getFlatsCountForFloor(i + 1))
                    .reduce((sum, count) => sum + count, 0) / totalFloors)}
                </span>
              </div>
              <div className="stat-item">
                <span className="stat-label">Total Flats:</span>
                <span className="stat-value">
                  {Array.from({ length: totalFloors }, (_, i) => getFlatsCountForFloor(i + 1))
                    .reduce((sum, count) => sum + count, 0)}
                </span>
              </div>
              <div className="stat-item">
                <span className="stat-label">Configured:</span>
                <span className="stat-value">
                  {Object.values(floorNumberings).reduce((total, floor) => 
                    total + floor.filter(num => num.trim() !== '').length, 0
                  )} / {Array.from({ length: totalFloors }, (_, i) => getFlatsCountForFloor(i + 1))
                    .reduce((sum, count) => sum + count, 0)}
                </span>
              </div>
            </div>
          </div>

          <div className="form-actions">
            <button type="button" onClick={onBack} className="back-btn">
              ← Back to Floor Similarity
            </button>
            
            <button 
              type="button" 
              onClick={handleSubmit}
              className="submit-btn"
              disabled={!isComplete}
            >
              {isComplete ? 'Export to Google Sheets →' : `Configure Remaining Floors (${Object.keys(floorNumberings).filter(floor => getFloorCompletionStatus(floor) !== 'complete').length} left)`}
            </button>
          </div>
        </div>
      </main>
    </div>
  );
};

export default FloorNumbering;
