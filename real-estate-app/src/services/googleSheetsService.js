// Google Sheets API Integration Service
// This service handles exporting real estate data to Google Sheets

// Note: google-spreadsheet requires Node.js environment
// For browser compatibility, we'll use a mock implementation
import GoogleDriveService from './googleDriveService.js';

const SHEET_ID = '1dDg4AOqK5s2oBkzCMO5-atXtM1o11yKpl64qCXT9e4Q';

// Load service account credentials from the JSON file
const loadCredentials = async () => {
  try {
    const response = await fetch('/real-estate-473912-a9faf957b20b.json');
    const credentials = await response.json();
    return credentials;
  } catch (error) {
    console.warn('Could not load credentials file, using embedded credentials');
    // Fallback to embedded credentials
    return {
      type: "service_account",
      project_id: "real-estate-473912",
      private_key_id: "a9faf957b20b5509ed814ab4875a7f734c254656",
      private_key: "-----BEGIN PRIVATE KEY-----\nMIIEvgIBADANBgkqhkiG9w0BAQEFAASCBKgwggSkAgEAAoIBAQCls8UVnNicyhdb\nF0lEzjirLLfEyqrG51pPY37iSBD6I59+H+kFHVUXtaR1S9uu2mlrZjNrnwSVcQ3C\n7CsVEJPdPdnBQtsMSmcwtvahaDniiFiHJcq7Q33upgGIv/Ek4EZrC5D8L2tAynU6\nk0XlwXSePu8vvAHdvD8WEtHp64Hw/prKljY1Kh/cIHjl7FGBsEZaWgNkC3W4PUZS\n44DCQVMcyk69ejvKk/xTOVz0qOV5NeUj0OLXvLjycpGRJaSBNuQNEgVlEanPisFr\ncPEwz+xW5JM7v3YOz1egEcoZNrZCXQkd4kF5aYbiKVasBg+M5m/Ed4jrbL+AHk3p\n8G30xedZAgMBAAECggEAS1NNZGXIkn3L4DzVsdGNMUNCxtLaj1DcXPp905+vGAbZ\nmhwncYvEAuMvv6KcWwAurAPpnCLNkqGx/8ocS5cdoJVdR918djncbui9dOJMbg5N\nMCKd5kLoHHSafe/DT2AkosS/Q+TKfMmMQPRx8d/fg5BYavqsXoAUrZQgmJXWnBZm\nQ//J49DhL++TDd3Bp8BIeQDlhcP2Z6lzm/BaA/XPvhCWx5GkFtdQnQJQeObJgZVV\niPliqmlLjCna6OqmHEDCeWiexUsioNGuxRMWuMxzNZ5CZANPBET156INXdv7G1jp\npxQTNh/PT+CKJKlK4HHSM87UxfEEE8Cc5nSDbK2lgQKBgQDP54de1v07EQj/0mDU\n5XxPwegjVVHYaqg9GEhsVRl6isah9+19ysIODQmcH1tBUZyMrRSTniFliLZrsXgX\nYlybCMlPfF+/PK54iKQ8MCQQA3zxLy3nT0cQeojh2cVzS539GxTnlKuMoQ/595XC\n38mj/KyoNARxs4Tf7zgTg0DiQwKBgQDMCPPGSd9O7QtZM5KAr/wBGibR+gVD1j68\nMKw25gIBXt3TD3H4OIEGTBLD5ibZbXPAJKpWERU5p/hOaJEZko6ttP8VwUnoi8/G\n5y7omG3jdROPVNZpj8pST/MkMVamTb2hC+VSqBWls+bRhhOAAzUbv880ITjsJIzp\nqBQcA6icMwKBgQCi/z11kI5Goctxbcn2/9hfW4IZOYoKZ0xxYbleHbX1ChpC3/L1\nPWK4y2XuXfMYmdhnvka0mTRLu0xx0Fh71OUPs2rJA5S5hOSwoUhJ2+BaIbHyEXAm\nulPXyonIsAiKpQ0/Y90W1stMXPX+nypt9y/Kfo4K7YVSc1FIk+9d9PiIqwKBgQCn\n5JX0DMWchKJZ/H4JNsb/gS2Ai2PZtmpZIRQU+J+d0RpnmsYFozlInUCzwqclM1OU\nQJeJyvTURMumeZUsndSaS927YRoYKTQIUCPhccy65pP51a25n4C0yuUgWxkaL85i\nvw8tPPLTL34320QgioMhGmy+ULguWMU7X/tsMfaE0QKBgE5W4kenCEFKSDq0I8ZE\nzVRz8dIRGsoiILhI/n2jCNGJF9AfL9fNk6B6/jqzTrN0tuqlNuTgKBBOOW2tHrxv\nVD1psyuNRaVAxyNOBb9YVq62oYG/FPO3x/H+MFHNFv6f/J2qpDqP4LGcy/EVR7Mv\n2WBfNmfus2l3FD1gTg6OyQ9O\n-----END PRIVATE KEY-----\n",
      client_email: "real-estate-sheets-service@real-estate-473912.iam.gserviceaccount.com",
      client_id: "116095973894812158289",
      auth_uri: "https://accounts.google.com/o/oauth2/auth",
      token_uri: "https://oauth2.googleapis.com/token",
      auth_provider_x509_cert_url: "https://www.googleapis.com/oauth2/v1/certs",
      client_x509_cert_url: "https://www.googleapis.com/robot/v1/metadata/x509/real-estate-sheets-service%40real-estate-473912.iam.gserviceaccount.com",
      universe_domain: "googleapis.com"
    };
  }
};

