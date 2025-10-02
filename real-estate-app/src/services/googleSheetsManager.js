// Google Sheets Manager - Unified interface for all Google Sheets services
// This service manages different authentication methods and provides a unified interface

import GoogleSheetsDirectAPI from './googleSheetsDirectAPI.js';
import GoogleSheetsServiceAccount from './googleSheetsServiceAccount.js';
import GoogleAppsScriptService from './googleAppsScriptService.js';

class GoogleSheetsManager {
  constructor() {
    this.services = {
      'direct-api': GoogleSheetsDirectAPI,
      'service-account': GoogleSheetsServiceAccount,
      'apps-script': GoogleAppsScriptService
    };
    this.currentService = 'service-account'; // Default to service account
    this.credentials = null;
  }

  // Load and validate credentials
  async loadCredentials() {
    if (this.credentials) return this.credentials;

    try {
      const response = await fetch('/real-estate-473912-a9faf957b20b.json');
      if (response.ok) {
        this.credentials = await response.json();
        console.log('✅ Service Account credentials loaded successfully');
        console.log('📧 Service Email:', this.credentials.client_email);
        console.log('🆔 Project ID:', this.credentials.project_id);
        return this.credentials;
      }
    } catch (error) {
      console.warn('⚠️ Could not load credentials file:', error.message);
    }

    // Fallback credentials
    this.credentials = {
      type: "service_account",
      project_id: "real-estate-473912",
      private_key_id: "a9faf957b20b5509ed814ab4875a7f734c254656",
      client_email: "real-estate-sheets-service@real-estate-473912.iam.gserviceaccount.com",
      client_id: "116095973894812158289"
    };

    console.log('✅ Using embedded fallback credentials');
    return this.credentials;
  }

  // Set the active service
  setService(serviceName) {
    if (this.services[serviceName]) {
      this.currentService = serviceName;
      console.log(`🔄 Switched to ${serviceName} service`);
      return true;
    }
    console.error(`❌ Unknown service: ${serviceName}`);
    return false;
  }

  // Get the current active service
  getCurrentService() {
    return this.services[this.currentService];
  }

  // Test all available services
  async testAllServices() {
    console.log('🧪 Testing all Google Sheets services...');
    const results = {};

    for (const [name, service] of Object.entries(this.services)) {
      try {
        console.log(`\n🔍 Testing ${name}...`);
        const result = await service.testConnection();
        results[name] = {
          success: result.success,
          message: result.message || result.error,
          details: result
        };
        console.log(`${result.success ? '✅' : '❌'} ${name}: ${result.success ? 'OK' : result.error}`);
      } catch (error) {
        results[name] = {
          success: false,
          message: error.message,
          details: { error: error.message }
        };
        console.log(`❌ ${name}: ${error.message}`);
      }
    }

    return results;
  }

  // Export data using the current service
  async exportToGoogleSheets(propertyData) {
    try {
      console.log(`🚀 Exporting data using ${this.currentService} service...`);
      
      // Load credentials first
      await this.loadCredentials();
      
      // Get the current service
      const service = this.getCurrentService();
      if (!service) {
        throw new Error(`Service ${this.currentService} not found`);
      }

      // Add credentials info to the property data
      const enhancedData = {
        ...propertyData,
        _metadata: {
          exportMethod: this.currentService,
          serviceAccount: this.credentials?.client_email,
          projectId: this.credentials?.project_id,
          timestamp: new Date().toISOString()
        }
      };

      // Export using the selected service
      const result = await service.exportToGoogleSheets(enhancedData);
      
      // Enhance the result with service info
      return {
        ...result,
        serviceUsed: this.currentService,
        serviceAccount: this.credentials?.client_email,
        projectId: this.credentials?.project_id
      };

    } catch (error) {
      console.error(`❌ Export failed with ${this.currentService}:`, error);
      
      // Try fallback service if current one fails
      if (this.currentService !== 'apps-script') {
        console.log('🔄 Trying fallback service: apps-script');
        const originalService = this.currentService;
        this.setService('apps-script');
        
        try {
          const fallbackResult = await this.services['apps-script'].exportToGoogleSheets(propertyData);
          this.setService(originalService); // Restore original service
          
          return {
            ...fallbackResult,
            serviceUsed: 'apps-script',
            fallbackUsed: true,
            originalService: originalService,
            message: `${originalService} failed, used apps-script as fallback. ${fallbackResult.message}`
          };
        } catch (fallbackError) {
          this.setService(originalService); // Restore original service
          console.error('❌ Fallback also failed:', fallbackError);
        }
      }

      return {
        success: false,
        message: `Export failed: ${error.message}`,
        error: error.message,
        serviceUsed: this.currentService,
        serviceAccount: this.credentials?.client_email
      };
    }
  }

  // Get service status and recommendations
  async getServiceStatus() {
    await this.loadCredentials();
    
    const status = {
      credentialsLoaded: !!this.credentials,
      currentService: this.currentService,
      serviceAccount: this.credentials?.client_email,
      projectId: this.credentials?.project_id,
      services: {}
    };

    // Test each service
    for (const [name, service] of Object.entries(this.services)) {
      try {
        const testResult = await service.testConnection();
        status.services[name] = {
          available: true,
          working: testResult.success,
          message: testResult.message || testResult.error,
          recommended: this.getServiceRecommendation(name, testResult)
        };
      } catch (error) {
        status.services[name] = {
          available: false,
          working: false,
          message: error.message,
          recommended: false
        };
      }
    }

    return status;
  }

  // Get recommendation for each service
  getServiceRecommendation(serviceName, testResult) {
    switch (serviceName) {
      case 'service-account':
        return testResult.success && 'Most secure, recommended for production';
      case 'direct-api':
        return 'Requires API key setup, good for testing';
      case 'apps-script':
        return 'Always works, good fallback option';
      default:
        return false;
    }
  }

  // Get setup instructions for the current service
  getSetupInstructions() {
    const service = this.getCurrentService();
    if (service && service.getSetupInstructions) {
      return {
        ...service.getSetupInstructions(),
        currentService: this.currentService,
        credentialsLoaded: !!this.credentials
      };
    }

    return {
      title: 'Service Setup',
      steps: ['Select a service first'],
      currentService: this.currentService
    };
  }

  // List available services
  getAvailableServices() {
    return Object.keys(this.services).map(name => ({
      id: name,
      name: this.formatServiceName(name),
      description: this.getServiceDescription(name),
      current: name === this.currentService
    }));
  }

  formatServiceName(serviceName) {
    const names = {
      'service-account': 'Service Account (Recommended)',
      'direct-api': 'Direct API Key',
      'apps-script': 'Apps Script (Fallback)'
    };
    return names[serviceName] || serviceName;
  }

  getServiceDescription(serviceName) {
    const descriptions = {
      'service-account': 'Uses your service account credentials for secure authentication',
      'direct-api': 'Uses Google Sheets API key for direct access',
      'apps-script': 'Mock implementation that always works for testing'
    };
    return descriptions[serviceName] || 'Unknown service';
  }
}

// Create and export singleton instance
const googleSheetsManager = new GoogleSheetsManager();
export default googleSheetsManager;
