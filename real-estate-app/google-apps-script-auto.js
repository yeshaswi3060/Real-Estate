// Google Apps Script for Automated Real Estate Data Upload
// Deploy this script as a web app to enable automatic data upload

// INSTRUCTIONS:
// 1. Go to https://script.google.com/
// 2. Create a new project
// 3. Replace the default code with this script
// 4. Save and deploy as web app
// 5. Copy the web app URL and update it in googleSheetsAutoUpload.js

const SPREADSHEET_ID = '1dDg4AOqK5s2oBkzCMO5-atXtM1o11yKpl64qCXT9e4Q';
const SHEET_NAME = 'Sheet1'; // Change this if your sheet has a different name

function doPost(e) {
  try {
    console.log('📨 Received POST request');
    
    // Parse the incoming data
    const data = JSON.parse(e.postData.contents);
    console.log('📊 Data received:', data);
    
    // Handle different actions
    switch (data.action) {
      case 'addRows':
        return addRowsToSheet(data.data);
      case 'testConnection':
        return testConnection();
      default:
        return createResponse(false, 'Unknown action: ' + data.action);
    }
  } catch (error) {
    console.error('❌ Error in doPost:', error);
    return createResponse(false, 'Server error: ' + error.message);
  }
}

function doGet(e) {
  try {
    console.log('📨 Received GET request');
    
    // Handle GET requests for testing
    const action = e.parameter.action || 'test';
    
    switch (action) {
      case 'test':
        return testConnection();
      case 'status':
        return getSheetStatus();
      default:
        return createResponse(true, 'Google Apps Script is running!');
    }
  } catch (error) {
    console.error('❌ Error in doGet:', error);
    return createResponse(false, 'Server error: ' + error.message);
  }
}

function addRowsToSheet(rows) {
  try {
    console.log('📝 Adding rows to sheet:', rows.length);
    
    // Open the spreadsheet
    const spreadsheet = SpreadsheetApp.openById(SPREADSHEET_ID);
    const sheet = spreadsheet.getSheetByName(SHEET_NAME) || spreadsheet.getActiveSheet();
    
    // Add headers if sheet is empty
    if (sheet.getLastRow() === 0) {
      const headers = [
        'Timestamp', 'Property ID', 'Property Name', 'Address', 'City', 'State', 'Zip Code',
        'Property Type', 'Total Floors', 'Floor Number', 'Total Units', 'Unit Number', 
        'Bedrooms', 'Bathrooms', 'Square Feet', 'Rent/Price (₹)', 'Security Deposit (₹)',
        'Amenities', 'Availability', 'Pet Policy', 'Furnishing Status', 'Available Date', 
        'Contact Name', 'Contact Email', 'Contact Phone', 'Description', 'Status', 'Created By'
      ];
      sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
      
      // Format headers
      const headerRange = sheet.getRange(1, 1, 1, headers.length);
      headerRange.setFontWeight('bold');
      headerRange.setBackground('#4285f4');
      headerRange.setFontColor('white');
    }
    
    // Add the data rows
    if (rows && rows.length > 0) {
      const startRow = sheet.getLastRow() + 1;
      const range = sheet.getRange(startRow, 1, rows.length, rows[0].length);
      range.setValues(rows);
      
      // Auto-resize columns
      sheet.autoResizeColumns(1, rows[0].length);
      
      console.log(`✅ Successfully added ${rows.length} rows starting at row ${startRow}`);
    }
    
    return createResponse(true, `Successfully added ${rows.length} rows to the sheet`);
    
  } catch (error) {
    console.error('❌ Error adding rows:', error);
    return createResponse(false, 'Failed to add rows: ' + error.message);
  }
}

function testConnection() {
  try {
    console.log('🔍 Testing connection...');
    
    // Try to open the spreadsheet
    const spreadsheet = SpreadsheetApp.openById(SPREADSHEET_ID);
    const sheet = spreadsheet.getSheetByName(SHEET_NAME) || spreadsheet.getActiveSheet();
    
    const sheetInfo = {
      spreadsheetName: spreadsheet.getName(),
      sheetName: sheet.getName(),
      lastRow: sheet.getLastRow(),
      lastColumn: sheet.getLastColumn(),
      url: spreadsheet.getUrl()
    };
    
    console.log('✅ Connection successful:', sheetInfo);
    return createResponse(true, 'Connection successful', sheetInfo);
    
  } catch (error) {
    console.error('❌ Connection test failed:', error);
    return createResponse(false, 'Connection failed: ' + error.message);
  }
}

function getSheetStatus() {
  try {
    const spreadsheet = SpreadsheetApp.openById(SPREADSHEET_ID);
    const sheet = spreadsheet.getSheetByName(SHEET_NAME) || spreadsheet.getActiveSheet();
    
    const status = {
      spreadsheetId: SPREADSHEET_ID,
      spreadsheetName: spreadsheet.getName(),
      sheetName: sheet.getName(),
      totalRows: sheet.getLastRow(),
      totalColumns: sheet.getLastColumn(),
      url: spreadsheet.getUrl(),
      lastUpdated: new Date().toISOString()
    };
    
    return createResponse(true, 'Sheet status retrieved', status);
    
  } catch (error) {
    console.error('❌ Error getting status:', error);
    return createResponse(false, 'Failed to get status: ' + error.message);
  }
}

function createResponse(success, message, data = null) {
  const response = {
    success: success,
    message: message,
    timestamp: new Date().toISOString()
  };
  
  if (data) {
    response.data = data;
  }
  
  console.log('📤 Sending response:', response);
  
  return ContentService
    .createTextOutput(JSON.stringify(response))
    .setMimeType(ContentService.MimeType.JSON);
}

// Test function you can run manually in the script editor
function manualTest() {
  console.log('🧪 Running manual test...');
  
  const testData = [
    [
      new Date().toISOString(),
      'TEST-001',
      'Test Property',
      '123 Test Street',
      'Test City',
      'Test State',
      '12345',
      'Apartment',
      5,
      2,
      20,
      'A-001',
      2,
      1,
      800,
      25000,
      50000,
      'Parking, Security',
      'Available',
      'No Pets',
      'Unfurnished',
      '2024-12-01',
      'Test Agent',
      'test@example.com',
      '+91 9876543210',
      'Test property for automation',
      'Available',
      'Manual Test'
    ]
  ];
  
  const result = addRowsToSheet(testData);
  console.log('🧪 Manual test result:', result);
}
