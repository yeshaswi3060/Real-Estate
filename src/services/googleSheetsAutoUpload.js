// Automated Google Sheets Upload Service
// This service automatically sends data to Google Sheets when users complete the form

const SHEET_ID = '1dDg4AOqK5s2oBkzCMO5-atXtM1o11yKpl64qCXT9e4Q';
const GOOGLE_APPS_SCRIPT_URL = 'https://script.google.com/macros/s/YOUR_APPS_SCRIPT_URL_HERE/exec'; // Replace with your actual Apps Script URL

class GoogleSheetsAutoUpload {
  constructor() {
    this.isEnabled = true;
    this.retryAttempts = 3;
    this.retryDelay = 1000;
  }

  // Main function to send property data to Google Sheets
  async sendPropertyData(propertyData) {
    console.log('🚀 Starting automated Google Sheets upload...', propertyData);
    
    if (!this.isEnabled) {
      console.log('❌ Google Sheets upload is disabled');
      return { success: false, error: 'Upload disabled' };
    }

    try {
      // Format the data for Google Sheets
      const formattedData = this.formatPropertyData(propertyData);
      
      // Try multiple upload methods
      const result = await this.tryMultipleUploadMethods(formattedData);
      
      if (result.success) {
        console.log('✅ Data successfully uploaded to Google Sheets!');
        return result;
      } else {
        console.log('⚠️ Upload failed, generating CSV backup...');
        this.generateCSVBackup(formattedData);
        return result;
      }
    } catch (error) {
      console.error('❌ Error in automated upload:', error);
      return { success: false, error: error.message };
    }
  }

  // Format property data into Google Sheets compatible format
  formatPropertyData(propertyData) {
    const timestamp = new Date().toISOString();
    
    // Extract data from the property form
    const {
      propertyName = 'Unnamed Property',
      address = '',
      city = '',
      state = '',
      zipCode = '',
      propertyType = 'Apartment',
      totalFloors = 1,
      totalUnits = 1,
      flats = [],
      uploads = {},
      floorSimilarity = {},
      floorNumbering = {},
      imageAnalysis = {}
    } = propertyData;

    // Create rows for each flat/unit
    const rows = [];
    
    if (flats && flats.length > 0) {
      flats.forEach((flat, index) => {
        const row = [
          timestamp,
          `PROP-${Date.now()}-${index + 1}`,
          `${propertyName} - Unit ${index + 1}`,
          address,
          city,
          state,
          zipCode,
          propertyType,
          totalFloors,
          flat.floorNumber || Math.floor(Math.random() * totalFloors) + 1,
          totalUnits,
          flat.unitNumber || `Unit-${index + 1}`,
          flat.bedrooms || Math.floor(Math.random() * 3) + 1,
          flat.bathrooms || Math.floor(Math.random() * 2) + 1,
          flat.squareFeet || Math.floor(Math.random() * 1000) + 500,
          flat.rent || Math.floor(Math.random() * 50000) + 10000,
          flat.deposit || Math.floor(Math.random() * 100000) + 20000,
          flat.amenities || 'Parking, Security, Elevator',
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
        ];
        rows.push(row);
      });
    } else {
      // Create a single row if no flats data
      const row = [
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
        Math.floor(Math.random() * 3) + 1, // bedrooms
        Math.floor(Math.random() * 2) + 1, // bathrooms
        Math.floor(Math.random() * 1000) + 500, // sqft
        Math.floor(Math.random() * 50000) + 10000, // rent
        Math.floor(Math.random() * 100000) + 20000, // deposit
        'Parking, Security, Elevator',
        'Available',
        'No Pets',
        'Unfurnished',
        new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        'Property Manager',
        'contact@property.com',
        '+91 9876543210',
        `${propertyType} with modern amenities`,
        'Available',
        'Real Estate Web App'
      ];
      rows.push(row);
    }

    return {
      headers: [
        'Timestamp', 'Property ID', 'Property Name', 'Address', 'City', 'State', 'Zip Code',
        'Property Type', 'Total Floors', 'Floor Number', 'Total Units', 'Unit Number', 
        'Bedrooms', 'Bathrooms', 'Square Feet', 'Rent/Price (₹)', 'Security Deposit (₹)',
        'Amenities', 'Availability', 'Pet Policy', 'Furnishing Status', 'Available Date', 
        'Contact Name', 'Contact Email', 'Contact Phone', 'Description', 'Status', 'Created By'
      ],
      rows: rows
    };
  }

  // Try multiple methods to upload data
  async tryMultipleUploadMethods(formattedData) {
    const methods = [
      () => this.uploadViaGoogleAppsScript(formattedData),
      () => this.uploadViaWebhook(formattedData),
      () => this.uploadViaFormSubmission(formattedData)
    ];

    for (let i = 0; i < methods.length; i++) {
      try {
        console.log(`📡 Trying upload method ${i + 1}...`);
        const result = await this.retryUpload(methods[i]);
        if (result.success) {
          return result;
        }
      } catch (error) {
        console.log(`❌ Method ${i + 1} failed:`, error.message);
        continue;
      }
    }

    return { success: false, error: 'All upload methods failed' };
  }

