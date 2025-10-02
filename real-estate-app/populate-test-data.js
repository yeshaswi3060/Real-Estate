// Script to populate Google Sheets with comprehensive test data
// This demonstrates all features of the Real Estate Management System

const testProjects = [
  {
    // Project 1: Complex residential with different floor configurations
    propertyDetails: {
      projectName: "Sunrise Heights",
      usageType: "Residential",
      city: "Mumbai",
      sectorLocality: "Andheri West",
      latitude: "19.1334",
      longitude: "72.8267",
      fullAddress: "Plot No. 123, Andheri West, Mumbai, Maharashtra",
      pinCode: "400053",
      totalBlocks: "3"
    },
    flatDetails: {
      towerNo: "A",
      unitNo: "101",
      propertyType: "2BHK",
      area: "1200",
      totalFloors: "15"
    },
    uploads: {
      flatTemplate: true,
      towerFloorPlan: true,
      particularFlatPlan: true
    },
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
          { name: "Group A", flats: [0, 1], rotation: 0, isMirrored: false },
          { name: "Group B", flats: [2, 3], rotation: 90, isMirrored: true }
        ],
        "2": [
          { name: "Premium Wing", flats: [0, 1, 2], rotation: 0, isMirrored: false }
        ]
      }
    },
    floorNumbering: {
      totalFloors: 15,
      defaultFlatsPerFloor: 4,
      floorNumberings: {
        "1": ["A101", "A102", "A103", "A104"],
        "2": ["A201", "A202", "A203", "A204", "A205", "A206"],
        "3": ["A301", "A302", "A303", "A304"],
        "7": ["A701", "A702", "A703", "A704", "A705"],
        "12": ["A1201", "A1202", "A1203", "A1204", "A1205", "A1206", "A1207", "A1208"]
      }
    }
  },
  
  {
    // Project 2: Simple residential with uniform floors
    propertyDetails: {
      projectName: "Green Valley Apartments",
      usageType: "Residential", 
      city: "Delhi",
      sectorLocality: "Sector 18",
      latitude: "28.4595",
      longitude: "77.0266",
      fullAddress: "Sector 18, Noida, Uttar Pradesh",
      pinCode: "201301",
      totalBlocks: "2"
    },
    flatDetails: {
      towerNo: "B",
      unitNo: "205",
      propertyType: "3BHK",
      area: "1800",
      totalFloors: "20"
    },
    uploads: {
      flatTemplate: true,
      towerFloorPlan: true,
      particularFlatPlan: false
    },
    floorSimilarity: {
      allFloorsAreSame: true,
      defaultFlatsPerFloor: 6,
      differentFloors: [],
      floorConfigurations: {
        "1": { isActive: true, flatsCount: 6, rotation: 0, isMirrored: false }
      },
      flatGroups: {
        "1": [
          { name: "East Wing", flats: [0, 1, 2], rotation: 0, isMirrored: false },
          { name: "West Wing", flats: [3, 4, 5], rotation: 180, isMirrored: true }
        ]
      }
    },
    floorNumbering: {
      totalFloors: 20,
      defaultFlatsPerFloor: 6,
      floorNumberings: {
        "1": ["B101", "B102", "B103", "B104", "B105", "B106"],
        "5": ["B501", "B502", "B503", "B504", "B505", "B506"],
        "10": ["B1001", "B1002", "B1003", "B1004", "B1005", "B1006"],
        "15": ["B1501", "B1502", "B1503", "B1504", "B1505", "B1506"],
        "20": ["B2001", "B2002", "B2003", "B2004", "B2005", "B2006"]
      }
    }
  },

  {
    // Project 3: Luxury high-rise with complex configurations
    propertyDetails: {
      projectName: "Ocean View Towers",
      usageType: "Residential",
      city: "Chennai",
      sectorLocality: "OMR",
      latitude: "12.9716",
      longitude: "80.2431",
      fullAddress: "Old Mahabalipuram Road, Chennai, Tamil Nadu",
      pinCode: "600096",
      totalBlocks: "1"
    },
    flatDetails: {
      towerNo: "C",
      unitNo: "301",
      propertyType: "4BHK",
      area: "2500",
      totalFloors: "25"
    },
    uploads: {
      flatTemplate: true,
      towerFloorPlan: true,
      particularFlatPlan: true
    },
    floorSimilarity: {
      allFloorsAreSame: false,
      defaultFlatsPerFloor: 8,
      differentFloors: [3, 8, 15, 20, 25],
      floorConfigurations: {
        "3": { isActive: true, flatsCount: 4, rotation: 0, isMirrored: false },
        "8": { isActive: true, flatsCount: 6, rotation: 45, isMirrored: true },
        "15": { isActive: true, flatsCount: 2, rotation: 90, isMirrored: false },
        "20": { isActive: true, flatsCount: 3, rotation: 135, isMirrored: true },
        "25": { isActive: true, flatsCount: 1, rotation: 0, isMirrored: false }
      },
      flatGroups: {
        "3": [
          { name: "Premium", flats: [0, 1], rotation: 0, isMirrored: false },
          { name: "Deluxe", flats: [2, 3], rotation: 180, isMirrored: false }
        ],
        "8": [
          { name: "Sea View", flats: [0, 1, 2, 3], rotation: 45, isMirrored: true }
        ],
        "25": [
          { name: "Penthouse", flats: [0], rotation: 0, isMirrored: false }
        ]
      }
    },
    floorNumbering: {
      totalFloors: 25,
      defaultFlatsPerFloor: 8,
      floorNumberings: {
        "3": ["C301", "C302", "C303", "C304"],
        "8": ["C801", "C802", "C803", "C804", "C805", "C806"],
        "15": ["C1501", "C1502"],
        "20": ["C2001", "C2002", "C2003"],
        "25": ["C2501"]
      }
    }
  },

  {
    // Project 4: Commercial building
    propertyDetails: {
      projectName: "Tech Park Plaza",
      usageType: "Commercial",
      city: "Bangalore",
      sectorLocality: "Electronic City",
      latitude: "12.8456",
      longitude: "77.6603",
      fullAddress: "Electronic City Phase 1, Bangalore, Karnataka",
      pinCode: "560100",
      totalBlocks: "4"
    },
    flatDetails: {
      towerNo: "D",
      unitNo: "401",
      propertyType: "Office",
      area: "5000",
      totalFloors: "30"
    },
    uploads: {
      flatTemplate: true,
      towerFloorPlan: false,
      particularFlatPlan: true
    },
    floorSimilarity: {
      allFloorsAreSame: true,
      defaultFlatsPerFloor: 10,
      differentFloors: [],
      floorConfigurations: {
        "1": { isActive: true, flatsCount: 10, rotation: 0, isMirrored: false }
      },
      flatGroups: {
        "1": [
          { name: "North Block", flats: [0, 1, 2, 3, 4], rotation: 0, isMirrored: false },
          { name: "South Block", flats: [5, 6, 7, 8, 9], rotation: 180, isMirrored: false }
        ]
      }
    },
    floorNumbering: {
      totalFloors: 30,
      defaultFlatsPerFloor: 10,
      floorNumberings: {
        "1": ["D101", "D102", "D103", "D104", "D105", "D106", "D107", "D108", "D109", "D110"],
        "10": ["D1001", "D1002", "D1003", "D1004", "D1005", "D1006", "D1007", "D1008", "D1009", "D1010"],
        "20": ["D2001", "D2002", "D2003", "D2004", "D2005", "D2006", "D2007", "D2008", "D2009", "D2010"],
        "30": ["D3001", "D3002", "D3003", "D3004", "D3005", "D3006", "D3007", "D3008", "D3009", "D3010"]
      }
    }
  },

  {
    // Project 5: Small residential building
    propertyDetails: {
      projectName: "Royal Residency",
      usageType: "Residential",
      city: "Hyderabad",
      sectorLocality: "Gachibowli",
      latitude: "17.4399",
      longitude: "78.3908",
      fullAddress: "Gachibowli, Hyderabad, Telangana",
      pinCode: "500032",
      totalBlocks: "2"
    },
    flatDetails: {
      towerNo: "E",
      unitNo: "501",
      propertyType: "1BHK",
      area: "800",
      totalFloors: "12"
    },
    uploads: {
      flatTemplate: false,
      towerFloorPlan: true,
      particularFlatPlan: false
    },
    floorSimilarity: {
      allFloorsAreSame: false,
      defaultFlatsPerFloor: 3,
      differentFloors: [1, 5, 9, 12],
      floorConfigurations: {
        "1": { isActive: true, flatsCount: 2, rotation: 0, isMirrored: false },
        "5": { isActive: true, flatsCount: 4, rotation: 90, isMirrored: true },
        "9": { isActive: true, flatsCount: 3, rotation: 45, isMirrored: false },
        "12": { isActive: true, flatsCount: 1, rotation: 0, isMirrored: false }
      },
      flatGroups: {
        "1": [
          { name: "Compact", flats: [0, 1], rotation: 0, isMirrored: false }
        ],
        "5": [
          { name: "Standard", flats: [0, 1, 2, 3], rotation: 90, isMirrored: true }
        ],
        "12": [
          { name: "Penthouse", flats: [0], rotation: 0, isMirrored: false }
        ]
      }
    },
    floorNumbering: {
      totalFloors: 12,
      defaultFlatsPerFloor: 3,
      floorNumberings: {
        "1": ["E101", "E102"],
        "5": ["E501", "E502", "E503", "E504"],
        "9": ["E901", "E902", "E903"],
        "12": ["E1201"]
      }
    }
  }
];

