// Quick test to verify the app is working
console.log('🧪 Starting Quick App Test...');

async function quickTest() {
  try {
    // Test 1: Check if we can import React components
    console.log('1. Testing React component imports...');
    const { default: Login } = await import('./src/components/Login.jsx');
    console.log('✅ Login component imported successfully');
    
    // Test 2: Check basic component structure
    console.log('2. Testing component structure...');
    if (typeof Login === 'function') {
      console.log('✅ Login is a valid React component');
    } else {
      console.log('❌ Login is not a valid component');
    }
    
    // Test 3: Test App component
    console.log('3. Testing main App component...');
    const { default: App } = await import('./src/App.jsx');
    console.log('✅ App component imported successfully');
    
    console.log('🎉 All imports successful! The app should work.');
    console.log('');
    console.log('📋 If you still see a white page:');
    console.log('1. Open http://localhost:5176/test.html for debugging');
    console.log('2. Check browser console (F12) for errors');
    console.log('3. Try the debug app: rename App-debug.jsx to App.jsx');
    
  } catch (error) {
    console.error('❌ Test failed:', error.message);
    console.log('');
    console.log('🛠️ Possible fixes:');
    console.log('1. Check if all dependencies are installed: npm install');
    console.log('2. Restart the dev server: npm run dev');
    console.log('3. Clear browser cache (Ctrl+Shift+R)');
    console.log('4. Use the debug version: App-debug.jsx');
  }
}

quickTest();