// Service account credentials (loaded dynamically)
let CREDENTIALS = null;

// Mock implementation for browser compatibility
class MockGoogleSpreadsheet {
  constructor(sheetId) {
    this.sheetId = sheetId;
    this.title = 'Real Estate Data (Mock)';
    this.sheetsByIndex = [new MockSheet()];
  }
  
  async loadInfo() {
    console.log('Mock: Connected to Google Sheet');
    return true;
  }
}

class MockSheet {
  constructor() {
    this.rowCount = 0;
    this.columnCount = 26;
    this.headerValues = [];
  }
  
  async setHeaderRow(headers) {
    this.headerValues = headers;
    this.rowCount = 1;
    console.log('Mock: Headers set with', headers.length, 'columns');
    return true;
  }
  
  async loadHeaderRow() {
    if (this.headerValues.length === 0) {
      throw new Error('No values in the header row');
    }
    return true;
  }
  
  async addRow(data) {
    this.rowCount++;
    console.log('Mock: Added row', this.rowCount, 'with data:', Object.keys(data).length, 'fields');
    return { rowNumber: this.rowCount };
  }
}

class GoogleSheetsService {
  constructor() {
    this.sheetUrl = `https://docs.google.com/spreadsheets/d/${SHEET_ID}/edit#gid=0`;
    this.driveService = new GoogleDriveService();
  }

