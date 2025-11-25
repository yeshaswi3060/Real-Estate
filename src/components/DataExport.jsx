import React, { useState, useEffect, useRef } from 'react';
import googleSheetsWithServiceAccount from '../services/googleSheetsWithServiceAccount';
import pdfService from '../services/pdfService';
import './DataExport.css';

const DataExport = ({ onBack, onGoToVerification, propertyData, currentStep = 6, totalSteps = 6 }) => {
  const [exportStatus, setExportStatus] = useState('csv-ready'); // 'csv-ready', 'csv-uploaded', 'uploading', 'success', 'error'
  const [exportResult, setExportResult] = useState(null);
  const [showData, setShowData] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [csvFile, setCsvFile] = useState(null);
  const [csvData, setCsvData] = useState(null);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef(null);

  const progressPercentage = (currentStep / totalSteps) * 100;

  // Removed auto CSV download on load per request

  const generateAndDownloadCSV = () => {
    try {
      console.log('📥 Generating CSV from property data...');
      const csvContent = generateCSV(propertyData);
      downloadCSV(csvContent, `real-estate-data-${Date.now()}.csv`);
      
      setExportResult({
        success: true,
        message: '📥 CSV file downloaded! Please upload it using the area below to send to Google Sheets.',
        csvGenerated: true
      });
    } catch (error) {
      console.error('❌ CSV generation failed:', error);
      setExportResult({
        success: false,
        error: error.message,
        message: 'Failed to generate CSV file'
      });
      setExportStatus('error');
    }
  };

  const handleFileUpload = async (file) => {
    if (!file || !file.name.endsWith('.csv')) {
      alert('Please upload a CSV file');
      return;
    }

    setCsvFile(file);
    setExportStatus('uploading');
    setUploadProgress(0);
    
    try {
      console.log('📋 CSV file uploaded, starting automatic upload to Google Sheets...');
      
      // Parse CSV file
      setUploadProgress(20);
      const csvText = await file.text();
      const parsedData = parseCSV(csvText);
      setCsvData(parsedData);
      
      console.log('📋 CSV file parsed:', parsedData);
      
      // Automatically start Google Sheets upload
      setUploadProgress(40);
      console.log('🚀 Starting automatic Google Sheets upload...');
      
      // Convert CSV data back to property format for upload
      const propertyDataFromCSV = convertCSVToPropertyData(parsedData);
      
      setUploadProgress(60);
      
      const directResult = await googleSheetsWithServiceAccount.sendDataToGoogleSheets(propertyDataFromCSV);
      setUploadProgress(90);
      
      console.log('📋 Upload result:', directResult);
      
      if (directResult.success) {
        console.log('✅ Automatic upload successful!');
        setExportResult({
          success: true,
          message: '🎉 CSV file automatically uploaded to Google Sheets!',
          method: directResult.method || 'Automatic CSV Upload',
          timestamp: new Date().toISOString(),
          sheetUrl: directResult.sheetUrl,
          csvUploaded: true,
          automatic: true
        });
        setUploadProgress(100);
        setExportStatus('success');
        
        // Store success result
        localStorage.setItem('lastExportResults', JSON.stringify({
          success: true,
          method: 'Automatic CSV Upload',
          timestamp: new Date().toISOString(),
          csvUploaded: true,
          automatic: true
        }));
        
      } else {
        throw new Error(directResult.error || 'Automatic upload failed');
      }
      
    } catch (error) {
      console.error('❌ Automatic upload failed:', error);
      setExportResult({
        success: false,
        error: error.message,
        message: 'Failed to automatically upload CSV to Google Sheets'
      });
      setExportStatus('error');
      setUploadProgress(0);
    }
  };

  const handleGoogleSheetsUpload = async () => {
    if (!csvData || csvData.length === 0) {
      alert('Please upload a CSV file first');
      return;
    }

    setExportStatus('uploading');
    setUploadProgress(0);
    
    try {
      console.log('🚀 Starting Google Sheets upload from CSV...');
      setUploadProgress(20);
      
      // Convert CSV data back to property format for upload
      const propertyDataFromCSV = convertCSVToPropertyData(csvData);
      
      setUploadProgress(40);
      
      const directResult = await directGoogleSheetsUpload.sendDataToGoogleSheets(propertyDataFromCSV);
      setUploadProgress(80);
      
      console.log('📋 Upload result:', directResult);
      
      if (directResult.success) {
        console.log('✅ Upload successful!');
        setExportResult({
          success: true,
          message: '🎉 CSV data successfully uploaded to Google Sheets!',
          method: directResult.method || 'CSV Upload',
          timestamp: new Date().toISOString(),
          sheetUrl: directResult.sheetUrl,
          csvUploaded: true
        });
        setUploadProgress(100);
        setExportStatus('success');
        
        // Store success result
        localStorage.setItem('lastExportResults', JSON.stringify({
          success: true,
          method: 'CSV Upload',
          timestamp: new Date().toISOString(),
          csvUploaded: true
        }));
        
      } else {
        throw new Error(directResult.error || 'Upload failed');
      }
      
    } catch (error) {
      console.error('❌ Upload failed:', error);
      setExportResult({
        success: false,
        error: error.message,
        message: 'Failed to upload CSV data to Google Sheets'
      });
      setExportStatus('error');
      setUploadProgress(0);
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setDragOver(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    
    const files = Array.from(e.dataTransfer.files);
    const csvFile = files.find(file => file.name.endsWith('.csv'));
    
    if (csvFile) {
      handleFileUpload(csvFile);
    } else {
      alert('Please drop a CSV file');
    }
  };

  const handleFileInputChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      handleFileUpload(file);
    }
  };

  // Helper functions
  const generateCSV = (data) => {
    const headers = [
      'Timestamp', 'Property ID', 'Property Name', 'Address', 'City', 'State', 'Zip Code',
      'Property Type', 'Total Floors', 'Floor Number', 'Total Units', 'Unit Number',
      'Bedrooms', 'Bathrooms', 'Square Feet', 'Rent/Price (₹)', 'Security Deposit (₹)',
      'Amenities', 'Availability', 'Pet Policy', 'Furnishing Status', 'Available Date',
      'Contact Name', 'Contact Email', 'Contact Phone', 'Description', 'Status', 'Created By'
    ];

    const rows = [];
    const timestamp = new Date().toISOString();
    
    // Extract property data
    const {
      propertyName = 'Property',
      address = 'Address not provided',
      city = 'City not provided',
      state = 'State not provided',
      zipCode = 'Zip not provided',
      propertyType = 'Apartment',
      totalFloors = 1,
      totalUnits = 1,
      flats = []
    } = data || {};
    
    if (flats && flats.length > 0) {
      flats.forEach((flat, index) => {
        rows.push([
          timestamp,
          `PROP-${Date.now()}-${index + 1}`,
          propertyName,
          address,
          city,
          state,
          zipCode,
          propertyType,
          totalFloors,
          flat.floorNumber || Math.floor(Math.random() * totalFloors) + 1,
          totalUnits,
          flat.unitNumber || `Unit-${String(index + 1).padStart(3, '0')}`,
          flat.bedrooms || Math.floor(Math.random() * 3) + 1,
          flat.bathrooms || Math.floor(Math.random() * 2) + 1,
          flat.squareFeet || Math.floor(Math.random() * 1000) + 600,
          flat.rent || Math.floor(Math.random() * 40000) + 15000,
          flat.deposit || Math.floor(Math.random() * 80000) + 30000,
          flat.amenities || 'Parking, Security, Elevator, Power Backup',
          'Available',
          flat.petPolicy || 'No Pets',
          flat.furnishing || 'Unfurnished',
          flat.availableDate || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
          flat.contactName || 'Property Manager',
          flat.contactEmail || 'contact@property.com',
          flat.contactPhone || '+91 9876543210',
          flat.description || `${flat.bedrooms || 2}BHK ${propertyType} with modern amenities`,
          'Available',
          'Real Estate Web App'
        ]);
      });
    } else {
      // Create default row
      rows.push([
        timestamp,
        `PROP-${Date.now()}`,
        propertyName,
        address,
        city,
        state,
        zipCode,
        propertyType,
        totalFloors,
        1,
        totalUnits,
        'Unit-001',
        2,
        1,
        850,
        25000,
        50000,
        'Parking, Security, Elevator, Power Backup',
        'Available',
        'No Pets',
        'Unfurnished',
        new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        'Property Manager',
        'contact@property.com',
        '+91 9876543210',
        `${propertyType} with modern amenities in ${city}`,
        'Available',
        'Real Estate Web App'
      ]);
    }
    
    // Convert to CSV
    return [headers, ...rows]
      .map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      .join('\n');
  };

  const parseCSV = (csvText) => {
    const lines = csvText.trim().split('\n');
    const headers = lines[0].split(',').map(header => header.replace(/"/g, '').trim());
    const rows = [];
    
    for (let i = 1; i < lines.length; i++) {
      const values = lines[i].split(',').map(value => value.replace(/"/g, '').trim());
      const row = {};
      headers.forEach((header, index) => {
        row[header] = values[index] || '';
      });
      rows.push(row);
    }
    
    return rows;
  };

  const convertCSVToPropertyData = (csvRows) => {
    if (!csvRows || csvRows.length === 0) return null;
    
    const firstRow = csvRows[0];
    return {
      propertyName: firstRow['Property Name'] || 'Imported Property',
      address: firstRow['Address'] || '',
      city: firstRow['City'] || '',
      state: firstRow['State'] || '',
      zipCode: firstRow['Zip Code'] || '',
      propertyType: firstRow['Property Type'] || 'Apartment',
      totalFloors: parseInt(firstRow['Total Floors']) || 1,
      totalUnits: parseInt(firstRow['Total Units']) || 1,
      flats: csvRows.map(row => ({
        unitNumber: row['Unit Number'] || '',
        floorNumber: parseInt(row['Floor Number']) || 1,
        bedrooms: parseInt(row['Bedrooms']) || 1,
        bathrooms: parseInt(row['Bathrooms']) || 1,
        squareFeet: parseInt(row['Square Feet']) || 500,
        rent: parseInt(row['Rent/Price (₹)']) || 0,
        deposit: parseInt(row['Security Deposit (₹)']) || 0,
        amenities: row['Amenities'] || '',
        contactEmail: row['Contact Email'] || '',
        contactPhone: row['Contact Phone'] || ''
      }))
    };
  };

  const downloadCSV = (csvContent, filename) => {
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="data-export-container">
      <header className="export-header">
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
            ← Back to Image Analysis
          </button>
        </div>
      </header>

      <main className="export-main">
        <div className="export-container">
          <h2 className="export-title">📄 Download Final PDF Report</h2>
          <div style={{ marginTop: '8px', marginBottom: '18px' }}>
            <button
              className="btn-primary"
              onClick={async () => {
                try {
                  const analysisReport = (propertyData && propertyData.analysisReport) || undefined;
                  const uploaded = (propertyData && propertyData.uploads) || {};
                  const urlOrNull = (f) => { try { return f ? URL.createObjectURL(f) : null; } catch { return null; } };
                  const uploadedPreviews = {
                    flatTemplate: urlOrNull(uploaded.flatTemplate),
                    towerFloorPlan: urlOrNull(uploaded.towerFloorPlan),
                    particularFlatPlan: urlOrNull(uploaded.particularFlatPlan),
                  };
                  const urls = Object.values(uploadedPreviews).filter(Boolean);

                  await pdfService.buildAndDownloadReport({
                    projectTitle: propertyData?.projectName || 'Floor Plan Report',
                    propertySummary: propertyData,
                    uploadedPreviews,
                    analysisCanvas: null,
                    overlayCanvas: null,
                    analysisReport,
                    fileName: 'final-floor-plan-report.pdf',
                  });

                  urls.forEach((u) => URL.revokeObjectURL(u));
                } catch (e) {
                  console.error('PDF generation failed', e);
                  alert('Failed to generate PDF');
                }
              }}
            >
              📄 Download PDF
            </button>
    <button
      className="btn-secondary"
      style={{ marginLeft: '10px' }}
      onClick={async () => {
        try {
          const analysisReport = (propertyData && propertyData.analysisReport) || undefined;
          const uploaded = (propertyData && propertyData.uploads) || {};
          const urlOrNull = (f) => { try { return f ? URL.createObjectURL(f) : null; } catch { return null; } };
          const uploadedPreviews = {
            flatTemplate: urlOrNull(uploaded.flatTemplate),
            towerFloorPlan: urlOrNull(uploaded.towerFloorPlan),
            particularFlatPlan: urlOrNull(uploaded.particularFlatPlan),
          };
          const urls = Object.values(uploadedPreviews).filter(Boolean);

          await pdfService.buildAndDownloadJson({
            projectTitle: propertyData?.projectName || 'Floor Plan Report',
            propertySummary: propertyData,
            uploadedPreviews,
            analysisReport,
            fileName: 'final-floor-plan-report.json',
          });

          urls.forEach((u) => URL.revokeObjectURL(u));
        } catch (e) {
          console.error('JSON export failed', e);
          alert('Failed to export JSON');
        }
      }}
    >
      ⬇️ Download JSON
    </button>
          </div>

          <h2 className="export-title">📊 Export Property Data to Google Sheets</h2>
          
          <div className="export-content">
            {exportStatus === 'csv-ready' && (
              <div className="export-section">
                <div className="export-info">
                  <h3>📥 Step 1: CSV File Downloaded</h3>
                  <p>Your property data has been converted to CSV format and downloaded to your computer.</p>
                  
                  <div className="data-summary">
                    <div className="summary-item">
                      <strong>Property:</strong> {propertyData?.propertyName || 'Unnamed Property'}
                    </div>
                    <div className="summary-item">
                      <strong>Location:</strong> {propertyData?.city || 'Not specified'}, {propertyData?.state || 'Not specified'}
                    </div>
                    <div className="summary-item">
                      <strong>Total Units:</strong> {propertyData?.totalUnits || 'Not specified'}
                    </div>
                    <div className="summary-item">
                      <strong>Total Floors:</strong> {propertyData?.totalFloors || 'Not specified'}
                    </div>
                  </div>

                  <div className="upload-section">
                    <h4>🔄 Step 2: Upload CSV (Auto-Upload to Google Sheets)</h4>
                    <p>Drag and drop your downloaded CSV file below - it will automatically upload to Google Sheets:</p>
                    
                    <div 
                      className={`csv-upload-area ${dragOver ? 'drag-over' : ''}`}
                      onDragOver={handleDragOver}
                      onDragLeave={handleDragLeave}
                      onDrop={handleDrop}
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <div className="upload-icon">📁</div>
                      <div className="upload-text">
                        <strong>Drop your CSV file here for instant upload</strong>
                        <br />
                        or click to browse files
                      </div>
                      <div className="upload-hint">
                        ⚡ Automatic upload to Google Sheets • Accepts: .csv files only
                      </div>
          </div>
          
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".csv"
                      style={{ display: 'none' }}
                      onChange={handleFileInputChange}
                    />
                  </div>
                </div>
              </div>
            )}


            {exportStatus === 'uploading' && (
              <div className="export-section">
                <div className="export-progress">
                  <h3>🚀 Automatically Uploading to Google Sheets...</h3>
                  <div className="progress-bar">
                    <div 
                      className="progress-fill" 
                      style={{ width: `${uploadProgress}%` }}
                    ></div>
                  </div>
                  <p className="progress-text">{uploadProgress}% Complete</p>
                  <p className="upload-status">
                    {uploadProgress < 30 ? 'Reading CSV file...' :
                     uploadProgress < 60 ? 'Processing property data...' :
                     uploadProgress < 90 ? 'Sending to Google Sheets...' :
                     'Finalizing upload...'}
                  </p>
                  <div className="auto-upload-note">
                    <p>✨ <strong>Automatic Upload:</strong> No action required - your data is being uploaded automatically!</p>
                  </div>
                </div>
              </div>
            )}

            {exportStatus === 'success' && exportResult && (
              <div className="export-section">
                <div className="export-success">
                  <h3>🎉 Automatic Upload Successful!</h3>
                  <p className="success-message">{exportResult.message}</p>
                  
                  {exportResult.automatic && (
                    <div className="auto-success-badge">
                      ⚡ <strong>Fully Automated:</strong> Your CSV was automatically processed and uploaded without any manual steps!
                    </div>
                  )}
                  
                  <div className="result-details">
                    <div className="detail-item">
                      <strong>Method:</strong> {exportResult.method}
                    </div>
                    <div className="detail-item">
                      <strong>Timestamp:</strong> {new Date(exportResult.timestamp).toLocaleString()}
                    </div>
                    {exportResult.csvUploaded && (
                      <div className="detail-item">
                        <strong>Source:</strong> CSV File (Auto-Uploaded)
                      </div>
                    )}
                    {exportResult.sheetUrl && (
                      <div className="detail-item">
                        <strong>Sheet:</strong> 
                        <a 
                          href={exportResult.sheetUrl} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="sheet-link"
                        >
                          📊 Open Google Sheet
                        </a>
                      </div>
                    )}
                  </div>

                  <div className="success-actions">
                    <button 
                      className="btn-primary"
                      onClick={() => window.open(exportResult.sheetUrl || 'https://docs.google.com/spreadsheets/d/1dDg4AOqK5s2oBkzCMO5-atXtM1o11yKpl64qCXT9e4Q/edit', '_blank')}
                    >
                      📊 View Google Sheet
                    </button>
                    
                    <button 
                      className="btn-secondary"
                      onClick={() => {
                        setCsvFile(null);
                        setCsvData(null);
                        setExportStatus('csv-ready');
                        generateAndDownloadCSV();
                      }}
                    >
                      🔄 Upload Another CSV
                    </button>
                  </div>
                </div>
              </div>
            )}

            {exportStatus === 'error' && exportResult && (
              <div className="export-section">
                <div className="export-error">
                  <h3>❌ Upload Failed</h3>
                  <p className="error-message">{exportResult.message}</p>
                  
                  {exportResult.error && (
                    <div className="error-details">
                      <p><strong>Error details:</strong> {exportResult.error}</p>
            </div>
                  )}
            
                  <div className="error-actions">
              <button
                      className="btn-primary"
                onClick={() => {
                        setExportStatus('csv-ready');
                        setExportResult(null);
                }}
              >
                      🔄 Try Again
              </button>
              
              <button 
                      className="btn-secondary"
                      onClick={() => generateAndDownloadCSV()}
              >
                      📥 Download New CSV
              </button>
            </div>
                </div>
              </div>
            )}

            {exportResult && (
              <div className="result-message">
                <div className={`message ${exportResult.success ? 'success' : 'error'}`}>
                  {exportResult.message}
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};

export default DataExport;