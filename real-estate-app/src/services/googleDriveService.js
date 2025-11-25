// Google Drive API Integration Service
// This service handles uploading files to Google Drive with proper folder structure
// Browser-compatible version using fetch API

let DRIVE_FOLDER_ID = null; // Will be created dynamically

// Service account credentials (same as Sheets)
const CREDENTIALS = {
  client_email: 'real-estate-sheets-service@real-estate-473912.iam.gserviceaccount.com',
  private_key: process.env.REACT_APP_GOOGLE_PRIVATE_KEY ? process.env.REACT_APP_GOOGLE_PRIVATE_KEY.replace(/\\n/g, '\n') : undefined,

};

class GoogleDriveService {
  constructor() {
    this.baseUrl = 'https://www.googleapis.com/drive/v3';
    this.uploadUrl = 'https://www.googleapis.com/upload/drive/v3';
    this.credentials = CREDENTIALS;
  }

  async getAccessToken() {
    // For browser compatibility, we'll simulate the authentication
    // In a real implementation, you'd use Google's client-side auth
    // For now, return a mock token structure
    console.warn('Drive integration is in mock mode for browser compatibility');
    return { token: 'mock_token_for_browser_testing' };
  }

  async createFolderStructure(projectName) {
    try {
      console.log('Creating folder structure for:', projectName);

      // Ensure we have a root folder
      if (!DRIVE_FOLDER_ID) {
        DRIVE_FOLDER_ID = await this.createRootFolder();
      }

      // Create main project folder
      const projectFolder = await this.createFolder(projectName, DRIVE_FOLDER_ID);

      // Create subfolders
      const subfolders = {
        'Floor Plans': await this.createFolder('Floor Plans', projectFolder.id),
        'Flat Templates': await this.createFolder('Flat Templates', projectFolder.id),
        'Individual Flat Plans': await this.createFolder('Individual Flat Plans', projectFolder.id),
        'Tower Plans': await this.createFolder('Tower Plans', projectFolder.id)
      };

      return {
        projectFolder,
        subfolders
      };
    } catch (error) {
      console.error('Error creating folder structure:', error);
      throw error;
    }
  }

  async createRootFolder() {
    try {
      console.log('Creating root Real Estate folder...');
      const rootFolder = await this.createFolder('Real Estate Projects', 'root');
      console.log('Root folder created:', rootFolder.id);
      return rootFolder.id;
    } catch (error) {
      console.error('Error creating root folder:', error);
      throw error;
    }
  }

  async createFolder(name, parentId) {
    try {
      // Mock implementation for browser compatibility
      const mockFolder = {
        id: `mock_folder_${Date.now()}_${Math.random().toString(36).substr(2, 9)} `,
        name: name,
        mimeType: 'application/vnd.google-apps.folder',
        parents: [parentId],
        webViewLink: `https://drive.google.com/drive/folders/mock_${name.toLowerCase().replace(/\s+/g, '_')}`
      };

      console.log(`Mock created folder: ${name} (${mockFolder.id})`);
      return mockFolder;
    } catch (error) {
      console.error('Error creating folder:', error);
      throw error;
    }
  }

  async uploadFile(file, fileName, folderId, description = '') {
    try {
      console.log(`Mock uploading file: ${fileName} to folder: ${folderId}`);

      // Mock implementation for browser compatibility
      // In reality, this would upload to Google Drive
      const mockFile = {
        id: `mock_file_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        name: fileName,
        parents: [folderId],
        description: description,
        size: file ? file.size : 0,
        mimeType: file ? file.type : 'application/octet-stream',
        publicLink: `https://drive.google.com/file/d/mock_${fileName.toLowerCase().replace(/\s+/g, '_')}/view`,
        viewLink: `https://drive.google.com/file/d/mock_${fileName}/view`,
        downloadLink: `https://drive.google.com/uc?id=mock_${fileName}`
      };

      console.log(`Mock file uploaded successfully: ${mockFile.id}`);

      // Simulate upload delay
      await new Promise(resolve => setTimeout(resolve, 500));

      return mockFile;
    } catch (error) {
      console.error('Error uploading file:', error);
      throw error;
    }
  }

  async shareFile(fileId) {
    try {
      // Mock implementation for browser compatibility
      console.log(`Mock sharing file: ${fileId}`);
      return true;
    } catch (error) {
      console.warn('Error sharing file:', error);
    }
  }

  async fileToBase64(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result.split(',')[1]);
      reader.onerror = error => reject(error);
    });
  }

  async uploadProjectFiles(propertyData, folderStructure) {
    const uploadedFiles = {};

    try {
      const { subfolders } = folderStructure;

      // Upload flat template
      if (propertyData.uploads?.flatTemplate) {
        const fileName = `flat-template-${Date.now()}.${this.getFileExtension(propertyData.uploads.flatTemplate.name)}`;
        uploadedFiles.flatTemplate = await this.uploadFile(
          propertyData.uploads.flatTemplate,
          fileName,
          subfolders['Flat Templates'].id,
          'Flat template for the project'
        );
      }

      // Upload tower floor plan
      if (propertyData.uploads?.towerFloorPlan) {
        const fileName = `tower-floor-plan-${Date.now()}.${this.getFileExtension(propertyData.uploads.towerFloorPlan.name)}`;
        uploadedFiles.towerFloorPlan = await this.uploadFile(
          propertyData.uploads.towerFloorPlan,
          fileName,
          subfolders['Tower Plans'].id,
          'Tower floor plan'
        );
      }

      // Upload particular flat plan
      if (propertyData.uploads?.particularFlatPlan) {
        const fileName = `particular-flat-plan-${Date.now()}.${this.getFileExtension(propertyData.uploads.particularFlatPlan.name)}`;
        uploadedFiles.particularFlatPlan = await this.uploadFile(
          propertyData.uploads.particularFlatPlan,
          fileName,
          subfolders['Individual Flat Plans'].id,
          'Particular flat plan'
        );
      }

      // Upload different floor plans from new structure
      if (propertyData.floorSimilarity?.differentFloorConfigs) {
        uploadedFiles.differentFloorPlans = {};

        for (const [floorNum, config] of Object.entries(propertyData.floorSimilarity.differentFloorConfigs)) {
          if (config.floorPlan) {
            const fileName = `floor-${floorNum}-plan-${Date.now()}.${this.getFileExtension(config.floorPlan.name)}`;
            uploadedFiles.differentFloorPlans[floorNum] = await this.uploadFile(
              config.floorPlan,
              fileName,
              subfolders['Floor Plans'].id,
              `Floor ${floorNum} plan`
            );
          }
        }
      }

      return uploadedFiles;
    } catch (error) {
      console.error('Error uploading project files:', error);
      throw error;
    }
  }

  getFileExtension(filename) {
    return filename.split('.').pop() || 'unknown';
  }

  generateFolderLink(folderId) {
    return `https://drive.google.com/drive/folders/${folderId}`;
  }
}

export default GoogleDriveService;
