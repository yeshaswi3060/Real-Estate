import React, { useState, useEffect } from 'react';
import './TowerConfiguration.css';

const TowerModal = ({ towerNumber, towerData, onSave, onCancel }) => {
  const [towerName, setTowerName] = useState('');
  const [floorConfigurations, setFloorConfigurations] = useState({});

  useEffect(() => {
    if (towerData) {
      setTowerName(towerData.towerName || `Tower ${towerNumber}`);
      setFloorConfigurations(towerData.floorConfigurations || {});
    } else {
      // Create default configuration
      setTowerName(`Tower ${towerNumber}`);
      setFloorConfigurations({});
    }
  }, [towerData, towerNumber]);

  const handleFloorCountChange = (floorNumber, count) => {
    const newCount = Math.max(1, Math.min(10, parseInt(count) || 1));
    setFloorConfigurations(prev => ({
      ...prev,
      [floorNumber]: {
        ...prev[floorNumber],
        flatsCount: newCount,
        roomNumbers: prev[floorNumber]?.roomNumbers || {}
      }
    }));
  };

  const handleRoomNumberChange = (floorNumber, flatIndex, roomNumber) => {
    setFloorConfigurations(prev => ({
      ...prev,
      [floorNumber]: {
        ...prev[floorNumber],
        roomNumbers: {
          ...prev[floorNumber]?.roomNumbers,
          [flatIndex]: roomNumber
        }
      }
    }));
  };

  const addFloor = () => {
    const floorNumbers = Object.keys(floorConfigurations).map(Number);
    const nextFloorNumber = floorNumbers.length > 0 ? Math.max(...floorNumbers) + 1 : 1;
    
    setFloorConfigurations(prev => ({
      ...prev,
      [nextFloorNumber]: {
        flatsCount: 4,
        roomNumbers: {
          0: 'R1',
          1: 'R2',
          2: 'R3',
          3: 'R4'
        }
      }
    }));
  };

  const removeFloor = (floorNumber) => {
    setFloorConfigurations(prev => {
      const newConfig = { ...prev };
      delete newConfig[floorNumber];
      return newConfig;
    });
  };

  const handleSave = () => {
    const towerData = {
      towerName,
      floorConfigurations
    };
    onSave(towerNumber, towerData);
  };

  const getTotalFlats = () => {
    return Object.values(floorConfigurations).reduce((sum, floor) => sum + (floor.flatsCount || 0), 0);
  };

  return (
    <div className="tower-modal-overlay">
      <div className="tower-modal">
        <div className="tower-modal-header">
          <h2>Configure {towerName}</h2>
          <button onClick={onCancel} className="close-btn">×</button>
        </div>

        <div className="tower-modal-content">
          <div className="tower-name-section">
            <label htmlFor="towerName">Tower Name:</label>
            <input
              id="towerName"
              type="text"
              value={towerName}
              onChange={(e) => setTowerName(e.target.value)}
              className="tower-name-input"
            />
          </div>

          <div className="floors-section">
            <div className="floors-header">
              <h3>Floor Configurations</h3>
              <button onClick={addFloor} className="add-floor-btn">
                + Add Floor
              </button>
            </div>

            <div className="floors-list">
              {Object.entries(floorConfigurations)
                .sort(([a], [b]) => parseInt(a) - parseInt(b))
                .map(([floorNumber, floorConfig]) => (
                <div key={floorNumber} className="floor-config">
                  <div className="floor-header">
                    <h4>Floor {floorNumber}</h4>
                    <button 
                      onClick={() => removeFloor(floorNumber)}
                      className="remove-floor-btn"
                    >
                      Remove
                    </button>
                  </div>
                  
                  <div className="floor-settings">
                    <div className="flats-count-setting">
                      <label>Number of Flats:</label>
                      <input
                        type="number"
                        min="1"
                        max="10"
                        value={floorConfig.flatsCount || 4}
                        onChange={(e) => handleFloorCountChange(floorNumber, e.target.value)}
                        className="flats-count-input"
                      />
                    </div>
                  </div>

                  <div className="room-numbers-section">
                    <label>Room Numbers:</label>
                    <div className="room-numbers-grid">
                      {Array.from({ length: floorConfig.flatsCount || 4 }, (_, flatIndex) => (
                        <div key={flatIndex} className="room-number-item">
                          <label>Flat {flatIndex + 1}:</label>
                          <input
                            type="text"
                            value={floorConfig.roomNumbers?.[flatIndex] || `R${flatIndex + 1}`}
                            onChange={(e) => handleRoomNumberChange(floorNumber, flatIndex, e.target.value)}
                            className="room-number-input"
                            placeholder={`R${flatIndex + 1}`}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="tower-modal-footer">
          <div className="tower-summary">
            <span>Total Flats: {getTotalFlats()}</span>
          </div>
          <div className="tower-modal-actions">
            <button onClick={onCancel} className="cancel-btn">
              Cancel
            </button>
            <button onClick={handleSave} className="save-btn">
              Save Configuration
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TowerModal;
