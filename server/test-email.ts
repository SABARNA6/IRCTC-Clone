import { EmailService } from './services/emailService.js';

// Create email service instance in production mode to actually send emails
const emailService = new EmailService(false); // false = production mode

// Set recipient override to the specified email
emailService.setRecipientOverride('sabarna.23cse@kongu.edu');

async function sendSampleEmails() {
  console.log('🚀 Starting email service test...');
  
  try {
    // Test email connection first
    console.log('📡 Testing email connection...');
    const connectionTest = await emailService.testEmailConnection();
    
    if (!connectionTest) {
      console.log('❌ Email connection test failed. Check SMTP credentials.');
      return;
    }

    console.log('✅ Email connection successful!');
    
    // Sample booking data for testing
    const sampleBookingData = {
      booking: {
        pnrNumber: 'TEST123456',
        journeyDate: new Date('2025-11-25'),
        bookingDate: new Date(),
        totalAmount: 2450,
        classCode: '3A'
      },
      train: {
        trainName: 'Rajdhani Express',
        trainNumber: '12001'
      },
      sourceStation: {
        stationName: 'New Delhi'
      },
      destinationStation: {
        stationName: 'Mumbai Central'
      },
      passengers: [
        { name: 'Sabarna Krishna', age: 21, gender: 'Male' },
        { name: 'Test Passenger', age: 25, gender: 'Female' }
      ],
      userEmail: 'test@example.com' // This will be overridden to sabarna.23cse@kongu.edu
    };

    console.log('\n📧 Sending sample booking confirmation email...');
    const bookingResult = await emailService.sendBookingConfirmation(sampleBookingData);
    
    if (bookingResult) {
      console.log('✅ Sample booking confirmation email sent successfully!');
    } else {
      console.log('❌ Failed to send booking confirmation email');
    }

    // Wait a moment before sending the next email
    await new Promise(resolve => setTimeout(resolve, 2000));

    console.log('\n👋 Sending sample welcome email...');
    const welcomeResult = await emailService.sendWelcomeEmail(
      'test@example.com', // This will be overridden
      'Sabarna Krishna'
    );
    
    if (welcomeResult) {
      console.log('✅ Sample welcome email sent successfully!');
    } else {
      console.log('❌ Failed to send welcome email');
    }

    // Wait a moment before sending the next email
    await new Promise(resolve => setTimeout(resolve, 2000));

    console.log('\n🔄 Sending sample status update email...');
    const statusResult = await emailService.sendStatusUpdate(sampleBookingData, 'Confirmed');
    
    if (statusResult) {
      console.log('✅ Sample status update email sent successfully!');
    } else {
      console.log('❌ Failed to send status update email');
    }

    console.log('\n🎉 Email service test completed!');
    console.log('📬 Check the inbox at sabarna.23cse@kongu.edu for sample emails.');
    console.log('📧 Total emails sent: 3 (Booking Confirmation, Welcome, Status Update)');

  } catch (error) {
    console.error('❌ Error during email service test:', error);
  }
}

// Run the test
sendSampleEmails();