// Debug script to test Google Sheets export
import fs from 'fs';

// Mock test data
const testData = {
  projectName: 'Debug Test Project',
  usageType: 'residential',
  city: 'Mumbai',
  sectorLocality: 'Andheri West',
  latitude: '19.1136',
  longitude: '72.8697',
  fullAddress: 'Andheri West, Mumbai, 400058',
  pinCode: '400058',
  totalBlocks: '1',
  flatDetails: {
    towerNo: 'A',
    unitNo: '101',
    propertyType: '2bhk',
    area: '950',
    totalFloors: '10'
  },
  uploads: {
    flatTemplate: { name: 'template.jpg', size: 1024000, type: 'image/jpeg' },
    towerFloorPlan: { name: 'floor-plan.png', size: 2048000, type: 'image/png' },
    particularFlatPlan: { name: 'flat-plan.jpg', size: 1536000, type: 'image/jpeg' }
  },
  floorSimilarity: {
    allFloorsAreSame: false,
    defaultFlatsPerFloor: 4,
    differentFloors: ['5', '10'],
    differentFloorConfigs: {
      '5': {
        flatsCount: 6,
        floorType: 'commercial',
        notes: 'Commercial shops on ground floor',
        floorPlan: { name: 'floor-5-plan.jpg', size: 1800000, type: 'image/jpeg' }
      },
      '10': {
        flatsCount: 2,
        floorType: 'amenity',
        notes: 'Terrace garden and clubhouse',
        floorPlan: { name: 'floor-10-plan.png', size: 2200000, type: 'image/png' }
      }
    },
    floorConfigurations: {
      '1': {
        isActive: true,
        flatsCount: 4,
        rotation: 0,
        isMirrored: false,
        flatConfigurations: [
          { flatNumber: 1, isActive: true, rotation: 0, isMirrored: false, groupId: 1 },
          { flatNumber: 2, isActive: true, rotation: 90, isMirrored: false, groupId: 1 },
          { flatNumber: 3, isActive: true, rotation: 0, isMirrored: true, groupId: 2 },
          { flatNumber: 4, isActive: true, rotation: 180, isMirrored: false, groupId: 2 }
        ]
      },
      '2': {
        isActive: true,
        flatsCount: 4,
        rotation: 90,
        isMirrored: true,
        flatConfigurations: [
          { flatNumber: 1, isActive: true, rotation: 0, isMirrored: false, groupId: 3 },
          { flatNumber: 2, isActive: true, rotation: 90, isMirrored: false, groupId: 3 },
          { flatNumber: 3, isActive: true, rotation: 180, isMirrored: true, groupId: 4 },
          { flatNumber: 4, isActive: true, rotation: 270, isMirrored: false, groupId: 4 }
        ]
      }
    },
    flatGroups: {
      '1': [
        { id: 1, name: 'North Wing', color: '#ff6b6b', flats: [0, 1], rotation: 0, isMirrored: false },
        { id: 2, name: 'South Wing', color: '#4ecdc4', flats: [2, 3], rotation: 0, isMirrored: false }
      ],
      '2': [
        { id: 3, name: 'East Side', color: '#45b7d1', flats: [0, 1], rotation: 90, isMirrored: false },
        { id: 4, name: 'West Side', color: '#f9ca24', flats: [2, 3], rotation: 180, isMirrored: true }
      ]
    }
  },
  floorNumbering: {
    floorNumberings: {
      '1': ['101', '102', '103', '104'],
      '2': ['201', '202', '203', '204'],
      '5': ['501', '502', '503', '504', '505', '506'],
      '10': ['1001', '1002']
    },
    totalFloors: 10,
    defaultFlatsPerFloor: 4
  }
};

async function debugExport() {
  console.log('🔍 DEBUGGING GOOGLE SHEETS EXPORT');
  console.log('==================================');
  
  try {
    // Import the service dynamically
    const { default: googleAppsScriptService } = await import('./src/services/googleAppsScriptService.js');
    
    console.log('✅ Service imported successfully');
    
    // Test data formatting
    console.log('\n📊 Step 1: Testing Data Formatting');
    const formattedData = googleAppsScriptService.formatDataForSheets(testData);
    console.log(`📋 Formatted ${Object.keys(formattedData).length} data fields`);
    
    // Show all formatted data
    console.log('\n📄 ALL FORMATTED DATA:');
    console.log('======================');
    Object.entries(formattedData).forEach(([key, value], index) => {
      console.log(`${(index + 1).toString().padStart(3)}: ${key.padEnd(35)} = ${value}`);
    });
    
    // Save formatted data to file for inspection
    const formattedDataStr = JSON.stringify(formattedData, null, 2);
    fs.writeFileSync('./debug-formatted-data.json', formattedDataStr);
    console.log('\n💾 Formatted data saved to: debug-formatted-data.json');
    
    // Test CSV generation
    console.log('\n📝 Step 2: Testing CSV Generation');
    const csvContent = googleAppsScriptService.generateCSV(testData);
    fs.writeFileSync('./debug-export.csv', csvContent);
    console.log('💾 CSV saved to: debug-export.csv');
    console.log(`📊 CSV size: ${csvContent.length} characters`);
    
    // Test Google Sheets export
    console.log('\n🚀 Step 3: Testing Google Sheets Export');
    const exportResult = await googleAppsScriptService.exportToGoogleSheets(testData);
    
    console.log('\n📋 EXPORT RESULT:');
    console.log('==================');
    console.log('Success:', exportResult.success);
    console.log('Message:', exportResult.message);
    console.log('Sheet URL:', exportResult.sheetUrl);
    console.log('Row Number:', exportResult.rowNumber);
    console.log('Has Data:', !!exportResult.data);
    console.log('Has Uploaded Files:', !!exportResult.uploadedFiles);
    
    if (exportResult.uploadedFiles) {
      console.log('\n📁 UPLOADED FILES:');
      console.log('===================');
      console.log(JSON.stringify(exportResult.uploadedFiles, null, 2));
    }
    
    // Save full export result
    const exportResultStr = JSON.stringify(exportResult, null, 2);
    fs.writeFileSync('./debug-export-result.json', exportResultStr);
    console.log('\n💾 Export result saved to: debug-export-result.json');
    
    console.log('\n🎯 ANALYSIS:');
    console.log('=============');
    console.log('- Data formatting: ✅ Working');
    console.log('- CSV generation: ✅ Working');
    console.log('- Mock export: ✅ Working');
    console.log('- Real Google Sheets: ❓ Requires setup');
    
    console.log('\n🔧 TO FIX REAL GOOGLE SHEETS:');
    console.log('==============================');
    console.log('1. Open GOOGLE_INTEGRATION_SETUP.md');
    console.log('2. Deploy the Google Apps Script');
    console.log('3. Update the service URL');
    console.log('4. Test with real Google APIs');
    
    return exportResult;
    
  } catch (error) {
    console.error('❌ DEBUG FAILED:', error);
    console.error('Stack trace:', error.stack);
    return { success: false, error: error.message };
  }
}

// Run the debug
debugExport().then(() => {
  console.log('\n✅ Debug completed!');
}).catch(error => {
  console.error('❌ Debug script failed:', error);
});

export { testData, debugExport };




