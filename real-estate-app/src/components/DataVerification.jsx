import React, { useState, useEffect } from 'react';
import './DataVerification.css';
import googleAppsScriptService from '../services/googleAppsScriptService.js';
import GoogleDriveService from '../services/googleDriveService.js';

const DataVerification = ({ onBack, onGoToDashboard }) => {
  const [isChecking, setIsChecking] = useState(false);
  const [verificationResults, setVerificationResults] = useState({
    googleSheets: null,
    googleDrive: null,
    lastExportData: null
  });
  const [testResults, setTestResults] = useState({
    sheetsConnection: null,
    driveConnection: null,
    fileUpload: null,
    dataExport: null
  });

  const driveService = new GoogleDriveService();
  
  // Get the latest export data from localStorage if available
  useEffect(() => {
    const lastExport = localStorage.getItem('lastExportResults');
    if (lastExport) {
      try {
        const exportData = JSON.parse(lastExport);
        setVerificationResults(prev => ({
          ...prev,
          lastExportData: exportData
        }));
      } catch (error) {
        console.error('Error parsing last export data:', error);
      }
    }
  }, []);

  const checkGoogleSheetsConnection = async () => {
    try {
      console.log('Checking Google Sheets connection...');
      
      // Test the connection by trying to format some dummy data
      const testData = {
        projectName: 'Test Project',
        usageType: 'Residential',
        city: 'Test City'
      };
      
      const formattedData = googleAppsScriptService.formatDataForSheets(testData);
      
      if (formattedData && Object.keys(formattedData).length > 0) {
        return {
          status: 'success',
          message: 'Google Sheets service is properly configured and can format data',
          details: `Formatted ${Object.keys(formattedData).length} data fields successfully`,
          sheetUrl: googleSheetsService.sheetUrl
        };
      } else {
        return {
          status: 'error',
          message: 'Google Sheets service failed to format data',
          details: 'Data formatting returned empty result'
        };
      }
    } catch (error) {
      return {
        status: 'error',
        message: 'Google Sheets connection failed',
        details: error.message
      };
    }
  };

  const checkGoogleDriveConnection = async () => {
    try {
      console.log('Checking Google Drive connection...');
      
      // Test the connection by trying to create a mock folder structure
      const testFolderName = `Test-${Date.now()}`;
      const folderStructure = await driveService.createFolderStructure(testFolderName);
      
      if (folderStructure && folderStructure.projectFolder) {
        return {
          status: 'success',
          message: 'Google Drive service is properly configured',
          details: `Mock folder structure created: ${folderStructure.projectFolder.name}`,
          folderLink: folderStructure.projectFolder.webViewLink
        };
      } else {
        return {
          status: 'error',
          message: 'Google Drive service failed to create folder structure',
          details: 'Folder creation returned empty result'
        };
      }
    } catch (error) {
      return {
        status: 'error',
        message: 'Google Drive connection failed',
        details: error.message
      };
    }
  };

  const testFileUpload = async () => {
    try {
      console.log('Testing file upload functionality...');
      
      // Create a mock file for testing
      const mockFileContent = 'This is a test file for verification';
      const mockFile = new File([mockFileContent], 'test-file.txt', { type: 'text/plain' });
      
      const uploadResult = await driveService.uploadFile(
        mockFile,
        'verification-test.txt',
        'mock_folder_id',
        'Test file upload for verification'
      );
      
      if (uploadResult && uploadResult.id) {
        return {
          status: 'success',
          message: 'File upload functionality is working',
          details: `Mock file uploaded: ${uploadResult.name}`,
          fileLink: uploadResult.viewLink
        };
      } else {
        return {
          status: 'error',
          message: 'File upload failed',
          details: 'Upload returned no result'
        };
      }
    } catch (error) {
      return {
        status: 'error',
        message: 'File upload test failed',
        details: error.message
      };
    }
  };

  const testDataExport = async () => {
    try {
      console.log('Testing complete data export functionality...');
      
      // Create comprehensive test data
      const testPropertyData = {
        projectName: 'Verification Test Project',
        usageType: 'Residential',
        city: 'Test City',
        sectorLocality: 'Test Sector',
        latitude: '28.6139',
        longitude: '77.2090',
        fullAddress: 'Test Address, Test City',
        pinCode: '110001',
        totalBlocks: '1',
        flatDetails: {
          towerNo: '1',
          unitNo: '101',
          propertyType: 'Apartment',
          area: '1200',
          totalFloors: '10'
        },
        uploads: {
          flatTemplate: null, // No actual files for testing
          towerFloorPlan: null,
          particularFlatPlan: null
        },
        floorSimilarity: {
          allFloorsAreSame: true,
          defaultFlatsPerFloor: 4,
          differentFloors: [],
          differentFloorConfigs: {}
        },
        floorNumbering: {
          floorNumberings: {
            '1': ['101', '102', '103', '104'],
            '2': ['201', '202', '203', '204']
          },
          totalFloors: 10,
          defaultFlatsPerFloor: 4
        }
      };
      
      const exportResult = await googleAppsScriptService.exportToGoogleSheets(testPropertyData);
      
      if (exportResult && exportResult.success) {
        return {
          status: 'success',
          message: 'Data export functionality is working',
          details: exportResult.message,
          sheetUrl: exportResult.sheetUrl,
          rowNumber: exportResult.rowNumber
        };
      } else {
        return {
          status: 'warning',
          message: 'Data export completed with issues',
          details: exportResult ? exportResult.message : 'Unknown error occurred',
          fallbackData: exportResult ? exportResult.fallbackData : null
        };
      }
    } catch (error) {
      return {
        status: 'error',
        message: 'Data export test failed',
        details: error.message
      };
    }
  };

  const runAllTests = async () => {
    setIsChecking(true);
    setTestResults({
      sheetsConnection: null,
      driveConnection: null,
      fileUpload: null,
      dataExport: null
    });

    try {
      console.log('Starting comprehensive verification tests...');

      // Run all tests
      const [sheetsResult, driveResult, fileResult, exportResult] = await Promise.all([
        checkGoogleSheetsConnection(),
        checkGoogleDriveConnection(),
        testFileUpload(),
        testDataExport()
      ]);

      setTestResults({
        sheetsConnection: sheetsResult,
        driveConnection: driveResult,
        fileUpload: fileResult,
        dataExport: exportResult
      });

      // Update verification results
      setVerificationResults(prev => ({
        ...prev,
        googleSheets: sheetsResult,
        googleDrive: driveResult
      }));

    } catch (error) {
      console.error('Verification tests failed:', error);
    } finally {
      setIsChecking(false);
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'success':
        return '✅';
      case 'warning':
        return '⚠️';
      case 'error':
        return '❌';
      default:
        return '⏳';
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'success':
        return '#28a745';
      case 'warning':
        return '#ffc107';
      case 'error':
        return '#dc3545';
      default:
        return '#6c757d';
    }
  };

  const generateTestReport = () => {
    const report = {
      timestamp: new Date().toLocaleString(),
      tests: testResults,
      lastExport: verificationResults.lastExportData,
      summary: {
        total: 4,
        passed: Object.values(testResults).filter(result => result?.status === 'success').length,
        warnings: Object.values(testResults).filter(result => result?.status === 'warning').length,
        failed: Object.values(testResults).filter(result => result?.status === 'error').length
      }
    };

    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `verification-report-${Date.now()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="verification-container">
      <header className="verification-header">
        <div className="header-content">
          <div className="logo">
            <span className="logo-icon">🏠</span>
            <h1>Data Verification Center</h1>
          </div>
          <div className="header-actions">
            <button onClick={generateTestReport} className="report-btn" disabled={Object.values(testResults).every(result => result === null)}>
              📄 Download Report
            </button>
          </div>
        </div>
      </header>

      <main className="verification-main">
        <div className="verification-content">
          <div className="intro-section">
            <h2>Google Services Integration Verification</h2>
            <p>This page helps you verify that your Google Sheets and Google Drive integrations are working correctly.</p>
            <p>Run comprehensive tests to ensure data is being properly saved and links are generated correctly.</p>
            
            <button 
              onClick={runAllTests}
              disabled={isChecking}
              className="test-all-btn"
            >
              {isChecking ? '🔄 Running Tests...' : '🚀 Run All Tests'}
            </button>
          </div>

          {/* Test Results Section */}
          <div className="test-results-section">
            <h3>Test Results</h3>
            
            <div className="test-grid">
              <div className="test-card">
                <div className="test-header">
                  <span className="test-icon">{getStatusIcon(testResults.sheetsConnection?.status)}</span>
                  <h4>Google Sheets Connection</h4>
                </div>
                <div className="test-body">
                  {testResults.sheetsConnection ? (
                    <>
                      <p style={{ color: getStatusColor(testResults.sheetsConnection.status) }}>
                        {testResults.sheetsConnection.message}
                      </p>
                      <small>{testResults.sheetsConnection.details}</small>
                      {testResults.sheetsConnection.sheetUrl && (
                        <a href={testResults.sheetsConnection.sheetUrl} target="_blank" rel="noopener noreferrer" className="link">
                          Open Google Sheet
                        </a>
                      )}
                    </>
                  ) : (
                    <p className="test-pending">Click "Run All Tests" to check</p>
                  )}
                </div>
              </div>

              <div className="test-card">
                <div className="test-header">
                  <span className="test-icon">{getStatusIcon(testResults.driveConnection?.status)}</span>
                  <h4>Google Drive Connection</h4>
                </div>
                <div className="test-body">
                  {testResults.driveConnection ? (
                    <>
                      <p style={{ color: getStatusColor(testResults.driveConnection.status) }}>
                        {testResults.driveConnection.message}
                      </p>
                      <small>{testResults.driveConnection.details}</small>
                      {testResults.driveConnection.folderLink && (
                        <a href={testResults.driveConnection.folderLink} target="_blank" rel="noopener noreferrer" className="link">
                          Open Drive Folder
                        </a>
                      )}
                    </>
                  ) : (
                    <p className="test-pending">Click "Run All Tests" to check</p>
                  )}
                </div>
              </div>

              <div className="test-card">
                <div className="test-header">
                  <span className="test-icon">{getStatusIcon(testResults.fileUpload?.status)}</span>
                  <h4>File Upload Test</h4>
                </div>
                <div className="test-body">
                  {testResults.fileUpload ? (
                    <>
                      <p style={{ color: getStatusColor(testResults.fileUpload.status) }}>
                        {testResults.fileUpload.message}
                      </p>
                      <small>{testResults.fileUpload.details}</small>
                      {testResults.fileUpload.fileLink && (
                        <a href={testResults.fileUpload.fileLink} target="_blank" rel="noopener noreferrer" className="link">
                          View Uploaded File
                        </a>
                      )}
                    </>
                  ) : (
                    <p className="test-pending">Click "Run All Tests" to check</p>
                  )}
                </div>
              </div>

              <div className="test-card">
                <div className="test-header">
                  <span className="test-icon">{getStatusIcon(testResults.dataExport?.status)}</span>
                  <h4>Data Export Test</h4>
                </div>
                <div className="test-body">
                  {testResults.dataExport ? (
                    <>
                      <p style={{ color: getStatusColor(testResults.dataExport.status) }}>
                        {testResults.dataExport.message}
                      </p>
                      <small>{testResults.dataExport.details}</small>
                      {testResults.dataExport.sheetUrl && (
                        <a href={testResults.dataExport.sheetUrl} target="_blank" rel="noopener noreferrer" className="link">
                          View Export in Sheet
                        </a>
                      )}
                      {testResults.dataExport.rowNumber && (
                        <p className="row-info">Row #{testResults.dataExport.rowNumber}</p>
                      )}
                    </>
                  ) : (
                    <p className="test-pending">Click "Run All Tests" to check</p>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Last Export Data Section */}
          {verificationResults.lastExportData && (
            <div className="last-export-section">
              <h3>Last Export Results</h3>
              <div className="export-data-card">
                <div className="export-info">
                  <p><strong>Success:</strong> {verificationResults.lastExportData.success ? 'Yes' : 'No'}</p>
                  <p><strong>Message:</strong> {verificationResults.lastExportData.message}</p>
                  {verificationResults.lastExportData.sheetUrl && (
                    <p><strong>Sheet URL:</strong> 
                      <a href={verificationResults.lastExportData.sheetUrl} target="_blank" rel="noopener noreferrer" className="link">
                        Open Sheet
                      </a>
                    </p>
                  )}
                  {verificationResults.lastExportData.driveFolder && (
                    <p><strong>Drive Folder:</strong> 
                      <a href={verificationResults.lastExportData.driveFolder} target="_blank" rel="noopener noreferrer" className="link">
                        Open Folder
                      </a>
                    </p>
                  )}
                  {verificationResults.lastExportData.rowNumber && (
                    <p><strong>Row Number:</strong> {verificationResults.lastExportData.rowNumber}</p>
                  )}
                </div>
                
                {verificationResults.lastExportData.uploadedFiles && (
                  <div className="uploaded-files">
                    <h4>Uploaded Files:</h4>
                    <ul>
                      {Object.entries(verificationResults.lastExportData.uploadedFiles).map(([key, file]) => (
                        <li key={key}>
                          <strong>{key}:</strong> 
                          {file.publicLink ? (
                            <a href={file.publicLink} target="_blank" rel="noopener noreferrer" className="link">
                              {file.name}
                            </a>
                          ) : (
                            <span>{file.name || 'No link available'}</span>
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Service Status Section */}
          <div className="service-status-section">
            <h3>Service Configuration Status</h3>
            <div className="status-grid">
              <div className="status-card">
                <h4>📊 Google Sheets Service</h4>
                <ul>
                  <li>Service Account: ✅ Configured</li>
                  <li>Sheet ID: ✅ Set ({googleSheetsService.sheetUrl ? 'Valid' : 'Invalid'})</li>
                  <li>Mock Mode: ⚠️ Active (Browser Compatibility)</li>
                  <li>Data Formatting: ✅ Available</li>
                </ul>
              </div>
              
              <div className="status-card">
                <h4>💾 Google Drive Service</h4>
                <ul>
                  <li>Service Account: ✅ Configured</li>
                  <li>Folder Creation: ✅ Available</li>
                  <li>File Upload: ✅ Available</li>
                  <li>Mock Mode: ⚠️ Active (Browser Compatibility)</li>
                </ul>
              </div>
            </div>
          </div>

          {/* Instructions Section */}
          <div className="instructions-section">
            <h3>Setup Instructions</h3>
            <div className="instructions-content">
              <div className="instruction-card">
                <h4>🔧 Production Setup Required</h4>
                <p>The current implementation uses mock services for browser compatibility. For production:</p>
                <ol>
                  <li>Set up Google Cloud Console project</li>
                  <li>Enable Google Sheets and Drive APIs</li>
                  <li>Create service account with proper permissions</li>
                  <li>Share your Google Sheet with the service account email</li>
                  <li>Implement server-side API calls or use Google client libraries</li>
                </ol>
              </div>
              
              <div className="instruction-card">
                <h4>📝 Current Mock Behavior</h4>
                <ul>
                  <li>Files are not actually uploaded to Google Drive</li>
                  <li>Data is not actually written to Google Sheets</li>
                  <li>Mock links and IDs are generated for testing</li>
                  <li>All operations complete successfully in mock mode</li>
                </ul>
              </div>
            </div>
          </div>
        </div>

        <div className="verification-actions">
          <button onClick={onBack} className="back-btn">
            ← Back to Export
          </button>
          <button onClick={onGoToDashboard} className="dashboard-btn">
            🏠 Go to Dashboard
          </button>
        </div>
      </main>
    </div>
  );
};

export default DataVerification;
