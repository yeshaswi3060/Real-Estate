// Script to send comprehensive test data to Google Sheets
// This will test the Google Sheets integration with realistic real estate data

import googleSheetsManager from './src/services/googleSheetsManager.js';

// Comprehensive test property data
const testPropertyData = {
  // Basic property details
  propertyDetails: {
    projectName: "Sunrise Heights Mumbai",
    usageType: "Residential",
    city: "Mumbai",
    sectorLocality: "Andheri West",
    latitude: "19.1334",
    longitude: "72.8267",
    fullAddress: "Plot No. 123, Andheri West, Mumbai, Maharashtra 400053",
    pinCode: "400053",
    totalBlocks: "3",
    state: "Maharashtra",
    country: "India",
    propertyStatus: "Under Construction",
    developerName: "Sunrise Developers",
    contactPerson: "Rajesh Kumar",
    contactPhone: "+91 9876543210",
    contactEmail: "rajesh@sunrisedev.com",
    reraNumber: "P51700000123",
    possessionDate: "2025-12-31",
    launchDate: "2024-01-15",
    completionDate: "2025-10-31"
  },

  // Flat details
  flatDetails: {
    towerNo: "A",
    unitNo: "101",
    propertyType: "2BHK",
    area: "1200",
    totalFloors: "15"
  },

  // Upload information
  uploads: {
    flatTemplate: true,
    towerFloorPlan: true,
    particularFlatPlan: true
  },

  // Floor similarity configuration
  floorSimilarity: {
    allFloorsAreSame: false,
    defaultFlatsPerFloor: 4,
    differentFloors: [2, 7, 12],
    floorConfigurations: {
      "1": { isActive: true, flatsCount: 4, rotation: 0, isMirrored: false },
      "2": { isActive: true, flatsCount: 6, rotation: 90, isMirrored: true },
      "7": { isActive: true, flatsCount: 5, rotation: 45, isMirrored: false },
      "12": { isActive: true, flatsCount: 8, rotation: 180, isMirrored: true },
      "15": { isActive: true, flatsCount: 4, rotation: 0, isMirrored: false }
    },
    flatGroups: {
      "1": [
        { name: "East Wing", flats: [0, 1], rotation: 0, isMirrored: false },
        { name: "West Wing", flats: [2, 3], rotation: 180, isMirrored: true }
      ],
      "2": [
        { name: "Premium Corner", flats: [0, 1, 2], rotation: 90, isMirrored: true },
        { name: "Standard Units", flats: [3, 4, 5], rotation: 90, isMirrored: false }
      ],
      "7": [
        { name: "Garden View", flats: [0, 1, 2, 3, 4], rotation: 45, isMirrored: false }
      ]
    }
  },

  // Floor numbering data
  floorNumbering: {
    totalFloors: 15,
    defaultFlatsPerFloor: 4,
    floorNumberings: {
      "1": ["A101", "A102", "A103", "A104"],
      "2": ["A201", "A202", "A203", "A204", "A205", "A206"],
      "3": ["A301", "A302", "A303", "A304"],
      "4": ["A401", "A402", "A403", "A404"],
      "5": ["A501", "A502", "A503", "A504"],
      "6": ["A601", "A602", "A603", "A604"],
      "7": ["A701", "A702", "A703", "A704", "A705"],
      "8": ["A801", "A802", "A803", "A804"],
      "9": ["A901", "A902", "A903", "A904"],
      "10": ["A1001", "A1002", "A1003", "A1004"],
      "11": ["A1101", "A1102", "A1103", "A1104"],
      "12": ["A1201", "A1202", "A1203", "A1204", "A1205", "A1206", "A1207", "A1208"],
      "13": ["A1301", "A1302", "A1303", "A1304"],
      "14": ["A1401", "A1402", "A1403", "A1404"],
      "15": ["A1501", "A1502", "A1503", "A1504"]
    }
  },

  // Floor plan analysis data (simulated)
  floorPlanAnalysis: {
    imageUploaded: true,
    imageDimensions: { width: 1024, height: 768 },
    wallPoints: [
      { x: 100, y: 100 },
      { x: 900, y: 100 },
      { x: 900, y: 650 },
      { x: 100, y: 650 }
    ],
    wallPointsCount: 4,
    center: { x: 500, y: 375 },
    northDirection: { x: 500, y: 200 },
    analysisComplete: true,
    compass: {
      center: { x: 500, y: 375 },
      north: { x: 500, y: 200 },
      directionsVisible: true
    },
    timestamp: new Date().toISOString()
  },

  // Additional metadata
  _metadata: {
    testData: true,
    createdAt: new Date().toISOString(),
    version: "1.0",
    source: "Automated Test Script"
  }
};