// Function to export test data using your Google Sheets service
async function populateTestData() {
  console.log('🚀 Starting to populate Google Sheets with test data...');
  
  try {
    // Import your Google Sheets service
    const { default: googleService } = await import('./src/services/googleSheetsDirectAPI.js');
    
    let successCount = 0;
    let errorCount = 0;
    
    for (let i = 0; i < testProjects.length; i++) {
      const project = testProjects[i];
      console.log(`\n📊 Exporting project ${i + 1}/${testProjects.length}: ${project.propertyDetails.projectName}`);
      
      try {
        const result = await googleService.exportToGoogleSheets(project);
        
        if (result.success) {
          console.log(`✅ Success: ${project.propertyDetails.projectName}`);
          successCount++;
        } else {
          console.log(`❌ Failed: ${project.propertyDetails.projectName} - ${result.message}`);
          errorCount++;
        }
        
        // Add delay between requests to avoid rate limiting
        await new Promise(resolve => setTimeout(resolve, 1000));
        
      } catch (error) {
        console.error(`❌ Error exporting ${project.propertyDetails.projectName}:`, error.message);
        errorCount++;
      }
    }
    
    console.log(`\n📈 Export Summary:`);
    console.log(`✅ Successful exports: ${successCount}`);
    console.log(`❌ Failed exports: ${errorCount}`);
    console.log(`📊 Total projects: ${testProjects.length}`);
    
    if (successCount > 0) {
      console.log(`\n🎉 Check your Google Sheet: https://docs.google.com/spreadsheets/d/1dDg4AOqK5s2oBkzCMO5-atXtM1o11yKpl64qCXT9e4Q/edit`);
    }
    
  } catch (error) {
    console.error('❌ Failed to populate test data:', error);
    console.log('💡 Make sure you have configured your Google Sheets API key first!');
  }
}

// Export for use in other files
export { testProjects, populateTestData };

// Run if this file is executed directly
if (typeof window === 'undefined') {
  populateTestData();
}
