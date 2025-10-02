# Google Sheets API Setup Guide

## ⚠️ Current Issue: API Key Invalid

You're getting the error: `400: API key not valid. Please pass a valid API key.`

This means the current API key in your code is either:
1. Invalid/expired
2. Has incorrect restrictions
3. Doesn't have proper permissions
4. The Google Sheets API isn't enabled

## 🔧 How to Fix This

### Step 1: Get a Valid Google Sheets API Key

1. **Go to Google Cloud Console**
   - Visit: https://console.cloud.google.com/
   - Sign in with your Google account

2. **Create or Select a Project**
   - If you don't have a project, create one
   - If you have one, select it from the dropdown

3. **Enable Google Sheets API**
   - Go to "APIs & Services" → "Library"
   - Search for "Google Sheets API"
   - Click on it and press "Enable"

4. **Create an API Key**
   - Go to "APIs & Services" → "Credentials"
   - Click "Create Credentials" → "API Key"
   - Copy the generated API key

5. **Configure API Key Restrictions (Recommended)**
   - Click on your API key to edit it
   - Under "API restrictions", select "Restrict key"
   - Choose "Google Sheets API" from the list
   - Under "Website restrictions" (if using from browser):
     - Select "HTTP referrers"
     - Add your domain (e.g., `localhost:*` for development)

### Step 2: Update Your Code

Replace the API key in `src/services/googleSheetsDirectAPI.js`:

```javascript
const API_KEY = 'YOUR_ACTUAL_API_KEY_HERE'; // Replace with the key from step 1
```

### Step 3: Make Your Google Sheet Accessible

1. **Open your Google Sheet**: https://docs.google.com/spreadsheets/d/1dDg4AOqK5s2oBkzCMO5-atXtM1o11yKpl64qCXT9e4Q/edit

2. **Share the Sheet**:
   - Click "Share" button (top right)
   - Under "General access", select "Anyone with the link"
   - Set permission to "Editor"
   - Click "Done"

### Step 4: Test the Connection

After updating the API key, the app will automatically test the connection and show you if it works.

## 🚨 Security Note

**For Production Use:**
- Never commit API keys to version control
- Use environment variables instead
- Consider using Service Account authentication for better security

## 🔍 Troubleshooting

If you still get errors:

1. **Check the API key format**: Should be ~39 characters starting with "AIza"
2. **Verify billing**: Some Google APIs require billing enabled
3. **Check quotas**: Make sure you haven't exceeded API limits
4. **Try regenerating**: Create a new API key if the old one doesn't work

## 📞 Need Help?

If you're still having issues:
1. Check the browser console for detailed error messages
2. Verify the Google Sheet ID is correct
3. Make sure the sheet has at least one tab named "Sheet1"

## 🎯 Quick Test

You can test your API key manually by visiting:
```
https://sheets.googleapis.com/v4/spreadsheets/1dDg4AOqK5s2oBkzCMO5-atXtM1o11yKpl64qCXT9e4Q?key=YOUR_API_KEY_HERE
```

Replace `YOUR_API_KEY_HERE` with your actual API key. If it works, you'll see sheet metadata.