// Multiple test scenarios
const testScenarios = [
  {
    name: "Luxury Residential Complex",
    data: {
      ...testPropertyData,
      propertyDetails: {
        ...testPropertyData.propertyDetails,
        projectName: "Ocean View Towers Chennai",
        city: "Chennai",
        sectorLocality: "OMR",
        propertyType: "Luxury Residential",
        totalBlocks: "1",
        developerName: "Ocean Developers",
        area: "2500"
      }
    }
  },
  {
    name: "Commercial Office Building",
    data: {
      ...testPropertyData,
      propertyDetails: {
        ...testPropertyData.propertyDetails,
        projectName: "Tech Park Plaza Bangalore",
        city: "Bangalore",
        sectorLocality: "Electronic City",
        usageType: "Commercial",
        propertyType: "Office Space",
        totalBlocks: "4",
        area: "5000"
      },
      flatDetails: {
        ...testPropertyData.flatDetails,
        propertyType: "Office",
        area: "5000",
        totalFloors: "30"
      }
    }
  },
  {
    name: "Budget Housing Project",
    data: {
      ...testPropertyData,
      propertyDetails: {
        ...testPropertyData.propertyDetails,
        projectName: "Green Valley Apartments Delhi",
        city: "Delhi",
        sectorLocality: "Sector 18, Noida",
        propertyType: "Affordable Housing",
        totalBlocks: "2"
      },
      flatDetails: {
        ...testPropertyData.flatDetails,
        propertyType: "1BHK",
        area: "800",
        totalFloors: "12"
      }
    }
  }
];

async function sendTestData() {
  console.log('🚀 Starting Google Sheets Test Data Submission...\n');
  
  let successCount = 0;
  let errorCount = 0;
  
  try {
    // Test different services
    const services = ['service-account', 'direct-api', 'apps-script'];
    
    for (let i = 0; i < testScenarios.length; i++) {
      const scenario = testScenarios[i];
      const service = services[i % services.length];
      
      console.log(`📊 Test ${i + 1}/${testScenarios.length}: ${scenario.name}`);
      console.log(`🔧 Using service: ${service}`);
      
      try {
        // Set the service
        googleSheetsManager.setService(service);
        
        // Add test identifier to the data
        const testData = {
          ...scenario.data,
          _testInfo: {
            testNumber: i + 1,
            testName: scenario.name,
            serviceUsed: service,
            timestamp: new Date().toISOString()
          }
        };
        
        // Send to Google Sheets
        const result = await googleSheetsManager.exportToGoogleSheets(testData);
        
        if (result.success) {
          console.log(`✅ SUCCESS: ${scenario.name}`);
          console.log(`   Service: ${result.serviceUsed || service}`);
          console.log(`   Message: ${result.message}`);
          if (result.sheetUrl) {
            console.log(`   Sheet URL: ${result.sheetUrl}`);
          }
          successCount++;
        } else {
          console.log(`❌ FAILED: ${scenario.name}`);
          console.log(`   Error: ${result.error || result.message}`);
          errorCount++;
        }
        
        console.log(''); // Empty line for readability
        
        // Add delay between requests to avoid rate limiting
        if (i < testScenarios.length - 1) {
          console.log('⏳ Waiting 2 seconds before next test...\n');
          await new Promise(resolve => setTimeout(resolve, 2000));
        }
        
      } catch (error) {
        console.log(`❌ ERROR: ${scenario.name}`);
        console.log(`   Exception: ${error.message}`);
        errorCount++;
      }
    }
    
    // Summary
    console.log('📈 TEST SUMMARY:');
    console.log('================');
    console.log(`✅ Successful submissions: ${successCount}`);
    console.log(`❌ Failed submissions: ${errorCount}`);
    console.log(`📊 Total tests: ${testScenarios.length}`);
    console.log(`📋 Success rate: ${Math.round((successCount / testScenarios.length) * 100)}%`);
    
    if (successCount > 0) {
      console.log('\n🎉 SUCCESS! Test data has been sent to your Google Sheet!');
      console.log('🔗 View your sheet: https://docs.google.com/spreadsheets/d/1dDg4AOqK5s2oBkzCMO5-atXtM1o11yKpl64qCXT9e4Q/edit');
    }
    
    if (errorCount > 0) {
      console.log('\n⚠️  Some tests failed. This might be due to:');
      console.log('   - API key not configured');
      console.log('   - Google Sheet not shared properly');
      console.log('   - Network connectivity issues');
      console.log('   - Service account permissions');
    }
    
  } catch (error) {
    console.error('❌ CRITICAL ERROR:', error.message);
    console.log('\n💡 Troubleshooting:');
    console.log('   1. Check your Google Sheets API configuration');
    console.log('   2. Verify service account credentials');
    console.log('   3. Ensure Google Sheet is accessible');
    console.log('   4. Check network connectivity');
  }
}

// Run the test
console.log('🏠 Real Estate Google Sheets Test Data Sender');
console.log('==============================================\n');
sendTestData().catch(console.error);
