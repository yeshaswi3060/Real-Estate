import { useState } from 'react';
import './App.css';

// Simple debug version of the app to test if React is working
function AppDebug() {
  const [message, setMessage] = useState('Real Estate App - Debug Mode');
  const [isVisible, setIsVisible] = useState(true);

  return (
    <div className="app" style={{ 
      padding: '20px', 
      fontFamily: 'Arial, sans-serif',
      maxWidth: '800px',
      margin: '0 auto'
    }}>
      <header style={{ 
        background: '#007bff', 
        color: 'white', 
        padding: '20px', 
        borderRadius: '8px',
        marginBottom: '20px'
      }}>
        <h1>🏠 {message}</h1>
        <p>If you can see this, React is working!</p>
      </header>

      <main style={{ 
        background: '#f8f9fa', 
        padding: '20px', 
        borderRadius: '8px',
        border: '1px solid #dee2e6'
      }}>
        <h2>Debug Information</h2>
        
        <div style={{ marginBottom: '20px' }}>
          <h3>✅ React Status: Working</h3>
          <p>React is rendering this component successfully.</p>
        </div>

        <div style={{ marginBottom: '20px' }}>
          <h3>🧪 Interactive Test</h3>
          <button 
            onClick={() => setMessage('Button clicked! React events working!')}
            style={{
              background: '#28a745',
              color: 'white',
              border: 'none',
              padding: '10px 20px',
              borderRadius: '5px',
              cursor: 'pointer',
              marginRight: '10px'
            }}
          >
            Test Button Click
          </button>
          
          <button 
            onClick={() => setIsVisible(!isVisible)}
            style={{
              background: '#ffc107',
              color: 'black',
              border: 'none',
              padding: '10px 20px',
              borderRadius: '5px',
              cursor: 'pointer'
            }}
          >
            Toggle Visibility
          </button>
        </div>

        {isVisible && (
          <div style={{ 
            background: '#d4edda', 
            padding: '15px', 
            borderRadius: '5px',
            border: '1px solid #c3e6cb',
            marginBottom: '20px'
          }}>
            <h3>🎉 React State Management Working!</h3>
            <p>This box can be toggled on/off using React state.</p>
          </div>
        )}

        <div style={{ marginBottom: '20px' }}>
          <h3>🔗 Next Steps</h3>
          <p>If this debug page works, but the main app doesn't, the issue might be:</p>
          <ul>
            <li>Import errors in the main App.jsx</li>
            <li>Issues with component dependencies</li>
            <li>CSS conflicts</li>
            <li>Google Services import problems</li>
          </ul>
        </div>

        <div style={{ 
          background: '#fff3cd', 
          padding: '15px', 
          borderRadius: '5px',
          border: '1px solid #ffeaa7'
        }}>
          <h3>🛠️ Switch to Main App</h3>
          <p>To test the main Real Estate app:</p>
          <ol>
            <li>Rename App.jsx to App-original.jsx</li>
            <li>Rename App-debug.jsx to App.jsx</li>
            <li>Refresh the browser</li>
            <li>If this works, gradually add back components</li>
          </ol>
        </div>
      </main>

      <footer style={{ 
        textAlign: 'center', 
        padding: '20px',
        color: '#6c757d',
        fontSize: '14px'
      }}>
        <p>Real Estate App Debug Mode - {new Date().toLocaleString()}</p>
      </footer>
    </div>
  );
}

export default AppDebug;










