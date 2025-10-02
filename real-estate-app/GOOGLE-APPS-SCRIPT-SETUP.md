# 🚀 Google Apps Script Setup for Automated Data Upload

This guide will help you set up Google Apps Script to automatically receive data from your real estate web application and add it to your Google Sheet.

## ⚡ Quick Setup (5 minutes)

### Step 1: Create Google Apps Script
1. Go to [script.google.com](https://script.google.com/)
2. Click **"New project"**
3. Replace the default code with the code from `google-apps-script-auto.js`
4. Save the project (Ctrl+S) and give it a name like "Real Estate Data Handler"

### Step 2: Deploy as Web App
1. Click **"Deploy"** → **"New deployment"**
2. Choose **"Web app"** as the type
3. Set **"Execute as"**: Me
4. Set **"Who has access"**: Anyone
5. Click **"Deploy"**
6. **Copy the Web App URL** (it looks like: `https://script.google.com/macros/s/AKfycbx.../exec`)

### Step 3: Update Your Web App
1. Open `real-estate-app/src/services/googleSheetsAutoUpload.js`
2. Replace `YOUR_APPS_SCRIPT_URL_HERE` with your Web App URL
3. Save the file

### Step 4: Test the Connection
1. Run your real estate app
2. Complete the property form
3. Check if data appears in your Google Sheet!

## 🔧 Configuration Details

### Your Google Sheet
- **Sheet ID**: `1dDg4AOqK5s2oBkzCMO5-atXtM1o11yKpl64qCXT9e4Q`
- **Sheet Name**: `Sheet1` (change in script if different)
- **URL**: [Open Your Google Sheet](https://docs.google.com/spreadsheets/d/1dDg4AOqK5s2oBkzCMO5-atXtM1o11yKpl64qCXT9e4Q/edit)

### Data Format
The script will automatically create headers and format your data with:
- Timestamp
- Property ID (auto-generated)
- Property Name
- Address, City, State, Zip
- Property Type, Floors, Units
- Bedrooms, Bathrooms, Square Feet
- Rent/Price, Security Deposit
- Amenities, Availability, Pet Policy
- Contact Information
- Status and Creation Source

## 🧪 Testing

### Manual Test in Apps Script
1. In the Apps Script editor, click **"Run"** → **"manualTest"**
2. Check your Google Sheet for a test row
3. If successful, your setup is working!

### Web App Test
1. Visit your Web App URL directly
2. You should see: `{"success": true, "message": "Google Apps Script is running!"}`
3. This confirms the web app is accessible

## 🔒 Security & Permissions

### First Run Permissions
When you first run the script, Google will ask for permissions:
- ✅ **Allow** access to Google Sheets
- ✅ **Allow** external web requests
- ✅ **Allow** running as your account

### Web App Permissions
- The web app runs with your permissions
- Only you can modify the script
- Anyone with the URL can send data (this is intentional for your web app)

## 🐛 Troubleshooting

### Common Issues

#### 1. "Script function not found"
- **Solution**: Make sure you saved the script after pasting the code

#### 2. "Permission denied"
- **Solution**: Re-run the deployment and grant all requested permissions

#### 3. "Data not appearing in sheet"
- **Solution**: Check the Sheet ID and Sheet Name in the script match your actual sheet

#### 4. "Web app URL not working"
- **Solution**: Make sure you deployed as "Web app" and set access to "Anyone"

### Debug Steps
1. Check the **Execution transcript** in Apps Script for errors
2. Look at browser console for network errors
3. Verify the Web App URL is correct
4. Test the manual test function first

## 📊 Data Flow

```
Real Estate Web App → Google Apps Script → Your Google Sheet
```

1. User completes property form
2. App sends data to your Apps Script URL
3. Apps Script receives and validates data
4. Apps Script adds formatted rows to your Google Sheet
5. User sees success confirmation

## 🎯 Next Steps

### Enhance Your Setup
1. **Add email notifications** when new data arrives
2. **Create data validation** rules in your sheet
3. **Set up automated reports** from the sheet data
4. **Add backup sheets** for data redundancy

### Monitor Your Data
- Check your Google Sheet regularly
- Monitor the Apps Script execution logs
- Set up Google Sheets notifications for new data

## 💡 Pro Tips

1. **Keep the Web App URL secret** - only share with your web application
2. **Regular backups** - download your sheet data periodically
3. **Test after changes** - always test when you modify the script
4. **Monitor quotas** - Google Apps Script has daily execution limits

## 🆘 Need Help?

If you encounter issues:
1. Check the execution logs in Google Apps Script
2. Verify your sheet permissions
3. Test the manual function first
4. Check the browser console for errors

Your automated Google Sheets integration is now ready! 🎉
