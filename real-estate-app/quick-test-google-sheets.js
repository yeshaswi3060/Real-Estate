// Quick test script to send data to Google Sheets
// This creates a comprehensive test property and sends it to your Google Sheet

// Test property data that matches your app's structure
const testPropertyData = {
  // Property details
  propertyDetails: {
    projectName: "Test Project - Sunrise Heights",
    usageType: "Residential",
    city: "Mumbai", 
    sectorLocality: "Andheri West",
    latitude: "19.1334",
    longitude: "72.8267",
    fullAddress: "Test Address: Plot No. 123, Andheri West, Mumbai, Maharashtra 400053",
    pinCode: "400053",
    totalBlocks: "3"
  },
  
  // Flat details
  flatDetails: {
    towerNo: "A",
    unitNo: "101", 
    propertyType: "2BHK",
    area: "1200",
    totalFloors: "15"
  },
  
  // Upload status
  uploads: {
    flatTemplate: true,
    towerFloorPlan: true,
    particularFlatPlan: true
  },
  
  // Floor similarity data
  floorSimilarity: {
    allFloorsAreSame: false,
    defaultFlatsPerFloor: 4,
    differentFloors: [2, 7, 12],
    floorConfigurations: {
      "1": { isActive: true, flatsCount: 4, rotation: 0, isMirrored: false },
      "2": { isActive: true, flatsCount: 6, rotation: 90, isMirrored: true },
      "7": { isActive: true, flatsCount: 5, rotation: 45, isMirrored: false },
      "12": { isActive: true, flatsCount: 8, rotation: 180, isMirrored: true }
    },
    flatGroups: {
      "1": [
        { name: "East Wing", flats: [0, 1], rotation: 0, isMirrored: false },
        { name: "West Wing", flats: [2, 3], rotation: 180, isMirrored: true }
      ],
      "2": [
        { name: "Premium Corner", flats: [0, 1, 2], rotation: 90, isMirrored: true }
      ]
    }
  },
  
  // Floor numbering
  floorNumbering: {
    totalFloors: 15,
    defaultFlatsPerFloor: 4,
    floorNumberings: {
      "1": ["A101", "A102", "A103", "A104"],
      "2": ["A201", "A202", "A203", "A204", "A205", "A206"], 
      "7": ["A701", "A702", "A703", "A704", "A705"],
      "12": ["A1201", "A1202", "A1203", "A1204", "A1205", "A1206", "A1207", "A1208"],
      "15": ["A1501", "A1502", "A1503", "A1504"]
    }
  },
  
  // Floor plan analysis (simulated)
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
  
  // Test metadata
  _testInfo: {
    isTestData: true,
    testDescription: "Comprehensive test data for Google Sheets integration",
    generatedAt: new Date().toISOString(),
    testVersion: "1.0"
  }
};

// Function to send test data
async function sendTestData() {
  console.log('🚀 Starting Google Sheets test...');
  console.log('📊 Test data prepared with all features:');
  console.log('   ✅ Property details');
  console.log('   ✅ Flat configuration');
  console.log('   ✅ Floor similarity data');
  console.log('   ✅ Floor numbering');
  console.log('   ✅ Floor plan analysis');
  
  try {
    // Try different approaches
    const approaches = [
      { name: 'Service Account', service: 'googleSheetsServiceAccount' },
      { name: 'Direct API', service: 'googleSheetsDirectAPI' },
      { name: 'Apps Script', service: 'googleAppsScriptService' }
    ];
    
    for (const approach of approaches) {
      console.log(`\n🔧 Testing ${approach.name}...`);
      
      try {
        // Dynamic import based on service
        const { default: service } = await import(`./src/services/${approach.service}.js`);
        
        console.log(`📡 Sending data via ${approach.name}...`);
        const result = await service.exportToGoogleSheets(testPropertyData);
        
        if (result.success) {
          console.log(`✅ SUCCESS with ${approach.name}!`);
          console.log(`   Message: ${result.message}`);
          if (result.sheetUrl) {
            console.log(`   Sheet: ${result.sheetUrl}`);
          }
          if (result.serviceAccount) {
            console.log(`   Service Account: ${result.serviceAccount}`);
          }
          break; // Stop on first success
        } else {
          console.log(`❌ ${approach.name} failed: ${result.message || result.error}`);
        }
        
      } catch (error) {
        console.log(`❌ ${approach.name} error: ${error.message}`);
      }
    }
    
    console.log('\n📋 Test completed!');
    console.log('🔗 Check your Google Sheet: https://docs.google.com/spreadsheets/d/1dDg4AOqK5s2oBkzCMO5-atXtM1o11yKpl64qCXT9e4Q/edit');
    
  } catch (error) {
    console.error('❌ Critical error:', error.message);
  }
}

// Export for use in browser
if (typeof window !== 'undefined') {
  window.sendTestData = sendTestData;
  window.testPropertyData = testPropertyData;
}

// Run if this script is executed directly
if (typeof window === 'undefined') {
  sendTestData().catch(console.error);
}
