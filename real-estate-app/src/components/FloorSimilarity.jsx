import React, { useState, useEffect } from 'react';
import './FloorSimilarity.css';

const FloorSimilarity = ({ onNext, onBack, propertyData, currentStep = 4, totalSteps = 6 }) => {
  const [currentStage, setCurrentStage] = useState(1); // 1: Floor Config, 2: Similarity Check, 3: Different Floors Config, 4: Summary
  const [floorConfigurations, setFloorConfigurations] = useState({});
  const [allFloorsAreSame, setAllFloorsAreSame] = useState(true);
  const [defaultFlatsPerFloor, setDefaultFlatsPerFloor] = useState(4);
  const [differentFloors, setDifferentFloors] = useState([]);
  const [differentFloorConfigs, setDifferentFloorConfigs] = useState({});
  const [flatGroups, setFlatGroups] = useState({});

  // Extract data from previous steps
  const totalFloors = parseInt(propertyData?.flatDetails?.totalFloors || 0);
  const uploadedFloorPlan = propertyData?.uploads?.towerFloorPlan;
  const defaultFlatsFromUpload = parseInt(propertyData?.flatDetails?.defaultFlatsPerFloor || 4);

  useEffect(() => {
    // Initialize floor configurations
    if (totalFloors > 0) {
      const initialConfigs = {};
      const initialFlatGroups = {};
      const actualFlatsPerFloor = defaultFlatsFromUpload || defaultFlatsPerFloor;
      
      for (let floor = 1; floor <= totalFloors; floor++) {
        initialConfigs[floor] = {
          isActive: true,
          flatsCount: actualFlatsPerFloor,
          rotation: 0,
          isMirrored: false,
          flatConfigurations: Array(actualFlatsPerFloor).fill().map((_, index) => ({
            flatNumber: index + 1,
            isActive: true,
            rotation: 0,
            isMirrored: false,
            groupId: null
          }))
        };
        
        initialFlatGroups[floor] = [];
      }
      
      setFloorConfigurations(initialConfigs);
      setFlatGroups(initialFlatGroups);
      setDefaultFlatsPerFloor(actualFlatsPerFloor);
    }
  }, [totalFloors, defaultFlatsFromUpload]);

  const updateFloorConfig = (floorNumber, updates) => {
    setFloorConfigurations(prev => ({
      ...prev,
      [floorNumber]: {
        ...prev[floorNumber],
        ...updates
      }
    }));
  };

  const updateFlatConfig = (floorNumber, flatIndex, updates) => {
    setFloorConfigurations(prev => {
      const floor = prev[floorNumber];
      const newFlatConfigs = [...floor.flatConfigurations];
      newFlatConfigs[flatIndex] = { ...newFlatConfigs[flatIndex], ...updates };
      
      return {
        ...prev,
        [floorNumber]: {
          ...floor,
          flatConfigurations: newFlatConfigs
        }
      };
    });
  };

  const createFlatGroup = (floorNumber, groupName = '') => {
    // Ensure the floor exists in flatGroups
    const currentGroups = flatGroups[floorNumber] || [];
    
    const newGroup = {
      id: Date.now(),
      name: groupName || `Group ${currentGroups.length + 1}`,
      color: `hsl(${Math.random() * 360}, 70%, 50%)`,
      flats: [],
      rotation: 0,
      isMirrored: false,
      uploadedImage: null,
      imagePreview: null
    };
    
    setFlatGroups(prev => ({
      ...prev,
      [floorNumber]: [...currentGroups, newGroup]
    }));
    
    return newGroup.id;
  };

  const updateFlatGroup = (floorNumber, groupId, updates) => {
    setFlatGroups(prev => ({
      ...prev,
      [floorNumber]: prev[floorNumber].map(group => 
        group.id === groupId ? { ...group, ...updates } : group
      )
    }));
  };

  const addFlatToGroup = (floorNumber, flatIndex, groupId) => {
    // Ensure the floor exists in flatGroups
    const currentGroups = flatGroups[floorNumber] || [];
    
    // Remove flat from any existing group
    setFlatGroups(prev => ({
      ...prev,
      [floorNumber]: currentGroups.map(group => ({
        ...group,
        flats: group.flats.filter(f => f !== flatIndex)
      }))
    }));

    // Add flat to new group
    if (groupId) {
      const numericGroupId = parseInt(groupId);
      setFlatGroups(prev => ({
        ...prev,
        [floorNumber]: (prev[floorNumber] || []).map(group => 
          group.id === numericGroupId 
            ? { ...group, flats: [...group.flats, flatIndex].sort((a, b) => a - b) }
            : group
        )
      }));
      updateFlatConfig(floorNumber, flatIndex, { groupId: numericGroupId });
    } else {
      updateFlatConfig(floorNumber, flatIndex, { groupId: null });
    }
  };

  const applyGroupToFlats = (floorNumber, groupId) => {
    const group = flatGroups[floorNumber].find(g => g.id === groupId);
    if (group) {
      group.flats.forEach(flatIndex => {
        updateFlatConfig(floorNumber, flatIndex, {
          rotation: group.rotation,
          isMirrored: group.isMirrored
        });
      });
    }
  };

  const handleFlatsCountChange = (floorNumber, newCount) => {
    const currentConfig = floorConfigurations[floorNumber];
    const newFlatConfigs = Array(newCount).fill().map((_, index) => {
      if (index < currentConfig.flatConfigurations.length) {
        return currentConfig.flatConfigurations[index];
      }
      return {
        flatNumber: index + 1,
        isActive: true,
        rotation: 0,
        isMirrored: false,
        groupId: null
      };
    });

    updateFloorConfig(floorNumber, {
      flatsCount: newCount,
      flatConfigurations: newFlatConfigs
    });
  };

  const handleDifferentFloorToggle = (floorNumber) => {
    const floor = floorNumber.toString();
    const updatedFloors = differentFloors.includes(floor)
      ? differentFloors.filter(f => f !== floor)
      : [...differentFloors, floor].sort((a, b) => parseInt(a) - parseInt(b));
    
    setDifferentFloors(updatedFloors);
    
    // Remove config if floor is unchecked
    if (!updatedFloors.includes(floor)) {
      const newConfigs = { ...differentFloorConfigs };
      delete newConfigs[floor];
      setDifferentFloorConfigs(newConfigs);
    }
  };

  const handleDifferentFloorConfigChange = (floorNumber, field, value) => {
    const floor = floorNumber.toString();
    setDifferentFloorConfigs(prev => ({
      ...prev,
      [floor]: {
        ...prev[floor],
        [field]: value
      }
    }));
  };

  const handleFloorPlanUpload = (floorNumber, file) => {
    handleDifferentFloorConfigChange(floorNumber, 'floorPlan', file);
  };

  const handleGroupImageUpload = (floorNumber, groupId, file) => {
    if (file && file.type.startsWith('image/')) {
      const previewUrl = URL.createObjectURL(file);
      updateFlatGroup(floorNumber, groupId, {
        uploadedImage: file,
        imagePreview: previewUrl
      });
    }
  };

  const removeGroupImage = (floorNumber, groupId) => {
    const group = flatGroups[floorNumber]?.find(g => g.id === groupId);
    if (group?.imagePreview) {
      URL.revokeObjectURL(group.imagePreview);
    }
    updateFlatGroup(floorNumber, groupId, {
      uploadedImage: null,
      imagePreview: null
    });
  };

  const handleSubmit = () => {
    const similarityData = {
      allFloorsAreSame,
      defaultFlatsPerFloor,
      differentFloors: allFloorsAreSame ? [] : differentFloors,
      differentFloorConfigs: allFloorsAreSame ? {} : differentFloorConfigs,
      floorConfigurations,
      flatGroups
    };

    const completeData = {
      ...propertyData,
      floorSimilarity: similarityData
    };

    console.log('Floor similarity data:', similarityData);
    onNext(completeData);
  };

  const progressPercentage = (currentStep / totalSteps) * 100;

  const renderFloorConfiguration = () => (
    <div className="stage-content">
      <h3>Configure Each Floor</h3>
      <p>Set up individual floor configurations and group similar flats together.</p>
      
      <div className="floors-container">
        {Array.from({ length: totalFloors }, (_, i) => i + 1).map(floorNumber => {
          const config = floorConfigurations[floorNumber] || {};
          const groups = flatGroups[floorNumber] || [];
          
          return (
            <div key={floorNumber} className="floor-config">
              <div className="floor-header">
                <div className="floor-title">
                  <label className="floor-checkbox">
                    <input
                      type="checkbox"
                      checked={config.isActive || false}
                      onChange={(e) => updateFloorConfig(floorNumber, { isActive: e.target.checked })}
                    />
                    <span className="floor-name">Floor {floorNumber}</span>
                  </label>
                </div>
              </div>

              {config.isActive && (
                <div className="floor-details">
                  <div className="floor-basic-config">
                    <div className="config-row">
                      <div className="config-field">
                        <label>Flats Count:</label>
                        <input
                          type="number"
                          min="1"
                          max="20"
                          value={config.flatsCount || defaultFlatsPerFloor}
                          onChange={(e) => handleFlatsCountChange(floorNumber, parseInt(e.target.value) || 1)}
                          className="flats-count-input"
                        />
                      </div>
                      
                      <div className="config-field">
                        <label>Floor Rotation:</label>
                        <select
                          value={config.rotation || 0}
                          onChange={(e) => updateFloorConfig(floorNumber, { rotation: parseInt(e.target.value) })}
                          className="rotation-select"
                        >
                          <option value={0}>0° (Normal)</option>
                          <option value={90}>90° (Clockwise)</option>
                          <option value={180}>180° (Upside Down)</option>
                          <option value={270}>270° (Counter-clockwise)</option>
                        </select>
                      </div>
                      
                      <div className="config-field">
                        <label className="mirror-checkbox">
                          <input
                            type="checkbox"
                            checked={config.isMirrored || false}
                            onChange={(e) => updateFloorConfig(floorNumber, { isMirrored: e.target.checked })}
                          />
                          <span>Mirrored</span>
                        </label>
                      </div>
                    </div>
                  </div>

                  {/* Flat Grouping System */}
                  <div className="flat-grouping-section">
                    <div className="grouping-header">
                      <h5>Flat Grouping & Configuration</h5>
                      <button 
                        type="button"
                        onClick={() => createFlatGroup(floorNumber)}
                        className="add-group-btn"
                      >
                        + Add Group
                      </button>
                    </div>

                    {groups.length > 0 && (
                      <div className="groups-list">
                        {groups.map(group => (
                          <div key={group.id} className="flat-group" style={{ borderColor: group.color }}>
                            <div className="group-header">
                              <input
                                type="text"
                                value={group.name}
                                onChange={(e) => updateFlatGroup(floorNumber, group.id, { name: e.target.value })}
                                className="group-name-input"
                                style={{ borderColor: group.color }}
                              />
                              <div className="group-controls">
                                <select
                                  value={group.rotation}
                                  onChange={(e) => {
                                    const rotation = parseInt(e.target.value);
                                    updateFlatGroup(floorNumber, group.id, { rotation });
                                    applyGroupToFlats(floorNumber, group.id);
                                  }}
                                  className="group-rotation-select"
                                >
                                  <option value={0}>0°</option>
                                  <option value={90}>90°</option>
                                  <option value={180}>180°</option>
                                  <option value={270}>270°</option>
                                </select>
                                <label className="group-mirror-checkbox">
                                  <input
                                    type="checkbox"
                                    checked={group.isMirrored}
                                    onChange={(e) => {
                                      const isMirrored = e.target.checked;
                                      updateFlatGroup(floorNumber, group.id, { isMirrored });
                                      applyGroupToFlats(floorNumber, group.id);
                                    }}
                                  />
                                  <span>Mirror</span>
                                </label>
                              </div>
                            </div>
                            
                            {/* Group Image Upload Section */}
                            <div className="group-image-upload">
                              <label className="group-image-label">
                                <span>Group Image:</span>
                                <div className="group-upload-area">
                                  <input
                                    type="file"
                                    accept="image/*"
                                    onChange={(e) => e.target.files[0] && handleGroupImageUpload(floorNumber, group.id, e.target.files[0])}
                                    className="group-file-input"
                                    id={`group-image-${floorNumber}-${group.id}`}
                                  />
                                  <label 
                                    htmlFor={`group-image-${floorNumber}-${group.id}`}
                                    className="group-upload-button"
                                  >
                                    {group.imagePreview ? 'Change Image' : 'Upload Image'}
                                  </label>
                                </div>
                              </label>
                              
                              {group.imagePreview && (
                                <div className="group-image-preview">
                                  <img 
                                    src={group.imagePreview} 
                                    alt={`${group.name} preview`}
                                    className="group-preview-img"
                                  />
                                  <button 
                                    type="button"
                                    onClick={() => removeGroupImage(floorNumber, group.id)}
                                    className="remove-group-image-btn"
                                    title="Remove image"
                                  >
                                    ❌
                                  </button>
                                </div>
                              )}
                            </div>
                            
                            <div className="group-flats">
                              {group.flats.map(flatIndex => (
                                <span key={flatIndex} className="group-flat-badge" style={{ backgroundColor: group.color }}>
                                  Flat {flatIndex + 1}
                                </span>
                              ))}
                              {group.flats.length === 0 && (
                                <span className="no-flats-message">No flats in this group</span>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="flats-configuration">
                      <h6>Individual Flat Configuration:</h6>
                      <div className="quick-assign-section">
                        <div className="bulk-actions">
                          <label>Quick assign all flats to group:</label>
                          <div className="bulk-assign-controls">
                            <select 
                              className="bulk-group-select"
                              onChange={(e) => {
                                if (e.target.value) {
                                  const groupId = parseInt(e.target.value);
                                  config.flatConfigurations.forEach((_, index) => {
                                    if (config.flatConfigurations[index].isActive) {
                                      addFlatToGroup(floorNumber, index, groupId);
                                    }
                                  });
                                }
                                e.target.value = '';
                              }}
                            >
                              <option value="">Select group to assign all flats...</option>
                              {groups.map(group => (
                                <option key={group.id} value={group.id}>{group.name}</option>
                              ))}
                            </select>
                            <button 
                              type="button"
                              onClick={() => {
                                config.flatConfigurations.forEach((_, index) => {
                                  if (config.flatConfigurations[index].isActive) {
                                    addFlatToGroup(floorNumber, index, null);
                                  }
                                });
                              }}
                              className="clear-all-groups-btn"
                            >
                              Clear All Groups
                            </button>
                          </div>
                        </div>
                      </div>
                      <div className="flats-grid">
                        {(config.flatConfigurations || []).map((flat, index) => (
                          <div key={index} className={`flat-config ${flat.groupId ? 'grouped' : ''}`}>
                            <div className="flat-header">
                              <label className="flat-checkbox">
                                <input
                                  type="checkbox"
                                  checked={flat.isActive}
                                  onChange={(e) => updateFlatConfig(floorNumber, index, { isActive: e.target.checked })}
                                />
                                <span>Flat {flat.flatNumber}</span>
                              </label>
                              {flat.groupId && (
                                <span 
                                  className="flat-group-badge"
                                  style={{ 
                                    backgroundColor: groups.find(g => g.id === flat.groupId)?.color || '#ccc' 
                                  }}
                                >
                                  {groups.find(g => g.id === flat.groupId)?.name || 'Group'}
                                </span>
                              )}
                            </div>
                            
                            {flat.isActive && (
                              <div className="flat-options">
                                <div className="flat-group-assignment">
                                  <label>Group:</label>
                                  <div className="group-select-container">
                                    <select
                                      value={flat.groupId || ''}
                                      onChange={(e) => addFlatToGroup(floorNumber, index, e.target.value ? parseInt(e.target.value) : null)}
                                      className="flat-group-select"
                                    >
                                      <option value="">No Group</option>
                                      {groups.map(group => (
                                        <option key={group.id} value={group.id}>{group.name}</option>
                                      ))}
                                    </select>
                                    <button 
                                      type="button"
                                      onClick={() => {
                                        const groupName = prompt('Enter new group name:');
                                        if (groupName) {
                                          const newGroupId = createFlatGroup(floorNumber, groupName);
                                          addFlatToGroup(floorNumber, index, newGroupId);
                                        }
                                      }}
                                      className="add-group-quick-btn"
                                      title="Create new group and assign this flat"
                                    >
                                      +
                                    </button>
                                  </div>
                                </div>
                                
                                <div className="flat-rotation">
                                  <label>Rotation:</label>
                                  <select
                                    value={flat.rotation}
                                    onChange={(e) => updateFlatConfig(floorNumber, index, { rotation: parseInt(e.target.value) })}
                                    className="flat-rotation-select"
                                  >
                                    <option value={0}>0°</option>
                                    <option value={90}>90°</option>
                                    <option value={180}>180°</option>
                                    <option value={270}>270°</option>
                                  </select>
                                </div>
                                
                                <div className="flat-mirror">
                                  <label className="flat-mirror-checkbox">
                                    <input
                                      type="checkbox"
                                      checked={flat.isMirrored}
                                      onChange={(e) => updateFlatConfig(floorNumber, index, { isMirrored: e.target.checked })}
                                    />
                                    <span>Mirror</span>
                                  </label>
                                </div>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );

  const renderSimilarityCheck = () => (
    <div className="stage-content">
      <h3>Floor Similarity Check</h3>
      <p>Are all floors similar in layout and configuration?</p>
      
      <div className="similarity-options">
        <label className={`similarity-option ${allFloorsAreSame ? 'selected' : ''}`}>
          <input
            type="radio"
            name="floorSimilarity"
            checked={allFloorsAreSame}
            onChange={() => setAllFloorsAreSame(true)}
          />
          <div className="option-content">
            <span className="option-icon">✅</span>
            <div className="option-text">
              <strong>Yes, all floors are similar</strong>
              <p>All floors have the same layout and number of flats</p>
            </div>
          </div>
        </label>

        <label className={`similarity-option ${!allFloorsAreSame ? 'selected' : ''}`}>
          <input
            type="radio"
            name="floorSimilarity"
            checked={!allFloorsAreSame}
            onChange={() => setAllFloorsAreSame(false)}
          />
          <div className="option-content">
            <span className="option-icon">🔄</span>
            <div className="option-text">
              <strong>No, some floors are different</strong>
              <p>Different floors have different layouts or number of flats</p>
            </div>
          </div>
        </label>
      </div>

      {allFloorsAreSame ? (
        <div className="same-floors-config">
          <h4>Standard Configuration</h4>
          <div className="config-field">
            <label htmlFor="defaultFlatsPerFloor">Default Flats per Floor:</label>
            <input
              type="number"
              id="defaultFlatsPerFloor"
              min="1"
              max="20"
              value={defaultFlatsPerFloor}
              onChange={(e) => setDefaultFlatsPerFloor(parseInt(e.target.value) || 4)}
              className="flats-count-input"
            />
            <small className="input-help">This applies to all {totalFloors} floors</small>
          </div>
        </div>
      ) : (
        <div className="different-floors-config">
          <h4>Configure Different Floors</h4>
          <p>Select which floors have different configurations and set their properties.</p>
          
          <div className="floor-selection-section">
            <div className="floor-grid">
              {Array.from({ length: totalFloors }, (_, i) => i + 1).map(floorNumber => (
                <label key={floorNumber} className={`floor-checkbox ${differentFloors.includes(floorNumber.toString()) ? 'selected' : ''}`}>
                  <input
                    type="checkbox"
                    checked={differentFloors.includes(floorNumber.toString())}
                    onChange={() => handleDifferentFloorToggle(floorNumber)}
                  />
                  <span className="floor-number">Floor {floorNumber}</span>
                </label>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );

  const renderDifferentFloorConfigs = () => (
    <div className="stage-content">
      <h3>Different Floor Configurations</h3>
      <p>Configure the specific details for floors that are different from the standard layout.</p>
      
      <div className="default-config-section">
        <h4>Standard Floor Configuration</h4>
        <div className="config-row">
          <div className="config-field">
            <label htmlFor="defaultFlatsForSimilar">Default Rooms per Floor:</label>
            <input
              type="number"
              id="defaultFlatsForSimilar"
              min="1"
              max="20"
              value={defaultFlatsPerFloor}
              onChange={(e) => setDefaultFlatsPerFloor(parseInt(e.target.value) || 4)}
              className="flats-count-input"
            />
            <small className="input-help">This applies to floors not marked as different</small>
          </div>
        </div>
      </div>

      {differentFloors.length > 0 && (
        <div className="different-floors-configs">
          <h4>Configure Different Floors</h4>
          {differentFloors.map(floor => {
            const config = differentFloorConfigs[floor] || {};
            return (
              <div key={floor} className="different-floor-config">
                <div className="floor-config-header">
                  <h4>Floor {floor} - Custom Configuration</h4>
                  <span className="floor-badge">Different Layout</span>
                </div>

                <div className="floor-config-content">
                  <div className="config-grid">
                    <div className="config-field">
                      <label htmlFor={`rooms-count-${floor}`}>Number of Rooms on Floor {floor}:</label>
                      <input
                        type="number"
                        id={`rooms-count-${floor}`}
                        min="1"
                        max="20"
                        value={config.flatsCount || defaultFlatsPerFloor}
                        onChange={(e) => handleDifferentFloorConfigChange(floor, 'flatsCount', parseInt(e.target.value) || defaultFlatsPerFloor)}
                        className="flats-count-input"
                      />
                    </div>

                    <div className="config-field">
                      <label htmlFor={`floor-type-${floor}`}>Floor Type:</label>
                      <select
                        id={`floor-type-${floor}`}
                        value={config.floorType || 'residential'}
                        onChange={(e) => handleDifferentFloorConfigChange(floor, 'floorType', e.target.value)}
                        className="floor-type-select"
                      >
                        <option value="residential">Residential</option>
                        <option value="commercial">Commercial</option>
                        <option value="mixed">Mixed Use</option>
                        <option value="amenity">Amenity Floor</option>
                        <option value="parking">Parking</option>
                      </select>
                    </div>
                  </div>

                  <div className="floor-plan-section">
                    <label htmlFor={`floor-plan-${floor}`}>Floor {floor} Layout Image:</label>
                    <div className="file-upload-area">
                      <input
                        type="file"
                        id={`floor-plan-${floor}`}
                        accept="image/*"
                        onChange={(e) => e.target.files[0] && handleFloorPlanUpload(floor, e.target.files[0])}
                        className="file-input"
                      />
                      <div className="upload-placeholder">
                        <span className="upload-icon">📸</span>
                        <p>Click to upload floor {floor} layout image</p>
                        <small>Supported: JPG, PNG, GIF (Max 10MB)</small>
                      </div>
                    </div>
                    {config.floorPlan && (
                      <div className="file-preview">
                        <div className="preview-image">
                          <img 
                            src={URL.createObjectURL(config.floorPlan)} 
                            alt={`Floor ${floor} plan`}
                            className="preview-img"
                          />
                        </div>
                        <div className="file-info">
                          <span className="file-name">📄 {config.floorPlan.name}</span>
                          <span className="file-size">{(config.floorPlan.size / 1024 / 1024).toFixed(2)} MB</span>
                        </div>
                        <button 
                          type="button"
                          onClick={() => handleDifferentFloorConfigChange(floor, 'floorPlan', null)}
                          className="remove-file-btn"
                        >
                          ❌ Remove
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="floor-notes-section">
                    <label htmlFor={`floor-notes-${floor}`}>Additional Notes for Floor {floor}:</label>
                    <textarea
                      id={`floor-notes-${floor}`}
                      value={config.notes || ''}
                      onChange={(e) => handleDifferentFloorConfigChange(floor, 'notes', e.target.value)}
                      className="floor-notes-input"
                      placeholder="Describe what makes this floor different (layout, room types, special features, etc.)"
                      rows="3"
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );

  const renderSummary = () => {
    const activeFloors = Object.keys(floorConfigurations).filter(floor => 
      floorConfigurations[floor]?.isActive
    );
    
    const totalFlats = activeFloors.reduce((sum, floor) => {
      return sum + (floorConfigurations[floor]?.flatConfigurations?.filter(flat => flat.isActive).length || 0);
    }, 0);

    const totalGroups = Object.values(flatGroups).reduce((sum, floorGroups) => sum + floorGroups.length, 0);

    return (
      <div className="stage-content">
        <h3>Configuration Summary</h3>
        <p>Review your complete floor and flat configurations before proceeding.</p>
        
        <div className="summary-grid">
          <div className="summary-card">
            <h4>Overview</h4>
            <div className="summary-stats">
              <div className="stat-item">
                <span>Total Floors:</span>
                <span>{totalFloors}</span>
              </div>
              <div className="stat-item">
                <span>Active Floors:</span>
                <span>{activeFloors.length}</span>
              </div>
              <div className="stat-item">
                <span>Total Active Flats:</span>
                <span>{totalFlats}</span>
              </div>
              <div className="stat-item">
                <span>All Floors Similar:</span>
                <span>{allFloorsAreSame ? 'Yes' : 'No'}</span>
              </div>
              <div className="stat-item">
                <span>Different Floors:</span>
                <span>{differentFloors.length}</span>
              </div>
              <div className="stat-item">
                <span>Total Flat Groups:</span>
                <span>{totalGroups}</span>
              </div>
            </div>
          </div>

          <div className="summary-card">
            <h4>Floor Details</h4>
            <div className="floor-summary-list">
              {activeFloors.map(floor => {
                const config = floorConfigurations[floor];
                const activeFlats = config.flatConfigurations.filter(flat => flat.isActive).length;
                const groups = flatGroups[floor] || [];
                
                return (
                  <div key={floor} className="floor-summary-item">
                    <span className="floor-name">Floor {floor}</span>
                    <span className="floor-details">
                      {activeFlats} flats
                      {config.rotation !== 0 && `, ${config.rotation}° rotation`}
                      {config.isMirrored && `, mirrored`}
                      {groups.length > 0 && `, ${groups.length} group(s)`}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="floor-similarity-container">
      <header className="similarity-header">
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

      <main className="similarity-main">
        <div className="form-container">
          <h2 className="form-title">Floor Similarity Configuration</h2>
          
          <div className="stage-indicator">
            <div className={`stage-step ${currentStage === 1 ? 'active' : ''}`}>
              1. Floor Configuration
            </div>
            <div className={`stage-step ${currentStage === 2 ? 'active' : ''}`}>
              2. Similarity Check
            </div>
            {!allFloorsAreSame && (
              <div className={`stage-step ${currentStage === 3 ? 'active' : ''}`}>
                3. Different Floors
              </div>
            )}
            <div className={`stage-step ${currentStage === (allFloorsAreSame ? 3 : 4) ? 'active' : ''}`}>
              {allFloorsAreSame ? '3.' : '4.'} Summary
            </div>
          </div>

          {currentStage === 1 && renderFloorConfiguration()}
          {currentStage === 2 && renderSimilarityCheck()}
          {currentStage === 3 && !allFloorsAreSame && renderDifferentFloorConfigs()}
          {currentStage === (allFloorsAreSame ? 3 : 4) && renderSummary()}

          <div className="stage-actions">
            <button 
              type="button" 
              onClick={() => {
                if (currentStage === 1) {
                  onBack();
                } else {
                  setCurrentStage(currentStage - 1);
                }
              }}
              className="back-stage-btn"
            >
              ← {currentStage === 1 ? 'Back to Uploads' : 'Previous Step'}
            </button>
            
            {currentStage < (allFloorsAreSame ? 3 : 4) ? (
              <button 
                type="button" 
                onClick={() => setCurrentStage(currentStage + 1)}
                className="next-stage-btn"
              >
                Next Step →
              </button>
            ) : (
              <button 
                type="button" 
                onClick={handleSubmit}
                className="submit-btn"
              >
                Continue to Floor Numbering →
              </button>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};

export default FloorSimilarity;