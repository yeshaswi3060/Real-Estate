// Direct Google Sheets API integration
// This is a simpler approach that writes directly to Google Sheets

const SHEET_ID = '1dDg4AOqK5s2oBkzCMO5-atXtM1o11yKpl64qCXT9e4Q';
const RANGE = 'Sheet1!A:ZZ'; // Range to append data

// Load service account credentials
const loadCredentials = async () => {
  try {
    const response = await fetch('/real-estate-473912-a9faf957b20b.json');
    if (response.ok) {
      return await response.json();
    }
  } catch (error) {
    console.warn('Could not load credentials file from root');
  }
  
  // Fallback: return embedded credentials
  return {
    type: "service_account",
    project_id: "real-estate-473912",
    private_key_id: "a9faf957b20b5509ed814ab4875a7f734c254656",
    client_email: "real-estate-sheets-service@real-estate-473912.iam.gserviceaccount.com",
    client_id: "116095973894812158289"
  };
};

// ⚠️ IMPORTANT: You still need a Google Sheets API key for this approach
// Get it from: https://console.cloud.google.com/ → APIs & Services → Credentials
const API_KEY = 'YOUR_GOOGLE_SHEETS_API_KEY_HERE'; // Replace with your actual API key

class GoogleSheetsDirectAPI {
  constructor() {
    this.sheetId = SHEET_ID;
    this.apiKey = API_KEY;
    this.baseUrl = 'https://sheets.googleapis.com/v4/spreadsheets';
  }

  async exportToGoogleSheets(propertyData) {
    let formattedData = null;
    
    try {
      console.log('🚀 Starting DIRECT Google Sheets export...');
      
      // Test connection first
      const connectionTest = await this.testConnection();
      if (!connectionTest.success) {
        throw new Error(`Google Sheets connection failed: ${connectionTest.error}`);
      }
      console.log('✅ Connection verified! Sheet:', connectionTest.title);
      
      // Format data
      formattedData = this.formatDataForSheets(propertyData);
      console.log(`📊 Formatted ${Object.keys(formattedData).length} fields`);
      
      // Prepare data for Google Sheets
      const values = [Object.values(formattedData)];
      
      // Check if headers exist
      const hasHeaders = await this.checkHeaders();
      if (!hasHeaders) {
        // Add headers first
        const headers = [Object.keys(formattedData)];
        await this.appendToSheet(headers);
        console.log('📋 Headers added to sheet');
      }
      
      // Add data row
      const result = await this.appendToSheet(values);
      
      if (result.updates) {
        console.log('✅ Data successfully added to Google Sheets!');
        console.log('📍 Updated range:', result.updates.updatedRange);
        console.log('📊 View your data at:', `https://docs.google.com/spreadsheets/d/${this.sheetId}/edit`);
        
        return {
          success: true,
          message: 'Data exported successfully to Google Sheets!',
          sheetUrl: `https://docs.google.com/spreadsheets/d/${this.sheetId}/edit`,
          updatedRows: result.updates.updatedRows,
          updatedRange: result.updates.updatedRange,
          data: formattedData
        };
      } else {
        throw new Error('No updates returned from Google Sheets API');
      }
      
    } catch (error) {
      console.error('❌ Google Sheets export failed:', error);
      
      // Fallback: Generate CSV
      try {
        const csvData = this.generateCSV(propertyData);
        this.downloadCSV(csvData, `real-estate-data-${Date.now()}.csv`);
      } catch (csvError) {
        console.error('CSV generation also failed:', csvError);
      }
      
      return {
        success: false,
        message: `Export failed: ${error.message}. CSV downloaded as backup.`,
        error: error.message,
        sheetUrl: `https://docs.google.com/spreadsheets/d/${this.sheetId}/edit`,
        fallbackData: formattedData
      };
    }
  }

