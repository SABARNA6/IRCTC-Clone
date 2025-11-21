// Test the endpoint and capture the actual HTML error
async function testEndpoint() {
  try {
    const response = await fetch('http://localhost:3000/api/trains/23/classes');
    console.log('📊 Response status:', response.status);
    console.log('📋 Response headers:', Object.fromEntries(response.headers.entries()));
    
    const text = await response.text();
    console.log('📄 Response body (first 500 chars):');
    console.log(text.substring(0, 500));
    
    // Look for error messages
    if (text.includes('Error:')) {
      const errorMatch = text.match(/Error: ([^<\n]+)/);
      if (errorMatch) {
        console.log('❌ Extracted error:', errorMatch[1]);
      }
    }
    
  } catch (error) {
    console.error('❌ Fetch error:', error.message);
  }
}

testEndpoint();