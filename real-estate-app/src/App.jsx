import { useState, Suspense, lazy } from 'react'
import './App.css'

// Lazy load components to avoid import issues
const Login = lazy(() => import('./components/Login'))
const Dashboard = lazy(() => import('./components/Dashboard'))
const PropertyDetails = lazy(() => import('./components/PropertyDetails'))
const FlatDetails = lazy(() => import('./components/FlatDetails'))
const Uploads = lazy(() => import('./components/Uploads'))
const FloorSimilarity = lazy(() => import('./components/FloorSimilarity'))
const FloorNumbering = lazy(() => import('./components/FloorNumbering'))
const TowerConfiguration = lazy(() => import('./components/TowerConfiguration'))
const ImageAnalysisPage = lazy(() => import('./pages/ImageAnalysisPage'))
const SummaryPage = lazy(() => import('./pages/SummaryPage'))
const DataExport = lazy(() => import('./components/DataExport'))
const DataVerification = lazy(() => import('./components/DataVerification'))

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [currentPage, setCurrentPage] = useState('login') // 'login', 'dashboard', 'property-details', 'flat-details', 'uploads', 'floor-similarity', 'floor-numbering', 'tower-configuration', 'image-analysis', 'data-export', 'data-verification'
  const [propertyData, setPropertyData] = useState({})

  const handleLogin = (success) => {
    setIsAuthenticated(success)
    setCurrentPage('dashboard')
  }

  const handleLogout = () => {
    setIsAuthenticated(false)
    setCurrentPage('dashboard')
    setPropertyData({})
  }

  const handleStartCreating = () => {
    setCurrentPage('property-details')
  }

  const handleBackToDashboard = () => {
    setCurrentPage('dashboard')
  }

  const handleNextFromProperty = (data) => {
    setPropertyData(data)
    setCurrentPage('flat-details')
  }

  const handleBackToProperty = () => {
    setCurrentPage('property-details')
  }

  const handleNextFromFlat = (data) => {
    setPropertyData(data)
    setCurrentPage('uploads')
  }

  const handleBackToFlat = () => {
    setCurrentPage('flat-details')
  }

  const handleNextFromUploads = (data) => {
    setPropertyData(data)
    setCurrentPage('floor-similarity')
  }

  const handleBackToUploads = () => {
    setCurrentPage('uploads')
  }

  const handleNextFromFloorSimilarity = (data) => {
    setPropertyData(data)
    setCurrentPage('floor-numbering')
  }

  const handleBackToFloorSimilarity = () => {
    setCurrentPage('floor-similarity')
  }

  const handleNextFromFloorNumbering = (data) => {
    setPropertyData(data)
    setCurrentPage('tower-configuration')
  }

  const handleBackToFloorNumbering = () => {
    setCurrentPage('floor-numbering')
  }

  const handleNextFromTowerConfiguration = (data) => {
    setPropertyData(data)
    setCurrentPage('image-analysis')
  }

  const handleBackToTowerConfiguration = () => {
    setCurrentPage('tower-configuration')
  }

  const handleNextFromImageAnalysis = (data) => {
    setPropertyData(data)
    setCurrentPage('summary')
  }
  const handleNextFromSummary = (data) => {
    setPropertyData(data)
    setCurrentPage('data-export')
  }

  const handleBackToSummary = () => {
    setCurrentPage('image-analysis')
  }

  const handleBackToImageAnalysis = () => {
    setCurrentPage('image-analysis')
  }

  const handleGoToVerification = () => {
    setCurrentPage('data-verification')
  }

  const handleBackToExport = () => {
    setCurrentPage('data-export')
  }

  const renderCurrentPage = () => {
    if (!isAuthenticated) {
      return <Login onLogin={handleLogin} />
    }

    switch (currentPage) {
      case 'dashboard':
        return (
          <Dashboard 
            onLogout={handleLogout} 
            onStartCreating={handleStartCreating}
          />
        )
      case 'property-details':
        return (
          <PropertyDetails 
            onNext={handleNextFromProperty}
            onBack={handleBackToDashboard}
            currentStep={1}
            totalSteps={7}
          />
        )
      case 'flat-details':
        return (
          <FlatDetails 
            onNext={handleNextFromFlat}
            onBack={handleBackToProperty}
            propertyData={propertyData}
            currentStep={2}
            totalSteps={7}
          />
        )
      case 'uploads':
        return (
          <Uploads 
            onNext={handleNextFromUploads}
            onBack={handleBackToFlat}
            propertyData={propertyData}
            currentStep={3}
            totalSteps={7}
          />
        )
      case 'floor-similarity':
        return (
          <FloorSimilarity 
            onNext={handleNextFromFloorSimilarity}
            onBack={handleBackToUploads}
            propertyData={propertyData}
            currentStep={4}
            totalSteps={8}
          />
        )
      case 'floor-numbering':
        return (
          <FloorNumbering 
            onNext={handleNextFromFloorNumbering}
            onBack={handleBackToFloorSimilarity}
            propertyData={propertyData}
            currentStep={5}
            totalSteps={8}
          />
        )
      case 'tower-configuration':
        return (
          <TowerConfiguration 
            onNext={handleNextFromTowerConfiguration}
            onBack={handleBackToFloorNumbering}
            propertyData={propertyData}
            currentStep={6}
            totalSteps={8}
          />
        )
      case 'image-analysis':
        return (
          <ImageAnalysisPage 
            onNext={handleNextFromImageAnalysis}
            onBack={handleBackToTowerConfiguration}
            propertyData={propertyData}
          />
        )
      case 'summary':
        return (
          <SummaryPage
            onNext={handleNextFromSummary}
            onBack={handleBackToSummary}
            propertyData={propertyData}
          />
        )
      case 'data-export':
        return (
          <DataExport 
            onBack={handleBackToImageAnalysis}
            onGoToVerification={handleGoToVerification}
            propertyData={propertyData}
            currentStep={8}
            totalSteps={8}
          />
        )
      case 'data-verification':
        return (
          <DataVerification 
            onBack={handleBackToExport}
            onGoToDashboard={handleBackToDashboard}
          />
        )
      default:
        return (
          <Dashboard 
            onLogout={handleLogout} 
            onStartCreating={handleStartCreating}
          />
        )
    }
  }

  return (
    <div className="app">
      <Suspense fallback={
        <div style={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          height: '100vh',
          fontSize: '18px',
          color: '#666'
        }}>
          <div>
            <div style={{ textAlign: 'center', marginBottom: '20px' }}>
              🏠 Loading Real Estate App...
            </div>
            <div style={{
              width: '50px',
              height: '50px',
              border: '4px solid #f3f3f3',
              borderTop: '4px solid #007bff',
              borderRadius: '50%',
              animation: 'spin 1s linear infinite',
              margin: '0 auto'
            }}></div>
          </div>
        </div>
      }>
        {!isAuthenticated ? (
          <Login onLogin={handleLogin} />
        ) : (
          renderCurrentPage()
        )}
      </Suspense>
    </div>
  )
}

export default App
