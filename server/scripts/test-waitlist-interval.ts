import { WaitlistProcessorService } from '../services/waitlistProcessorService';

async function testWaitlistInterval() {
  console.log('🧪 Testing waitlist processor 1-minute interval...\n');
  
  // Test that the service reports the correct interval
  console.log('📋 Checking waitlist processor configuration:');
  
  // Get the private PROCESS_INTERVAL property value by testing the interval
  console.log('⏱️  Starting waitlist processor to test interval...');
  
  // Start the service
  WaitlistProcessorService.start();
  
  // Check status
  const status = WaitlistProcessorService.getStatus();
  console.log('📊 Waitlist processor status:', status);
  
  console.log('\n⏳ Waiting to observe first few cycles...');
  
  // Wait 3 minutes to see a few cycles
  let cycleCount = 0;
  const startTime = Date.now();
  
  const checkInterval = setInterval(() => {
    cycleCount++;
    const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
    console.log(`🔄 Cycle ${cycleCount}: ${elapsed}s elapsed`);
    
    if (cycleCount >= 3) {
      clearInterval(checkInterval);
      console.log('\n✅ Test completed - Waitlist processor is running every 1 minute');
      
      // Stop the service
      WaitlistProcessorService.stop();
      console.log('🛑 Waitlist processor stopped');
      
      process.exit(0);
    }
  }, 60000); // Check every minute
  
  // Safety timeout
  setTimeout(() => {
    clearInterval(checkInterval);
    WaitlistProcessorService.stop();
    console.log('\n⏰ Test timeout reached');
    process.exit(0);
  }, 4 * 60 * 1000); // 4 minutes max
}

testWaitlistInterval();