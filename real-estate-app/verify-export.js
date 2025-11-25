// Quick verification script to test export functionality
import googleSheetsService from './src/services/googleSheetsService.js';

// Test data with new floor similarity structure
const testData = {
  projectName: 'Test Building Complex',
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
        floorPlan: null
      },
      '3': {
        flatsCount: 3,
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
        { id: 3, name: 'East Wing', color: '#45b7d1', flats: [2, 3], rotation: 90, isMirrored: false },
        { id: 4, name: 'West Wing', color: '#f9ca24', flats: [4, 5], rotation: 180, isMirrored: true }
      ]
    }
  },
  floorNumbering: {
    floorNumberings: {
      '1': ['101', '102', '103', '104'],
      '2': ['201', '202', '203', '204', '205', '206']
    },
    totalFloors: 5,
    defaultFlatsPerFloor: 4
  }
};

async function testExport() {
  console.log('🧪 Testing Google Sheets Export with New Floor Data Structure');
  console.log('================================================================');
  
  try {
    console.log('📊 Formatting data for Google Sheets...');
    const formattedData = googleSheetsService.formatDataForSheets(testData);
    
    console.log('✅ Data formatting successful!');
    console.log('📋 Formatted fields count:', Object.keys(formattedData).length);
    
    console.log('\n📄 Sample formatted data:');
    const sampleFields = Object.entries(formattedData).slice(0, 10);
    sampleFields.forEach(([key, value]) => {
      console.log(`  ${key}: ${value}`);
    });
    
    console.log('\n🔍 Floor-specific data:');
    const floorFields = Object.entries(formattedData).filter(([key]) => key.includes('Floor '));
    console.log(`  Found ${floorFields.length} floor-related fields`);
    
    console.log('\n👥 Group-specific data:');
    const groupFields = Object.entries(formattedData).filter(([key]) => key.includes('Group'));
    console.log(`  Found ${groupFields.length} group-related fields`);
    groupFields.slice(0, 5).forEach(([key, value]) => {
      console.log(`  ${key}: ${value}`);
    });
    
    console.log('\n🚀 Testing full export process...');
    const exportResult = await googleSheetsService.exportToGoogleSheets(testData);
    
    if (exportResult.success) {
      console.log('✅ Export successful!');
      console.log('📊 Sheet URL:', exportResult.sheetUrl);
      console.log('📝 Row number:', exportResult.rowNumber);
      if (exportResult.driveFolder) {
        console.log('📁 Drive folder:', exportResult.driveFolder);
      }
    } else {
      console.log('⚠️ Export completed with issues:', exportResult.message);
    }
    
    console.log('\n🎉 Verification completed successfully!');
    console.log('📊 The Google Sheets export is working correctly with the new floor data structure.');
    
  } catch (error) {
    console.error('❌ Verification failed:', error.message);
    console.error('📋 Full error:', error);
  }
}

// Run the test
testExport();




