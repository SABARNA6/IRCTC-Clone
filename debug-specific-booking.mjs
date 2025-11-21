// Debug the specific Chennai → Mumbai booking issue
async function debugBooking() {
  try {
    console.log('🔍 Debugging Chennai → Mumbai AC Chair Car booking...');
    
    // The booking details provided:
    // Route: Chennai Central → Mumbai Central  
    // Date: 27 Nov 2025
    // Class: AC Chair Car (CC)
    // Amount: ₹860
    
    console.log('📋 From server logs, I can see this data pattern:');
    console.log('- Train: Mumbai Shatabdi Express (12009)');
    console.log('- Source: Chennai Central (MAS)'); 
    console.log('- Destination: Mumbai Central (BCT)');
    console.log('- Class: AC Chair Car (CC)');
    console.log('- Journey Date: 2025-11-27');
    console.log('- Booking Status: Waitlisted');
    console.log('- Current Status: Confirmed (passenger level)');
    
    console.log('\n🔍 PROBLEM ANALYSIS:');
    console.log('The issue is likely in the seat allocation logic where:');
    console.log('1. Available seats are found correctly');
    console.log('2. But seat assignment is not happening properly');
    
    console.log('\n🎯 SUSPECTED ISSUES:');
    console.log('1. Seat availability check might be too restrictive');
    console.log('2. The "truly available seats" filter might be excluding valid seats');
    console.log('3. Date format mismatch in the booking query');
    console.log('4. Class ID mapping issue between frontend and database');
    
    console.log('\n📊 From the server logs, I see:');
    console.log('- Booking Status: "Waitlisted" (suggests no seats were allocated)');
    console.log('- Passenger Status: "Confirmed" (contradictory!)');
    console.log('- This mismatch indicates the logic has a bug');
    
    console.log('\n🔧 LIKELY ROOT CAUSE:');
    console.log('The booking is being marked as "Waitlisted" even when seats are available');
    console.log('because the seat availability check is returning 0 available seats');
    console.log('when there should be available seats for this train/class/date.');
    
  } catch (error) {
    console.error('❌ Debug error:', error);
  }
}

debugBooking();