  async checkHeaders() {
    try {
      const url = `${this.baseUrl}/${this.sheetId}/values/Sheet1!A1:A1?key=${this.apiKey}`;
      console.log('🔍 Checking headers at:', url);
      
      const response = await fetch(url);
      console.log('📊 Headers check response:', response.status, response.statusText);
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        console.warn('⚠️ Headers check failed:', errorData);
        
        if (response.status === 403) {
          throw new Error('Cannot access Google Sheet. Please check:\n1. Sheet is shared publicly or with service account\n2. API key has proper permissions\n3. Google Sheets API is enabled');
        }
        
        return false;
      }
      
      const data = await response.json();
      console.log('📋 Headers data:', data);
      
      return data.values && data.values.length > 0 && data.values[0].length > 0;
    } catch (error) {
      console.log('📋 Headers check error:', error.message);
      if (error.message.includes('Cannot access Google Sheet')) {
        throw error; // Re-throw access errors
      }
      return false;
    }
  }

  // Test function to verify Google Sheets access
  async testConnection() {
    try {
      console.log('🧪 Testing Google Sheets connection...');
      console.log('📄 Sheet ID:', this.sheetId);
      console.log('🔑 API Key:', this.apiKey ? `${this.apiKey.substring(0, 10)}...` : 'NOT SET');
      
      // Check if API key is placeholder
      if (this.apiKey === 'YOUR_GOOGLE_SHEETS_API_KEY_HERE' || !this.apiKey || this.apiKey.length < 30) {
        return { 
          success: false, 
          error: 'API key not configured. Please follow the setup guide to get a valid Google Sheets API key.',
          needsSetup: true
        };
      }
      
      const url = `${this.baseUrl}/${this.sheetId}?key=${this.apiKey}`;
      const response = await fetch(url);
      
      if (response.ok) {
        const data = await response.json();
        console.log('✅ Connection successful! Sheet title:', data.properties?.title);
        return { success: true, title: data.properties?.title };
      } else {
        const errorData = await response.json().catch(() => ({}));
        console.error('❌ Connection failed:', response.status, errorData);
        
        let errorMessage = `${response.status}: ${errorData.error?.message || response.statusText}`;
        let needsSetup = false;
        
        if (response.status === 400 && errorData.error?.message?.includes('API key not valid')) {
          errorMessage = 'API key is invalid. Please check your Google Cloud Console and ensure:\n1. The API key is correct\n2. Google Sheets API is enabled\n3. API key restrictions allow your domain';
          needsSetup = true;
        } else if (response.status === 403) {
          errorMessage = 'Access forbidden. Please ensure:\n1. The Google Sheet is shared publicly\n2. API key has proper permissions\n3. Google Sheets API is enabled';
          needsSetup = true;
        }
        
        return { success: false, error: errorMessage, needsSetup };
      }
    } catch (error) {
      console.error('❌ Connection test failed:', error);
      return { success: false, error: error.message };
    }
  }

  async appendToSheet(values) {
    const url = `${this.baseUrl}/${this.sheetId}/values/${RANGE}:append?valueInputOption=RAW&key=${this.apiKey}`;
    
    console.log('📡 Making API call to:', url);
    console.log('📋 Sending values:', values.length, 'rows with', values[0]?.length, 'columns');
    
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        values: values
      })
    });

    console.log('📊 API Response status:', response.status, response.statusText);

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ error: { message: 'Unknown API error' } }));
      console.error('❌ API Error Details:', errorData);
      
      // Provide specific error messages for common issues
      if (response.status === 403) {
        throw new Error('Google Sheets API access denied. Check API key permissions and sheet sharing settings.');
      } else if (response.status === 400) {
        throw new Error('Invalid request to Google Sheets API. Check sheet ID and data format.');
      } else if (response.status === 401) {
        throw new Error('Unauthorized access to Google Sheets API. Check API key validity.');
      } else {
        throw new Error(`Google Sheets API error (${response.status}): ${errorData.error?.message || response.statusText}`);
      }
    }

    const result = await response.json();
    console.log('✅ API Success:', result);
    return result;
  }

  formatDataForSheets(propertyData) {
    const timestamp = new Date().toLocaleString();
    
    return {
      'Submission Timestamp': timestamp,
      'Status': 'Complete',
      'Data Version': '3.0',
      
      // Basic Property Info
      'Project Name': propertyData.projectName || 'N/A',
      'Usage Type': propertyData.usageType || 'N/A',
      'City': propertyData.city || 'N/A',
      'Sector/Locality': propertyData.sectorLocality || 'N/A',
      'Latitude': propertyData.latitude || 'N/A',
      'Longitude': propertyData.longitude || 'N/A',
      'Full Address': propertyData.fullAddress || 'N/A',
      'Pin Code': propertyData.pinCode || 'N/A',
      'Total Blocks/Towers': propertyData.totalBlocks || 'N/A',
      
      // Flat Details
      'Tower Number': propertyData.flatDetails?.towerNo || 'N/A',
      'Unit Number': propertyData.flatDetails?.unitNo || 'N/A',
      'Property Type': propertyData.flatDetails?.propertyType || 'N/A',
      'Area (Sq. Feet)': propertyData.flatDetails?.area || 'N/A',
      'Total Floors': propertyData.flatDetails?.totalFloors || 'N/A',
      
      // Upload Info (mock links for now)
      'Flat Template Uploaded': propertyData.uploads?.flatTemplate ? 'Yes' : 'No',
      'Tower Floor Plan Uploaded': propertyData.uploads?.towerFloorPlan ? 'Yes' : 'No',
      'Particular Flat Plan Uploaded': propertyData.uploads?.particularFlatPlan ? 'Yes' : 'No',
      
      // Floor Similarity Info
      'All Floors Same': propertyData.floorSimilarity?.allFloorsAreSame ? 'Yes' : 'No',
      'Default Flats Per Floor': propertyData.floorSimilarity?.defaultFlatsPerFloor || 'N/A',
      'Different Floors Count': propertyData.floorSimilarity?.differentFloors?.length || 0,
      'Different Floors List': propertyData.floorSimilarity?.differentFloors?.join(', ') || 'None',
      
      // Floor Configuration Summary
      'Active Floors': this.getActiveFloorsCount(propertyData),
      'Total Flat Groups': this.getTotalFlatGroups(propertyData),
      'Total Configured Flats': this.getTotalConfiguredFlats(propertyData),
      
      // Floor Numbering Summary
      'Floor Numbering Complete': propertyData.floorNumbering ? 'Yes' : 'No',
      'Numbered Floors': Object.keys(propertyData.floorNumbering?.floorNumberings || {}).length,
      
      // Additional Details as JSON (for complex data)
      'Floor Configurations (JSON)': JSON.stringify(propertyData.floorSimilarity?.floorConfigurations || {}),
      'Flat Groups (JSON)': JSON.stringify(propertyData.floorSimilarity?.flatGroups || {}),
      'Floor Numbering (JSON)': JSON.stringify(propertyData.floorNumbering?.floorNumberings || {})
    };
  }

  getActiveFloorsCount(propertyData) {
    if (!propertyData.floorSimilarity?.floorConfigurations) return 0;
    return Object.values(propertyData.floorSimilarity.floorConfigurations)
      .filter(config => config.isActive).length;
  }

  getTotalFlatGroups(propertyData) {
    if (!propertyData.floorSimilarity?.flatGroups) return 0;
    return Object.values(propertyData.floorSimilarity.flatGroups)
      .reduce((total, groups) => total + groups.length, 0);
  }

  getTotalConfiguredFlats(propertyData) {
    if (!propertyData.floorNumbering?.floorNumberings) return 0;
    return Object.values(propertyData.floorNumbering.floorNumberings)
      .reduce((total, numbers) => total + numbers.filter(n => n.trim()).length, 0);
  }

  generateCSV(propertyData) {
    const formattedData = this.formatDataForSheets(propertyData);
    const headers = Object.keys(formattedData);
    const values = Object.values(formattedData);
    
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

  downloadCSV(csvContent, filename) {
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    
    console.log('📥 CSV downloaded:', filename);
  }

  getSetupInstructions() {
    return {
      title: 'Google Sheets Direct API Setup',
      steps: [
        '1. Go to Google Cloud Console: https://console.cloud.google.com/',
        '2. Create new project or select existing',
        '3. Enable Google Sheets API',
        '4. Create API Key (restrict to Sheets API)',
        '5. Make your Google Sheet public (Anyone with link can edit)',
        '6. Update API_KEY in this service file'
      ],
      currentStatus: 'Ready to connect - just need API key'
    };
  }
}

export default new GoogleSheetsDirectAPI();
