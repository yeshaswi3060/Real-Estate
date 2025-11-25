#!/usr/bin/env node

// Test script to verify Google Drive and Sheets integration
// This script tests the services without requiring a browser environment

const GoogleDriveService = require('./src/services/googleDriveService.js');
const googleSheetsService = require('./src/services/googleSheetsService.js');

async function testGoogleDriveService() {
  console.log('\n🚀 Testing Google Drive Service...');
  
  try {
    const driveService = new GoogleDriveService.default();
    
    // Test folder creation
    console.log('📁 Testing folder structure creation...');
    const folderStructure = await driveService.createFolderStructure('Test Project');
    console.log('✅ Folder structure created:', folderStructure.projectFolder.name);
    
    // Test file upload with mock file
    console.log('📄 Testing file upload...');
    const mockFile = {
      name: 'test-file.jpg',
      size: 1024,
      type: 'image/jpeg'
    };
    
    const uploadResult = await driveService.uploadFile(
      mockFile,
      'test-upload.jpg',
      folderStructure.subfolders['Floor Plans'].id,
      'Test file upload'
    );
    console.log('✅ File uploaded:', uploadResult.name);
    console.log('🔗 File link:', uploadResult.viewLink);
    
    return {
      success: true,
      folderStructure,
      uploadResult
    };
    
  } catch (error) {
    console.error('❌ Google Drive test failed:', error.message);
    return {
      success: false,
      error: error.message
    };
  }
}

async function testGoogleSheetsService() {
  console.log('\n📊 Testing Google Sheets Service...');
  
  try {
    // Create test property data
    const testData = {
      projectName: 'Integration Test Project',
      usageType: 'Residential',
      city: 'Test City',
      sectorLocality: 'Sector 1',
      latitude: '28.6139',
      longitude: '77.2090',
      fullAddress: 'Test Address, Test City, 110001',
      pinCode: '110001',
      totalBlocks: '2',
      flatDetails: {
        towerNo: 'A',
        unitNo: '101',
        propertyType: 'Apartment',
        area: '1200',
        totalFloors: '15'
      },
      uploads: {
        flatTemplate: null,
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
          '2': ['201', '202', '203', '204'],
          '3': ['301', '302', '303', '304']
        },
        totalFloors: 15,
        defaultFlatsPerFloor: 4
      }
    };
    
    // Test data formatting
    console.log('🔄 Testing data formatting...');
    const formattedData = googleSheetsService.default.formatDataForSheets(testData);
    console.log('✅ Data formatted successfully with', Object.keys(formattedData).length, 'fields');
    
    // Test export functionality
    console.log('📤 Testing export to Google Sheets...');
    const exportResult = await googleSheetsService.default.exportToGoogleSheets(testData);
    console.log('✅ Export completed:', exportResult.success ? 'Success' : 'Failed');
    console.log('📋 Message:', exportResult.message);
    
    if (exportResult.sheetUrl) {
      console.log('🔗 Sheet URL:', exportResult.sheetUrl);
    }
    
    return {
      success: exportResult.success,
      formattedData,
      exportResult
    };
    
  } catch (error) {
    console.error('❌ Google Sheets test failed:', error.message);
    return {
      success: false,
      error: error.message
    };
  }
}

async function runIntegrationTests() {
  console.log('🔧 Real Estate App - Google Integration Test Suite');
  console.log('==================================================');
  
  const results = {
    drive: await testGoogleDriveService(),
    sheets: await testGoogleSheetsService()
  };
  
  console.log('\n📋 Test Results Summary:');
  console.log('========================');
  console.log('Google Drive:', results.drive.success ? '✅ PASSED' : '❌ FAILED');
  console.log('Google Sheets:', results.sheets.success ? '✅ PASSED' : '❌ FAILED');
  
  if (results.drive.success && results.sheets.success) {
    console.log('\n🎉 All integration tests passed!');
    console.log('✅ Google Drive service is working correctly');
    console.log('✅ Google Sheets service is working correctly');
    console.log('✅ Data formatting and export functionality is operational');
    console.log('\n📝 Note: Services are running in mock mode for browser compatibility');
    console.log('   For production, implement server-side API calls with actual Google APIs');
  } else {
    console.log('\n⚠️  Some tests failed. Please check the error messages above.');
  }
  
  // Generate test report
  const report = {
    timestamp: new Date().toISOString(),
    testResults: results,
    summary: {
      totalTests: 2,
      passed: Object.values(results).filter(r => r.success).length,
      failed: Object.values(results).filter(r => !r.success).length
    }
  };
  
  // Write report to file
  const fs = require('fs');
  fs.writeFileSync(
    'integration-test-report.json',
    JSON.stringify(report, null, 2)
  );
  console.log('\n📄 Test report saved to: integration-test-report.json');
  
  return results;
}

// Run the tests
if (require.main === module) {
  runIntegrationTests()
    .then(results => {
      const allPassed = Object.values(results).every(r => r.success);
      process.exit(allPassed ? 0 : 1);
    })
    .catch(error => {
      console.error('❌ Test suite failed:', error);
      process.exit(1);
    });
}

module.exports = { testGoogleDriveService, testGoogleSheetsService, runIntegrationTests };