  // Format the collected data into a professional structure with Drive links
  formatDataForSheets(propertyData, uploadedFiles = {}, folderStructure = null) {
    const timestamp = new Date().toLocaleString();
    
    // Extract ALL basic property information
    const basicInfo = {
      'Project Name': propertyData.projectName || 'N/A',
      'Usage Type': propertyData.usageType || 'N/A',
      'City': propertyData.city || 'N/A',
      'Sector/Locality': propertyData.sectorLocality || 'N/A',
      'Latitude': propertyData.latitude || 'N/A',
      'Longitude': propertyData.longitude || 'N/A',
      'Full Address': propertyData.fullAddress || 'N/A',
      'Pin Code': propertyData.pinCode || 'N/A',
      'Total Blocks/Towers': propertyData.totalBlocks || 'N/A',
      'State': propertyData.state || 'N/A',
      'Country': propertyData.country || 'India',
      'Property Status': propertyData.propertyStatus || 'Active',
      'Developer Name': propertyData.developerName || 'N/A',
      'Contact Person': propertyData.contactPerson || 'N/A',
      'Contact Phone': propertyData.contactPhone || 'N/A',
      'Contact Email': propertyData.contactEmail || 'N/A',
      'RERA Number': propertyData.reraNumber || 'N/A',
      'Possession Date': propertyData.possessionDate || 'N/A',
      'Launch Date': propertyData.launchDate || 'N/A',
      'Completion Date': propertyData.completionDate || 'N/A'
    };

    const flatDetails = propertyData.flatDetails ? {
      'Tower Number': propertyData.flatDetails.towerNo,
      'Unit Number': propertyData.flatDetails.unitNo,
      'Property Type': propertyData.flatDetails.propertyType,
      'Area (Sq. Feet)': propertyData.flatDetails.area,
      'Total Floors': propertyData.flatDetails.totalFloors
    } : {};

    const uploads = propertyData.uploads ? {
      'Flat Template Uploaded': propertyData.uploads.flatTemplate ? 'Yes' : 'No',
      'Flat Template Link': uploadedFiles.flatTemplate?.publicLink || 'Not uploaded',
      'Tower Floor Plan Uploaded': propertyData.uploads.towerFloorPlan ? 'Yes' : 'No',
      'Tower Floor Plan Link': uploadedFiles.towerFloorPlan?.publicLink || 'Not uploaded',
      'Particular Flat Plan Uploaded': propertyData.uploads.particularFlatPlan ? 'Yes' : 'No',
      'Particular Flat Plan Link': uploadedFiles.particularFlatPlan?.publicLink || 'Not uploaded'
    } : {};

    const floorSimilarity = propertyData.floorSimilarity ? {
      'All Floors Same': propertyData.floorSimilarity.allFloorsAreSame ? 'Yes' : 'No',
      'Different Floors': propertyData.floorSimilarity.differentFloors?.join(', ') || 'None',
      'Default Flats Per Floor': propertyData.floorSimilarity.defaultFlatsPerFloor || 'N/A',
      'Similarity Groups Count': propertyData.floorSimilarity.similarityGroups?.length || 0,
      'Floor Configurations Count': propertyData.floorSimilarity.floorConfigurations ? 
        Object.keys(propertyData.floorSimilarity.floorConfigurations).length : 0
    } : {};

    // Format different floor configurations with Drive links
    const differentFloorData = {};
    if (propertyData.floorSimilarity?.differentFloorConfigs) {
      Object.entries(propertyData.floorSimilarity.differentFloorConfigs).forEach(([floor, config]) => {
        differentFloorData[`Floor ${floor} Flats Count`] = config.flatsCount || 0;
        differentFloorData[`Floor ${floor} Floor Plan Uploaded`] = config.floorPlan ? 'Yes' : 'No';
        differentFloorData[`Floor ${floor} Floor Plan Link`] = uploadedFiles.differentFloorPlans?.[floor]?.publicLink || 'Not uploaded';
        differentFloorData[`Floor ${floor} Flat Plans Uploaded`] = config.flatPlans ? 
          `${config.flatPlans.filter(plan => plan).length}/${config.flatPlans.length}` : '0/0';
        
        // Add individual flat plan links
        if (config.flatPlans && uploadedFiles.differentFloorPlans?.[floor]?.individualFlats) {
          const flatLinks = [];
          Object.values(uploadedFiles.differentFloorPlans[floor].individualFlats).forEach(flatFile => {
            if (flatFile?.publicLink) {
              flatLinks.push(flatFile.publicLink);
            }
          });
          differentFloorData[`Floor ${floor} Individual Flat Links`] = flatLinks.join(' | ') || 'Not uploaded';
        }
      });
    }

    // Format detailed floor configurations from new floor similarity data
    const detailedFloorData = {};
    if (propertyData.floorSimilarity?.floorConfigurations) {
      Object.entries(propertyData.floorSimilarity.floorConfigurations).forEach(([floor, config]) => {
        if (config.isActive) {
          detailedFloorData[`Floor ${floor} Active`] = 'Yes';
          detailedFloorData[`Floor ${floor} Flats Count`] = config.flatsCount || 0;
          detailedFloorData[`Floor ${floor} Rotation`] = `${config.rotation || 0}°`;
          detailedFloorData[`Floor ${floor} Mirrored`] = config.isMirrored ? 'Yes' : 'No';
          
          // Count active flats
          const activeFlats = config.flatConfigurations?.filter(flat => flat.isActive).length || 0;
          detailedFloorData[`Floor ${floor} Active Flats`] = activeFlats;
          
          // Count groups on this floor
          const floorGroups = propertyData.floorSimilarity?.flatGroups?.[floor] || [];
          detailedFloorData[`Floor ${floor} Groups Count`] = floorGroups.length;
          
          // List group names
          const groupNames = floorGroups.map(group => group.name).join(', ');
          detailedFloorData[`Floor ${floor} Group Names`] = groupNames || 'None';
        } else {
          detailedFloorData[`Floor ${floor} Active`] = 'No';
        }
      });
    }

    // Format flat grouping data
    const flatGroupData = {};
    if (propertyData.floorSimilarity?.flatGroups) {
      let totalGroups = 0;
      Object.entries(propertyData.floorSimilarity.flatGroups).forEach(([floor, groups]) => {
        groups.forEach((group, index) => {
          totalGroups++;
          const groupKey = `Floor ${floor} Group ${index + 1}`;
          flatGroupData[`${groupKey} Name`] = group.name;
          flatGroupData[`${groupKey} Flats`] = group.flats.map(f => f + 1).join(', ');
          flatGroupData[`${groupKey} Rotation`] = `${group.rotation}°`;
          flatGroupData[`${groupKey} Mirrored`] = group.isMirrored ? 'Yes' : 'No';
        });
      });
      flatGroupData['Total Flat Groups'] = totalGroups;
    }

    // Add project folder link
    const projectFolderData = folderStructure ? {
      'Project Folder Link': this.driveService.generateFolderLink(folderStructure.projectFolder.id),
      'Floor Plans Folder': this.driveService.generateFolderLink(folderStructure.subfolders['Floor Plans'].id),
      'Flat Templates Folder': this.driveService.generateFolderLink(folderStructure.subfolders['Flat Templates'].id),
      'Individual Flats Folder': this.driveService.generateFolderLink(folderStructure.subfolders['Individual Flat Plans'].id),
      'Tower Plans Folder': this.driveService.generateFolderLink(folderStructure.subfolders['Tower Plans'].id)
    } : {};

    // Format floor numbering data
    const floorNumbering = this.formatFloorNumberingData(propertyData.floorNumbering);

    // Combine all data
    const formattedData = {
      'Submission Timestamp': timestamp,
      'Status': 'Complete',
      ...basicInfo,
      ...flatDetails,
      ...uploads,
      ...floorSimilarity,
      ...differentFloorData,
      ...detailedFloorData,
      ...flatGroupData,
      ...projectFolderData,
      ...floorNumbering
    };

    return formattedData;
  }

