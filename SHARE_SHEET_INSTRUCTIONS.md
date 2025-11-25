# 🔑 IMPORTANT: Share Google Sheet with Service Account

## ⚠️ REQUIRED STEP - Sheet Sharing

Before the Google Sheets integration will work, you MUST share your Google Sheet with the service account:

### 📧 Service Account Email:
```
real-estate-sheets-service@real-estate-473912.iam.gserviceaccount.com
```

### 🔗 Your Google Sheet:
https://docs.google.com/spreadsheets/d/1dDg4AOqK5s2oBkzCMO5-atXtM1o11yKpl64qCXT9e4Q/edit

---

## 📋 Step-by-Step Instructions:

### 1. Open Your Google Sheet
Click this link: [Your Real Estate Data Sheet](https://docs.google.com/spreadsheets/d/1dDg4AOqK5s2oBkzCMO5-atXtM1o11yKpl64qCXT9e4Q/edit)

### 2. Click "Share" Button
- Look for the blue "Share" button in the top-right corner
- Click it to open the sharing dialog

### 3. Add Service Account Email
- In the "Add people and groups" field, paste:
  ```
  real-estate-sheets-service@real-estate-473912.iam.gserviceaccount.com
  ```

### 4. Set Permissions
- Make sure the permission is set to **"Editor"**
- This allows the service account to add data to your sheet

### 5. Send Invitation
- Click "Send" to share the sheet
- You may see a warning that this is a service account - that's normal!

### 6. Test the Integration
- Go back to your Real Estate app
- Complete the form and try exporting data
- The data should now appear in your Google Sheet!

---

## ✅ Verification

After sharing, you should see the service account email in your sheet's sharing settings. The integration will then work automatically when you export data from the Real Estate Management application.

## 🆘 Troubleshooting

If you still get permission errors:

1. **Double-check the email**: Make sure you copied the exact service account email
2. **Check permissions**: Ensure it's set to "Editor", not "Viewer"
3. **Wait a moment**: Sometimes it takes a minute for permissions to propagate
4. **Try again**: Refresh your Real Estate app and try exporting again

## 📞 Success Indicators

When working correctly, you'll see:
- ✅ "Connected to Google Sheet" in the browser console
- ✅ "Data row added successfully" message
- ✅ New row with your data in the Google Sheet
- ✅ Success page with link to view the sheet












