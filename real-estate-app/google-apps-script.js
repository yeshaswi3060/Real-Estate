/**
 * Google Apps Script for Real Estate Data Integration
 * This script handles real Google Sheets and Drive integration
 * 
 * Setup Instructions:
 * 1. Go to script.google.com
 * 2. Create a new project
 * 3. Replace Code.gs content with this script
 * 4. Deploy as web app with execute permissions for "Anyone"
 * 5. Copy the web app URL and update it in googleAppsScriptService.js
 */

// Configuration
const SHEET_ID = '1dDg4AOqK5s2oBkzCMO5-atXtM1o11yKpl64qCXT9e4Q'; // Your Google Sheet ID
const DRIVE_FOLDER_NAME = 'Real Estate Uploads'; // Folder name in Google Drive

/**
 * Main function to handle web app requests
 */
function doPost(e) {
  try {
    const data = JSON.parse(e.postData.contents);
    
    switch (data.action) {
      case 'addRow':
        return addRowToSheet(data.data);
      case 'uploadFile':
        return uploadFileToDrive(data.file, data.filename);
      case 'test':
        return ContentService
          .createTextOutput(JSON.stringify({ success: true, message: 'Google Apps Script is working!' }))
          .setMimeType(ContentService.MimeType.JSON);
      default:
        throw new Error('Unknown action: ' + data.action);
    }
  } catch (error) {
    console.error('Error in doPost:', error);
    return ContentService
      .createTextOutput(JSON.stringify({ success: false, error: error.message }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

/**
 * Handle GET requests (for testing)
 */
function doGet(e) {
  return ContentService
    .createTextOutput(JSON.stringify({ 
      success: true, 
      message: 'Real Estate Google Apps Script is running!',
      timestamp: new Date().toISOString()
    }))
    .setMimeType(ContentService.MimeType.JSON);
}

/**
 * Add a row of data to Google Sheets
 */
function addRowToSheet(data) {
  try {
    const sheet = SpreadsheetApp.openById(SHEET_ID).getActiveSheet();
    
    // Get headers (first row)
    let headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
    
    // If no headers exist, create them
    if (headers.length === 0 || headers[0] === '') {
      headers = Object.keys(data);
      sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
      
      // Format header row
      const headerRange = sheet.getRange(1, 1, 1, headers.length);
      headerRange.setBackground('#4285F4');
      headerRange.setFontColor('white');
      headerRange.setFontWeight('bold');
      sheet.setFrozenRows(1);
    }
    
    // Prepare row data
    const rowData = headers.map(header => data[header] || '');
    
    // Add the row
    sheet.appendRow(rowData);
    
    const lastRow = sheet.getLastRow();
    
    // Format the new row
    const newRowRange = sheet.getRange(lastRow, 1, 1, headers.length);
    newRowRange.setBorder(true, true, true, true, true, true);
    
    // Alternate row colors
    if (lastRow % 2 === 0) {
      newRowRange.setBackground('#F8F9FA');
    }
    
    console.log(`Row added successfully at row ${lastRow}`);
    
    return ContentService
      .createTextOutput(JSON.stringify({
        success: true,
        message: 'Data added to Google Sheets successfully!',
        rowNumber: lastRow,
        sheetUrl: `https://docs.google.com/spreadsheets/d/${SHEET_ID}/edit#gid=0`
      }))
      .setMimeType(ContentService.MimeType.JSON);
      
  } catch (error) {
    console.error('Error adding row to sheet:', error);
    throw new Error('Failed to add data to Google Sheets: ' + error.message);
  }
}

/**
 * Upload file to Google Drive
 */
function uploadFileToDrive(fileBlob, filename) {
  try {
    // Get or create the upload folder
    let folder = getOrCreateFolder(DRIVE_FOLDER_NAME);
    
    // Create the file in Google Drive
    const file = folder.createFile(fileBlob);
    file.setName(filename);
    
    // Make the file publicly viewable
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    
    const fileInfo = {
      id: file.getId(),
      name: file.getName(),
      url: file.getUrl(),
      downloadUrl: file.getDownloadUrl(),
      size: file.getSize(),
      mimeType: file.getBlob().getContentType(),
      createdDate: file.getDateCreated().toISOString()
    };
    
    console.log('File uploaded successfully:', fileInfo.name);
    
    return ContentService
      .createTextOutput(JSON.stringify({
        success: true,
        message: 'File uploaded to Google Drive successfully!',
        file: fileInfo
      }))
      .setMimeType(ContentService.MimeType.JSON);
      
  } catch (error) {
    console.error('Error uploading file to Drive:', error);
    throw new Error('Failed to upload file to Google Drive: ' + error.message);
  }
}

/**
 * Get or create a folder in Google Drive
 */
function getOrCreateFolder(folderName) {
  const folders = DriveApp.getFoldersByName(folderName);
  
  if (folders.hasNext()) {
    return folders.next();
  } else {
    console.log('Creating new folder:', folderName);
    return DriveApp.createFolder(folderName);
  }
}

/**
 * Test function to verify the setup
 */
function testSetup() {
  try {
    // Test Google Sheets access
    const sheet = SpreadsheetApp.openById(SHEET_ID);
    console.log('✅ Google Sheets access: OK');
    console.log('Sheet name:', sheet.getName());
    
    // Test Google Drive access
    const folder = getOrCreateFolder('Test Folder');
    console.log('✅ Google Drive access: OK');
    console.log('Test folder ID:', folder.getId());
    
    // Clean up test folder
    DriveApp.getFolderById(folder.getId()).setTrashed(true);
    
    return {
      success: true,
      message: 'Setup test completed successfully!',
      sheetName: sheet.getName(),
      timestamp: new Date().toISOString()
    };
    
  } catch (error) {
    console.error('❌ Setup test failed:', error);
    return {
      success: false,
      error: error.message,
      timestamp: new Date().toISOString()
    };
  }
}

/**
 * Initialize the spreadsheet with proper formatting
 */
function initializeSpreadsheet() {
  try {
    const sheet = SpreadsheetApp.openById(SHEET_ID).getActiveSheet();
    
    // Set sheet name
    sheet.setName('Real Estate Data');
    
    // Set column widths for better readability
    sheet.setColumnWidth(1, 200); // Submission Timestamp
    sheet.setColumnWidth(2, 150); // Project Name
    sheet.setColumnWidth(3, 100); // City
    
    // Add some basic formatting
    sheet.setFrozenRows(1);
    
    console.log('Spreadsheet initialized successfully');
    return { success: true, message: 'Spreadsheet initialized' };
    
  } catch (error) {
    console.error('Error initializing spreadsheet:', error);
    return { success: false, error: error.message };
  }
}




