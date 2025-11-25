import React, { useState, useEffect } from 'react';
import TowerModal from './TowerModal';
import './TowerConfiguration.css';

const TowerConfiguration = ({ propertyData, onNext }) => {
  const [towerConfigurations, setTowerConfigurations] = useState({});
  const [showTowerModal, setShowTowerModal] = useState(false);
  const [editingTower, setEditingTower] = useState(null);

  // Initialize tower configurations from property data
  useEffect(() => {
    if (propertyData?.towerConfiguration) {
      setTowerConfigurations(propertyData.towerConfiguration);
    } else {
      // Create default configuration if none exists
      const defaultConfig = createDefaultConfiguration(propertyData);
      setTowerConfigurations(defaultConfig);
    }
  }, [propertyData]);

  const createDefaultConfiguration = (propertyData) => {
    const totalTowers = parseInt(propertyData?.totalBlocks || propertyData?.flatDetails?.towerNo || 1);
    const totalFloors = parseInt(propertyData?.flatDetails?.totalFloors || 1);
    const defaultFlatsPerFloor = parseInt(propertyData?.flatDetails?.defaultFlatsPerFloor || 4);
    
    const config = {};
    for (let towerNum = 1; towerNum <= totalTowers; towerNum++) {
      config[towerNum] = {
        towerName: `Tower ${towerNum}`,
        floorConfigurations: {}
      };
      
      for (let floorNum = 1; floorNum <= totalFloors; floorNum++) {
        config[towerNum].floorConfigurations[floorNum] = {
          flatsCount: defaultFlatsPerFloor,
          roomNumbers: {}
        };
        
        // Create default room numbers
        for (let flatIndex = 0; flatIndex < defaultFlatsPerFloor; flatIndex++) {
          config[towerNum].floorConfigurations[floorNum].roomNumbers[flatIndex] = `R${flatIndex + 1}`;
        }
      }
    }
    return config;
  };

  const handleTowerEdit = (towerNumber) => {
    setEditingTower(towerNumber);
    setShowTowerModal(true);
  };

  const handleTowerSave = (towerNumber, towerData) => {
    setTowerConfigurations(prev => ({
      ...prev,
      [towerNumber]: towerData
    }));
    setShowTowerModal(false);
    setEditingTower(null);
  };

  const handleTowerCancel = () => {
    setShowTowerModal(false);
    setEditingTower(null);
  };

  const isAllTowersConfigured = () => {
    const towerNumbers = Object.keys(towerConfigurations);
    return towerNumbers.length > 0 && towerNumbers.every(towerNum => {
      const tower = towerConfigurations[towerNum];
      return tower.floorConfigurations && Object.keys(tower.floorConfigurations).length > 0;
    });
  };

  const handleNext = () => {
    if (isAllTowersConfigured()) {
      // Save tower configuration to property data
      const updatedPropertyData = {
        ...propertyData,
        towerConfiguration: towerConfigurations
      };
      onNext(updatedPropertyData);
    }
  };

  const getTotalFlats = () => {
    let total = 0;
    Object.values(towerConfigurations).forEach(tower => {
      if (tower.floorConfigurations) {
        Object.values(tower.floorConfigurations).forEach(floor => {
          total += floor.flatsCount || 0;
        });
      }
    });
    return total;
  };

  // Build a numbering map so flats are numbered sequentially bottom-up (F1 → Fn)
  const buildFloorStartNumbers = (towerConfig) => {
    const floorEntries = Object.entries(towerConfig.floorConfigurations || {})
      .map(([n, cfg]) => [parseInt(n, 10), cfg])
      .sort((a, b) => a[0] - b[0]); // ascending for numbering

    const startMap = {};
    let running = 1;
    for (const [floorNum, floorCfg] of floorEntries) {
      startMap[floorNum] = running;
      running += (floorCfg?.flatsCount || 0);
    }
    return startMap;
  };

  return (
    <div className="tower-configuration">
      <div className="tower-config-header">
        <h1>Tower Configuration</h1>
        <p>Configure the number of towers, floors, and flats for your property</p>
      </div>

      <div className="tower-config-content">
        <div className="tower-grid">
          {Object.entries(towerConfigurations).map(([towerNumber, towerConfig]) => (
            <div key={towerNumber} className="tower-card">
              <div className="tower-header">
                <h3>{towerConfig.towerName || `Tower ${towerNumber}`}</h3>
                <button
                  onClick={() => handleTowerEdit(parseInt(towerNumber))}
                  className="edit-tower-btn"
                >
                  Configure
                </button>
              </div>
              
              <div className="tower-summary">
                <div className="summary-item">
                  <span className="label">Floors:</span>
                  <span className="value">
                    {towerConfig.floorConfigurations ? Object.keys(towerConfig.floorConfigurations).length : 0}
                  </span>
                </div>
                <div className="summary-item">
                  <span className="label">Total Flats:</span>
                  <span className="value">
                    {towerConfig.floorConfigurations ? 
                      Object.values(towerConfig.floorConfigurations).reduce((sum, floor) => sum + (floor.flatsCount || 0), 0) : 0
                    }
                  </span>
                </div>
              </div>

              {towerConfig.floorConfigurations && (
                <div className="tower-skeleton">
                  {(() => {
                    const startMap = buildFloorStartNumbers(towerConfig);
                    // Render top-down (highest floor first) like the screenshot
                    const floorsDesc = Object.keys(towerConfig.floorConfigurations)
                      .map(n => parseInt(n, 10))
                      .sort((a, b) => b - a);
                    return floorsDesc.map((floorNumber) => {
                      const floorCfg = towerConfig.floorConfigurations[floorNumber];
                      const count = floorCfg?.flatsCount || 0;
                      const start = startMap[floorNumber] || 1;
                      return (
                        <div key={floorNumber} className="floor-block">
                          <div className="floor-title">F{floorNumber}</div>
                          <div className="flat-chips">
                            {Array.from({ length: count }, (_, i) => (
                              <div key={i} className="flat-chip">{start + i}</div>
                            ))}
                          </div>
                        </div>
                      );
                    });
                  })()}
                </div>
              )}
            </div>
          ))}
        </div>

        <div className="tower-actions">
          <div className="tower-summary-total">
            <div className="total-item">
              <span className="total-label">Total Towers:</span>
              <span className="total-value">{Object.keys(towerConfigurations).length}</span>
            </div>
            <div className="total-item">
              <span className="total-label">Total Flats:</span>
              <span className="total-value">{getTotalFlats()}</span>
            </div>
          </div>
          
          <div className="tower-actions-right">
            <button
              type="button"
              onClick={handleNext}
              className="next-btn"
              disabled={!isAllTowersConfigured()}
            >
              {isAllTowersConfigured() ? 'Continue to Floor Plan Analysis →' : 'Configure All Towers First'}
            </button>
            
            {isAllTowersConfigured() && (
              <button 
                type="button" 
                onClick={handleNext}
                className="arrow-btn"
                title="Go to Floor Plan Analysis"
              >
                <svg className="arrow-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                </svg>
              </button>
            )}
          </div>
        </div>
      </div>

      {showTowerModal && (
        <TowerModal
          towerNumber={editingTower}
          towerData={towerConfigurations[editingTower]}
          onSave={handleTowerSave}
          onCancel={handleTowerCancel}
        />
      )}
    </div>
  );
};

export default TowerConfiguration;