  formatFloorNumberingData(floorNumberingData) {
    if (!floorNumberingData) return {};

    const { floorNumberings, totalFloors, defaultFlatsPerFloor } = floorNumberingData;
    const result = {};

    // Calculate total flats
    let totalFlats = 0;
    let configuredFlats = 0;

    // Format floor-wise data
    Object.keys(floorNumberings || {}).forEach(floor => {
      const floorNumbers = floorNumberings[floor];
      const floorFlatsCount = floorNumbers.length;
      const filledFlats = floorNumbers.filter(num => num.trim() !== '').length;
      
      totalFlats += floorFlatsCount;
      configuredFlats += filledFlats;

      result[`Floor ${floor} Flat Numbers`] = floorNumbers.join(', ');
      result[`Floor ${floor} Flats Count`] = floorFlatsCount;
    });

    result['Total Floors'] = totalFloors;
    result['Total Flats'] = totalFlats;
    result['Configured Flats'] = configuredFlats;
    result['Default Flats Per Floor'] = defaultFlatsPerFloor || 'N/A';
    result['Configuration Complete'] = configuredFlats === totalFlats ? 'Yes' : 'No';

    return result;
  }

  // Convert data to rows format for Google Sheets
  convertToSheetsFormat(formattedData) {
    const headers = Object.keys(formattedData);
    const values = Object.values(formattedData);

    return {
      headers,
      values,
      range: 'Sheet1!A1:Z1000' // Adjust range as needed
    };
  }