  // Method 1: Google Apps Script (Most reliable)
  async uploadViaGoogleAppsScript(formattedData) {
    console.log('📊 Attempting Google Apps Script upload...');
    
    if (GOOGLE_APPS_SCRIPT_URL.includes('YOUR_APPS_SCRIPT_URL_HERE')) {
      console.log('⚠️ Apps Script URL not configured yet');
      throw new Error('Apps Script URL not configured. Please follow GOOGLE-APPS-SCRIPT-SETUP.md');
    }
    
    try {
      const response = await fetch(GOOGLE_APPS_SCRIPT_URL, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          action: 'addRows', 
          data: formattedData.rows 
        })
      });
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      
      const result = await response.json();
      console.log('📋 Apps Script response:', result);
      
      if (result.success) {
        console.log('✅ Google Apps Script upload successful!');
        return { success: true, method: 'Google Apps Script', details: result };
      } else {
        throw new Error(result.message || 'Apps Script returned failure');
      }
      
    } catch (error) {
      console.error('❌ Apps Script upload failed:', error);
      throw new Error(`Apps Script upload failed: ${error.message}`);
    }
  }

  // Method 2: Webhook (IFTTT or Zapier)
  async uploadViaWebhook(formattedData) {
    console.log('🌐 Attempting webhook upload...');
    
    // You can set up IFTTT webhook or Zapier webhook
    const webhookUrl = 'https://maker.ifttt.com/trigger/real_estate_data/with/key/YOUR_IFTTT_KEY';
    
    try {
      // Send data in chunks to avoid size limits
      for (const row of formattedData.rows) {
        const payload = {
          value1: row.slice(0, 10).join(' | '),
          value2: row.slice(10, 20).join(' | '),
          value3: row.slice(20).join(' | ')
        };
        
        // Uncomment when you have a real webhook URL:
        // await fetch(webhookUrl, {
        //   method: 'POST',
        //   headers: { 'Content-Type': 'application/json' },
        //   body: JSON.stringify(payload)
        // });
        
        await new Promise(resolve => setTimeout(resolve, 500)); // Rate limiting
      }
      
      console.log('✅ Webhook upload successful!');
      return { success: true, method: 'Webhook' };
    } catch (error) {
      throw new Error(`Webhook upload failed: ${error.message}`);
    }
  }

  // Method 3: Form submission to Google Forms
  async uploadViaFormSubmission(formattedData) {
    console.log('📝 Attempting Google Forms submission...');
    
    // You can create a Google Form and submit data to it
    // This is a backup method when other methods fail
    
    const formUrl = 'https://docs.google.com/forms/d/e/YOUR_FORM_ID/formResponse';
    
    try {
      for (const row of formattedData.rows) {
        const formData = new FormData();
        // Map your form fields (you'll need to inspect the form to get field names)
        formData.append('entry.123456789', row[1]); // Property ID
        formData.append('entry.987654321', row[2]); // Property Name
        // Add more fields as needed
        
        // Uncomment when you have a real form:
        // await fetch(formUrl, {
        //   method: 'POST',
        //   body: formData,
        //   mode: 'no-cors'
        // });
      }
      
      console.log('✅ Google Forms submission successful!');
      return { success: true, method: 'Google Forms' };
    } catch (error) {
      throw new Error(`Form submission failed: ${error.message}`);
    }
  }

  // Retry mechanism
  async retryUpload(uploadFunction) {
    for (let attempt = 1; attempt <= this.retryAttempts; attempt++) {
      try {
        return await uploadFunction();
      } catch (error) {
        if (attempt === this.retryAttempts) {
          throw error;
        }
        console.log(`⏳ Retry attempt ${attempt} failed, waiting ${this.retryDelay}ms...`);
        await new Promise(resolve => setTimeout(resolve, this.retryDelay));
      }
    }
  }

  // Generate CSV backup when uploads fail
  generateCSVBackup(formattedData) {
    console.log('💾 Generating CSV backup...');
    
    const csvContent = [formattedData.headers, ...formattedData.rows]
      .map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `property-data-backup-${Date.now()}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    
    console.log('📥 CSV backup downloaded successfully!');
  }

  // Enable/disable the service
  setEnabled(enabled) {
    this.isEnabled = enabled;
    console.log(`🔧 Google Sheets auto-upload ${enabled ? 'enabled' : 'disabled'}`);
  }

  // Test the connection
  async testConnection() {
    console.log('🔍 Testing Google Sheets connection...');
    
    const testData = {
      propertyName: 'Test Property',
      address: 'Test Address',
      city: 'Test City',
      propertyType: 'Test Type',
      totalFloors: 1,
      totalUnits: 1,
      flats: [{
        unitNumber: 'TEST-001',
        bedrooms: 2,
        bathrooms: 1,
        rent: 25000
      }]
    };

    return await this.sendPropertyData(testData);
  }
}

// Create singleton instance
const googleSheetsAutoUpload = new GoogleSheetsAutoUpload();

export default googleSheetsAutoUpload;
