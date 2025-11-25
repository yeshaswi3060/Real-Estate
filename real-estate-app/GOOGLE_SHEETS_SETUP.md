# Google Sheets Integration Setup Guide

This guide will help you set up Google Sheets integration for your Real Estate Management application to automatically export data to your Google Sheet.

## 📋 Prerequisites

- Google Cloud Console account
- Google Sheets API access
- Your Google Sheet: [Real Estate Data Sheet](https://docs.google.com/spreadsheets/d/1dDg4AOqK5s2oBkzCMO5-atXtM1o11yKpl64qCXT9e4Q/edit?usp=sharing)

## 🚀 Quick Setup (Recommended)

### Step 1: Enable Google Sheets API

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select an existing one
3. Navigate to "APIs & Services" > "Library"
4. Search for "Google Sheets API" and enable it
5. Search for "Google Drive API" and enable it (needed for file access)

### Step 2: Create Service Account

1. Go to "APIs & Services" > "Credentials"
2. Click "Create Credentials" > "Service Account"
3. Fill in the service account details:
   - Name: `real-estate-sheets-service`
   - Description: `Service account for real estate data export`
4. Click "Create and Continue"
5. Skip role assignment for now (click "Continue")
6. Click "Done"

### Step 3: Generate API Key

1. Click on your newly created service account
2. Go to the "Keys" tab
3. Click "Add Key" > "Create New Key"
4. Choose "JSON" format
5. Download the JSON file (keep it secure!)

### Step 4: Share Google Sheet

1. Open your [Google Sheet](https://docs.google.com/spreadsheets/d/1dDg4AOqK5s2oBkzCMO5-atXtM1o11yKpl64qCXT9e4Q/edit?usp=sharing)
2. Click "Share" button
3. Add the service account email (found in the JSON file as `client_email`)
4. Give "Editor" permissions
5. Click "Send"

### Step 5: Install Dependencies

```bash
npm install google-spreadsheet googleapis
```

### Step 6: Update Configuration

1. Copy the downloaded JSON file to your project root as `google-credentials.json`
2. Add to your `.gitignore`:
   ```
   google-credentials.json
   .env
   ```
3. Create `.env` file:
   ```
   GOOGLE_SHEET_ID=1dDg4AOqK5s2oBkzCMO5-atXtM1o11yKpl64qCXT9e4Q
   GOOGLE_CREDENTIALS_PATH=./google-credentials.json
   ```

### Step 7: Update Service File

Replace the mock implementation in `src/services/googleSheetsService.js` with:

```javascript
import { GoogleSpreadsheet } from 'google-spreadsheet';
import { JWT } from 'google-auth-library';

const SHEET_ID = process.env.REACT_APP_GOOGLE_SHEET_ID || '1dDg4AOqK5s2oBkzCMO5-atXtM1o11yKpl64qCXT9e4Q';

// Load credentials (in production, use environment variables)
const serviceAccountAuth = new JWT({
  email: process.env.REACT_APP_GOOGLE_CLIENT_EMAIL,
  key: process.env.REACT_APP_GOOGLE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
  scopes: ['https://www.googleapis.com/auth/spreadsheets'],
});

class GoogleSheetsService {
  async exportToGoogleSheets(propertyData) {
    try {
      const doc = new GoogleSpreadsheet(SHEET_ID, serviceAccountAuth);
      await doc.loadInfo();
      
      const sheet = doc.sheetsByIndex[0]; // First sheet
      
      // Format data
      const formattedData = this.formatDataForSheets(propertyData);
      
      // Add headers if sheet is empty
      if (sheet.rowCount === 0) {
        await sheet.setHeaderRow(Object.keys(formattedData));
      }
      
      // Add data row
      await sheet.addRow(formattedData);
      
      return {
        success: true,
        message: 'Data exported successfully to Google Sheets',
        sheetUrl: `https://docs.google.com/spreadsheets/d/${SHEET_ID}/edit`
      };
    } catch (error) {
      console.error('Google Sheets export error:', error);
      return {
        success: false,
        message: 'Failed to export to Google Sheets',
        error: error.message
      };
    }
  }
}
```

## 🔧 Alternative Setup (Manual Export)

If you prefer not to set up the API immediately, the application provides:

1. **CSV Download**: Download data as CSV file for manual import
2. **Copy to Clipboard**: Copy formatted data to paste into sheets
3. **Formatted Preview**: View all collected data in organized format

## 📊 Data Structure

The application exports the following data structure to your Google Sheet:

### Basic Information
- Submission Timestamp
- Project Name
- Usage Type
- City
- Sector/Locality
- Latitude/Longitude
- Full Address
- Pin Code
- Total Blocks/Towers

### Flat Details
- Tower Number
- Unit Number
- Property Type
- Area (Sq. Feet)
- Total Floors

### Upload Status
- Flat Template Uploaded
- Tower Floor Plan Uploaded
- Particular Flat Plan Uploaded

### Floor Configuration
- All Floors Same (Yes/No)
- Different Floors (list)
- Default Flats Per Floor

### Floor Numbering
- Floor-wise flat numbers
- Floor-wise flat counts
- Total flats
- Configuration status

## 🔒 Security Best Practices

1. **Never commit credentials** to version control
2. **Use environment variables** for sensitive data
3. **Restrict API key permissions** to only necessary scopes
4. **Regularly rotate** service account keys
5. **Monitor API usage** in Google Cloud Console

## 🐛 Troubleshooting

### Common Issues

1. **"Permission denied" error**
   - Ensure service account email is added to sheet with Editor permissions
   - Check if Google Sheets API is enabled

2. **"Invalid credentials" error**
   - Verify JSON credentials file is correct
   - Check environment variables are set properly

3. **"Sheet not found" error**
   - Confirm SHEET_ID is correct
   - Ensure sheet is shared with service account

### Testing the Integration

1. Complete the real estate form
2. Check browser console for any errors
3. Verify data appears in your Google Sheet
4. Check formatting and completeness

## 📞 Support

If you encounter issues:

1. Check the browser console for error messages
2. Verify all setup steps are completed
3. Test with a simple Google Sheets example first
4. Review Google Cloud Console for API usage and errors

## 🎯 Next Steps

Once setup is complete:

1. Test the integration with sample data
2. Customize the data structure if needed
3. Set up automated backups
4. Consider adding data validation rules in Google Sheets
5. Create charts and dashboards in Google Sheets for data visualization

---

**Note**: The current implementation includes both the full API integration and fallback manual export options, ensuring your data is never lost regardless of setup complexity.