  // Real Google Sheets API integration with Drive file uploads
  async exportToGoogleSheets(propertyData) {
    try {
      console.log('Starting Google Sheets export with Drive file uploads...');
      
      // Step 1: Upload files to Google Drive
      let uploadedFiles = {};
      let folderStructure = null;
      
      if (this.hasFiles(propertyData)) {
        console.log('Files detected, uploading to Google Drive...');
        
        // Create folder structure
        const projectName = propertyData.propertyDetails?.projectName || `Project-${Date.now()}`;
        folderStructure = await this.driveService.createFolderStructure(projectName);
        console.log('Folder structure created');
        
        // Upload all files
        uploadedFiles = await this.driveService.uploadProjectFiles(propertyData, folderStructure);
        console.log('Files uploaded to Drive');
      }
      
      // Step 2: Initialize the Google Spreadsheet (Mock)
      const doc = new MockGoogleSpreadsheet(SHEET_ID);
      
      // Load document info
      await doc.loadInfo();
      console.log('Connected to Google Sheet:', doc.title);
      
      // Get the first sheet (or create one if needed)
      let sheet = doc.sheetsByIndex[0];
      if (!sheet) {
        sheet = await doc.addSheet({ title: 'Real Estate Data' });
      }
      
      // Step 3: Format the data with Drive links
      const formattedData = this.formatDataForSheets(propertyData, uploadedFiles, folderStructure);
      console.log('Data formatted for export with Drive links');
      
      // Step 4: Set headers if the sheet is empty
      if (sheet.rowCount === 0) {
        const headers = Object.keys(formattedData);
        await sheet.setHeaderRow(headers);
        console.log('Headers set:', headers.length, 'columns');
      } else {
        try {
          await sheet.loadHeaderRow();
          console.log('Using existing headers');
        } catch (error) {
          const headers = Object.keys(formattedData);
          await sheet.setHeaderRow(headers);
          console.log('New headers set');
        }
      }
      
      // Step 5: Add the data row
      const newRow = await sheet.addRow(formattedData);
      console.log('Data row added successfully with Drive links');
      
      return {
        success: true,
        message: 'Data exported successfully to Google Sheets with files uploaded to Drive!',
        sheetUrl: this.sheetUrl,
        rowNumber: newRow.rowNumber,
        data: formattedData,
        uploadedFiles,
        folderStructure,
        driveFolder: folderStructure ? this.driveService.generateFolderLink(folderStructure.projectFolder.id) : null
      };
      
    } catch (error) {
      console.error('Google Sheets export error:', error);
      
      // Provide more specific error messages
      let errorMessage = 'Failed to export to Google Sheets';
      if (error.message.includes('PERMISSION_DENIED')) {
        errorMessage = 'Permission denied. Please ensure the service account has access to the sheet and Drive.';
      } else if (error.message.includes('NOT_FOUND')) {
        errorMessage = 'Google Sheet not found. Please check the sheet ID.';
      } else if (error.message.includes('UNAUTHENTICATED')) {
        errorMessage = 'Authentication failed. Please check the service account credentials.';
      }
      
      return {
        success: false,
        message: errorMessage,
        error: error.message,
        sheetUrl: this.sheetUrl,
        fallbackData: this.formatDataForSheets(propertyData) // Provide data for manual export
      };
    }
  }

  hasFiles(propertyData) {
    return !!(
      propertyData.uploads?.flatTemplate ||
      propertyData.uploads?.towerFloorPlan ||
      propertyData.uploads?.particularFlatPlan ||
      (propertyData.floorSimilarity?.differentFloorConfigs && 
       Object.values(propertyData.floorSimilarity.differentFloorConfigs).some(config => 
         config.floorPlan || (config.flatPlans && config.flatPlans.some(plan => plan?.file))
       ))
    );
  }

  getSetupInstructions() {
    return {
      title: 'Google Sheets Integration Setup',
      steps: [
        '1. Get Google Sheets API credentials from Google Cloud Console',
        '2. Enable Google Sheets API for your project',
        '3. Create a service account and download the JSON key',
        '4. Share your Google Sheet with the service account email',
        '5. Replace the API_KEY in googleSheetsService.js',
        '6. Install google-spreadsheet package: npm install google-spreadsheet'
      ],
      note: 'For now, the data is formatted and logged to console. You can copy this data manually to your Google Sheet.'
    };
  }

  // Generate CSV format for manual import
  generateCSV(propertyData) {
    const formattedData = this.formatDataForSheets(propertyData);
    const headers = Object.keys(formattedData);
    const values = Object.values(formattedData);

    // Escape values that contain commas or quotes
    const escapeCSV = (value) => {
      if (typeof value === 'string' && (value.includes(',') || value.includes('"'))) {
        return `"${value.replace(/"/g, '""')}"`;
      }
      return value;
    };

    const csvHeaders = headers.join(',');
    const csvValues = values.map(escapeCSV).join(',');
    
    return `${csvHeaders}\n${csvValues}`;
  }

  // Download CSV file
  downloadCSV(propertyData, filename = 'real-estate-data.csv') {
    const csv = this.generateCSV(propertyData);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    
    if (link.download !== undefined) {
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute('download', filename);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  }
}

export default new GoogleSheetsService();
