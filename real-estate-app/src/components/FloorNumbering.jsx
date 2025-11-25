import React, { useState, useEffect } from 'react';
import './FloorNumbering.css';

const FloorNumbering = ({ onNext, onBack, propertyData, currentStep = 5, totalSteps = 8 }) => {
  const [floorNumbering, setFloorNumbering] = useState({});
  const [numberingMethod, setNumberingMethod] = useState('sequential'); // 'sequential', 'custom', 'mixed'
  const [startingNumber, setStartingNumber] = useState(1);
  const [numberingDirection, setNumberingDirection] = useState('ascending'); // 'ascending', 'descending'
  const [customNumbering, setCustomNumbering] = useState({});

  // Extract data from previous steps
  const totalFloors = parseInt(propertyData?.flatDetails?.totalFloors || 0);
  const defaultFlatsPerFloor = parseInt(propertyData?.flatDetails?.defaultFlatsPerFloor || 4);
  const floorSimilarityData = propertyData?.floorSimilarity || {};
  const allFloorsAreSame = floorSimilarityData.allFloorsAreSame !== false;

  useEffect(() => {
    // Initialize floor numbering based on previous configuration
    if (totalFloors > 0) {
      const initialNumbering = {};
      
      for (let floor = 1; floor <= totalFloors; floor++) {
        const floorConfig = floorSimilarityData.floorConfigurations?.[floor];
        const flatsCount = floorConfig?.flatsCount || defaultFlatsPerFloor;
        
        initialNumbering[floor] = {
          floorNumber: floor,
          flatsCount: flatsCount,
          numbering: Array(flatsCount).fill().map((_, index) => ({
            flatIndex: index,
            flatNumber: startingNumber + index,
            isActive: true
          }))
        };
      }
      
      setFloorNumbering(initialNumbering);
    }
  }, [totalFloors, defaultFlatsPerFloor, startingNumber, floorSimilarityData]);

  const updateFloorNumbering = (floorNumber, updates) => {
    setFloorNumbering(prev => ({
      ...prev,
      [floorNumber]: {
        ...prev[floorNumber],
        ...updates
      }
    }));
  };

  const updateFlatNumber = (floorNumber, flatIndex, newNumber) => {
    setFloorNumbering(prev => {
      const floor = prev[floorNumber];
      const newNumbering = [...floor.numbering];
      newNumbering[flatIndex] = { ...newNumbering[flatIndex], flatNumber: newNumber };
      
      return {
        ...prev,
        [floorNumber]: {
          ...floor,
          numbering: newNumbering
        }
      };
    });
  };

  const toggleFlatActive = (floorNumber, flatIndex) => {
    setFloorNumbering(prev => {
      const floor = prev[floorNumber];
      const newNumbering = [...floor.numbering];
      newNumbering[flatIndex] = { ...newNumbering[flatIndex], isActive: !newNumbering[flatIndex].isActive };
      
      return {
        ...prev,
        [floorNumber]: {
          ...floor,
          numbering: newNumbering
        }
      };
    });
  };

  const applySequentialNumbering = () => {
    const newNumbering = {};
    let currentNumber = startingNumber;
    
    for (let floor = 1; floor <= totalFloors; floor++) {
      const floorData = floorNumbering[floor];
      if (floorData) {
        const numbering = floorData.numbering.map((flat, index) => ({
          ...flat,
          flatNumber: numberingDirection === 'ascending' 
            ? currentNumber + index 
            : currentNumber + (floorData.flatsCount - 1 - index)
        }));
        
        newNumbering[floor] = {
          ...floorData,
          numbering: numbering
        };
        
        currentNumber += floorData.flatsCount;
      }
    }
    
    setFloorNumbering(newNumbering);
  };

  const handleMethodChange = (method) => {
    setNumberingMethod(method);
    if (method === 'sequential') {
      applySequentialNumbering();
    }
  };

  const handleSubmit = () => {
    const numberingData = {
      method: numberingMethod,
      startingNumber,
      direction: numberingDirection,
      floorNumbering,
      customNumbering
    };

    const completeData = {
      ...propertyData,
      floorNumbering: numberingData
    };

    console.log('Floor numbering data:', numberingData);
    onNext(completeData);
  };

  const progressPercentage = (currentStep / totalSteps) * 100;

  const renderNumberingMethod = () => (
    <div className="method-selection">
      <h3>Choose Numbering Method</h3>
      <p>Select how you want to number the flats across all floors.</p>
      
      <div className="method-options">
        <label className={`method-option ${numberingMethod === 'sequential' ? 'selected' : ''}`}>
          <input
            type="radio"
            name="numberingMethod"
            value="sequential"
            checked={numberingMethod === 'sequential'}
            onChange={(e) => handleMethodChange(e.target.value)}
          />
          <div className="option-content">
            <span className="option-icon">🔢</span>
            <div className="option-text">
              <strong>Sequential Numbering</strong>
              <p>Number flats sequentially across all floors (1, 2, 3, 4, 5, 6...)</p>
            </div>
          </div>
        </label>

        <label className={`method-option ${numberingMethod === 'custom' ? 'selected' : ''}`}>
          <input
            type="radio"
            name="numberingMethod"
            value="custom"
            checked={numberingMethod === 'custom'}
            onChange={(e) => handleMethodChange(e.target.value)}
          />
          <div className="option-content">
            <span className="option-icon">✏️</span>
            <div className="option-text">
              <strong>Custom Numbering</strong>
              <p>Manually assign numbers to each flat individually</p>
            </div>
          </div>
        </label>

        <label className={`method-option ${numberingMethod === 'mixed' ? 'selected' : ''}`}>
          <input
            type="radio"
            name="numberingMethod"
            value="mixed"
            checked={numberingMethod === 'mixed'}
            onChange={(e) => handleMethodChange(e.target.value)}
          />
          <div className="option-content">
            <span className="option-icon">🔄</span>
            <div className="option-text">
              <strong>Mixed Numbering</strong>
              <p>Use different numbering schemes for different floors</p>
            </div>
          </div>
        </label>
      </div>
    </div>
  );

  const renderSequentialSettings = () => (
    <div className="sequential-settings">
      <h4>Sequential Numbering Settings</h4>
      <div className="settings-grid">
        <div className="setting-field">
          <label htmlFor="startingNumber">Starting Number:</label>
          <input
            type="number"
            id="startingNumber"
            min="1"
            value={startingNumber}
            onChange={(e) => setStartingNumber(parseInt(e.target.value) || 1)}
            className="number-input"
          />
        </div>
        
        <div className="setting-field">
          <label htmlFor="numberingDirection">Numbering Direction:</label>
          <select
            id="numberingDirection"
            value={numberingDirection}
            onChange={(e) => setNumberingDirection(e.target.value)}
            className="direction-select"
          >
            <option value="ascending">Ascending (1, 2, 3...)</option>
            <option value="descending">Descending (3, 2, 1...)</option>
          </select>
        </div>
      </div>
      
      <button 
        type="button" 
        onClick={applySequentialNumbering}
        className="apply-sequential-btn"
      >
        Apply Sequential Numbering
      </button>
    </div>
  );

  const renderFloorNumbering = () => (
    <div className="floor-numbering-section">
      <h3>Floor Numbering Configuration</h3>
      <p>Configure the numbering for each floor and flat.</p>
      
      <div className="floors-numbering-container">
        {Array.from({ length: totalFloors }, (_, i) => i + 1).map(floorNumber => {
          const floorData = floorNumbering[floorNumber];
          if (!floorData) return null;
          
          return (
            <div key={floorNumber} className="floor-numbering-card">
              <div className="floor-header">
                <h4>Floor {floorNumber}</h4>
                <span className="flats-count">{floorData.flatsCount} flats</span>
              </div>
              
              <div className="flats-numbering-grid">
                {floorData.numbering.map((flat, index) => (
                  <div key={index} className={`flat-numbering-item ${!flat.isActive ? 'inactive' : ''}`}>
                    <div className="flat-header">
                      <label className="flat-checkbox">
                        <input
                          type="checkbox"
                          checked={flat.isActive}
                          onChange={() => toggleFlatActive(floorNumber, index)}
                        />
                        <span>Flat {index + 1}</span>
                      </label>
                    </div>
                    
                    {flat.isActive && (
                      <div className="flat-number-input">
                        <label>Flat Number:</label>
                        <input
                          type="number"
                          min="1"
                          value={flat.flatNumber}
                          onChange={(e) => updateFlatNumber(floorNumber, index, parseInt(e.target.value) || 1)}
                          className="flat-number-field"
                        />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );

  const renderSummary = () => {
    const totalActiveFlats = Object.values(floorNumbering).reduce((sum, floor) => {
      return sum + floor.numbering.filter(flat => flat.isActive).length;
    }, 0);
    
    const usedNumbers = new Set();
    const duplicateNumbers = [];
    
    Object.values(floorNumbering).forEach(floor => {
      floor.numbering.forEach(flat => {
        if (flat.isActive) {
          if (usedNumbers.has(flat.flatNumber)) {
            duplicateNumbers.push(flat.flatNumber);
          } else {
            usedNumbers.add(flat.flatNumber);
          }
        }
      });
    });

    return (
      <div className="numbering-summary">
        <h3>Numbering Summary</h3>
        <p>Review your floor numbering configuration before proceeding.</p>
        
        <div className="summary-grid">
          <div className="summary-card">
            <h4>Overview</h4>
            <div className="summary-stats">
              <div className="stat-item">
                <span>Total Floors:</span>
                <span>{totalFloors}</span>
              </div>
              <div className="stat-item">
                <span>Total Active Flats:</span>
                <span>{totalActiveFlats}</span>
              </div>
              <div className="stat-item">
                <span>Numbering Method:</span>
                <span>{numberingMethod.charAt(0).toUpperCase() + numberingMethod.slice(1)}</span>
              </div>
              <div className="stat-item">
                <span>Starting Number:</span>
                <span>{startingNumber}</span>
              </div>
              <div className="stat-item">
                <span>Direction:</span>
                <span>{numberingDirection.charAt(0).toUpperCase() + numberingDirection.slice(1)}</span>
              </div>
              <div className="stat-item">
                <span>Duplicate Numbers:</span>
                <span className={duplicateNumbers.length > 0 ? 'error' : 'success'}>
                  {duplicateNumbers.length > 0 ? `${duplicateNumbers.length} found` : 'None'}
                </span>
              </div>
            </div>
          </div>

          <div className="summary-card">
            <h4>Floor Details</h4>
            <div className="floor-summary-list">
              {Object.entries(floorNumbering).map(([floor, data]) => {
                const activeFlats = data.numbering.filter(flat => flat.isActive);
                const flatNumbers = activeFlats.map(flat => flat.flatNumber).sort((a, b) => a - b);
                
                return (
                  <div key={floor} className="floor-summary-item">
                    <span className="floor-name">Floor {floor}</span>
                    <span className="floor-details">
                      {activeFlats.length} flats: {flatNumbers.join(', ')}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {duplicateNumbers.length > 0 && (
          <div className="duplicate-warning">
            <h4>⚠️ Duplicate Numbers Found</h4>
            <p>The following numbers are used multiple times: {duplicateNumbers.join(', ')}</p>
            <p>Please ensure each flat has a unique number.</p>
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
          
          {renderNumberingMethod()}
          
          {numberingMethod === 'sequential' && renderSequentialSettings()}
          
          {renderFloorNumbering()}
          
          {renderSummary()}

          <div className="form-actions">
            <button 
              type="button" 
              onClick={onBack}
              className="back-btn"
            >
              ← Back to Floor Similarity
            </button>
            
            <button 
              type="button" 
              onClick={handleSubmit}
              className="submit-btn"
            >
              Continue to Tower Configuration →
            </button>
          </div>
        </div>
      </main>
    </div>
  );
};

export default FloorNumbering;