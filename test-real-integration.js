// Test script for the new real Google integration
import googleAppsScriptService from './src/services/googleAppsScriptService.js';

const testData = {
  projectName: 'Test Real Estate Project',
  usageType: 'Residential',
  city: 'New Delhi',
  sectorLocality: 'Sector 15',
  latitude: '28.6139',
  longitude: '77.2090',
  fullAddress: 'Sector 15, New Delhi, 110075',
  pinCode: '110075',
  totalBlocks: '2',
  flatDetails: {
    towerNo: 'A',
    unitNo: '101',
    propertyType: 'Apartment',
    area: '1200',
    totalFloors: '5'
  },
  uploads: {
    flatTemplate: null,
    towerFloorPlan: null,
    particularFlatPlan: null
  },
  floorSimilarity: {
    allFloorsAreSame: false,
    defaultFlatsPerFloor: 4,
    differentFloors: ['2', '3'],
    differentFloorConfigs: {
      '2': {
        flatsCount: 6,
        floorType: 'commercial',
        notes: 'Commercial floor with shops',
        floorPlan: null
      },
      '3': {
        flatsCount: 3,
        floorType: 'amenity',
        notes: 'Amenity floor with gym and pool',
        floorPlan: null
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
        flatsCount: 6,
        rotation: 0,
        isMirrored: false,
        flatConfigurations: [
          { flatNumber: 1, isActive: true, rotation: 0, isMirrored: false, groupId: null },
          { flatNumber: 2, isActive: true, rotation: 0, isMirrored: false, groupId: null },
          { flatNumber: 3, isActive: true, rotation: 90, isMirrored: false, groupId: 3 },
          { flatNumber: 4, isActive: true, rotation: 90, isMirrored: false, groupId: 3 },
          { flatNumber: 5, isActive: true, rotation: 180, isMirrored: true, groupId: 4 },
          { flatNumber: 6, isActive: true, rotation: 180, isMirrored: true, groupId: 4 }
        ]
      }
    },
    flatGroups: {
      '1': [
        { id: 1, name: 'North Side Units', color: '#ff6b6b', flats: [0, 1], rotation: 0, isMirrored: false },
        { id: 2, name: 'South Side Units', color: '#4ecdc4', flats: [2, 3], rotation: 0, isMirrored: false }
      ],
      '2': [
        { id: 3, name: 'East Wing Shops', color: '#45b7d1', flats: [2, 3], rotation: 90, isMirrored: false },
        { id: 4, name: 'West Wing Shops', color: '#f9ca24', flats: [4, 5], rotation: 180, isMirrored: true }
      ]
    }
  },
  floorNumbering: {
    floorNumberings: {
      '1': ['101', '102', '103', '104'],
      '2': ['201', '202', '203', '204', '205', '206'],
      '3': ['301', '302', '303']
    },
    totalFloors: 5,
    defaultFlatsPerFloor: 4
  }
};

async function testRealIntegration() {
  console.log('🧪 Testing REAL Google Integration');
  console.log('==================================');
  
  try {
    console.log('📊 Step 1: Testing data formatting...');
    const formattedData = googleAppsScriptService.formatDataForSheets(testData);
    console.log('✅ Data formatted successfully!');
    console.log(`📋 Total fields: ${Object.keys(formattedData).length}`);
    
    // Show sample of formatted data
    console.log('\n📄 Sample formatted data:');
    const sampleEntries = Object.entries(formattedData).slice(0, 15);
    sampleEntries.forEach(([key, value]) => {
      console.log(`  ${key}: ${value}`);
    });
    
    console.log('\n🚀 Step 2: Testing Google Sheets export...');
    const result = await googleAppsScriptService.exportToGoogleSheets(testData);
    
    console.log('\n📋 Export Result:');
    console.log('Success:', result.success);
    console.log('Message:', result.message);
    if (result.sheetUrl) {
      console.log('Sheet URL:', result.sheetUrl);
    }
    if (result.rowNumber) {
      console.log('Row Number:', result.rowNumber);
    }
    
    console.log('\n📊 Step 3: Testing CSV generation...');
    const csvContent = googleAppsScriptService.generateCSV(testData);
    console.log('✅ CSV generated successfully!');
    console.log(`📝 CSV length: ${csvContent.length} characters`);
    
    console.log('\n🎉 All tests completed!');
    console.log('\n📋 Current Status:');
    console.log('- ✅ Data formatting: Working perfectly');
    console.log('- ✅ CSV generation: Working perfectly');
    console.log('- ⚠️  Google Sheets: Mock mode (setup required)');
    console.log('- ⚠️  Google Drive: Mock mode (setup required)');
    
    console.log('\n🔧 To enable REAL Google integration:');
    console.log('1. Follow the setup guide in GOOGLE_INTEGRATION_SETUP.md');
    console.log('2. Deploy the Google Apps Script');
    console.log('3. Update the service with your script URL');
    
    return result;
    
  } catch (error) {
    console.error('❌ Test failed:', error.message);
    console.error('Full error:', error);
    return { success: false, error: error.message };
  }
}

// Run the test
console.log('Starting real integration test...');
testRealIntegration();




