import nodemailer from 'nodemailer';
import { bookings, trains, stations, passengers } from '../../shared/schema';

interface EmailConfig {
  host: string;
  port: number;
  secure: boolean;
  auth: {
    user: string;
    pass: string;
  };
}

interface BookingEmailData {
  booking: any;
  train: any;
  sourceStation: any;
  destinationStation: any;
  passengers: any[];
  userEmail: string;
}

export class EmailService {
  private transporter: nodemailer.Transporter;
  private isDevelopment: boolean;
  private overrideRecipient: string | null = null;

  constructor(isDevelopment?: boolean) {
    this.isDevelopment = isDevelopment !== undefined ? isDevelopment : process.env.NODE_ENV === 'development';
    
    if (this.isDevelopment) {
      // Use development mode - just log emails to console
      console.log('🔧 Using development email mode - emails will be logged instead of sent');
      this.transporter = nodemailer.createTransport({
        host: 'smtp.ethereal.email',
        port: 587,
        secure: false,
        auth: {
          user: 'ethereal.user@ethereal.email',
          pass: 'ethereal.pass'
        }
      });
    } else {
      // Use real Gmail SMTP configuration for production
      console.log('📧 Using production email mode - emails will be sent via Gmail');
      this.transporter = nodemailer.createTransport({
        host: 'smtp.gmail.com',
        port: 465,
        secure: true,
        auth: {
          user: process.env.SMTP_USER || 'sabarnakrish@gmail.com',
          pass: process.env.SMTP_PASS || 'rpgcwkkjfuehxdhk'
        }
      });
    }
  }
  //ahqdenxlswhuzcyn

  // Method to switch to production email mode dynamically
  enableProductionMode(): void {
    console.log('🔄 Switching to production email mode...');
    this.isDevelopment = false;
    this.transporter = nodemailer.createTransport({
      host: 'smtp.gmail.com',
      port: 465,
      secure: true,
      auth: {
        user: process.env.SMTP_USER || 'sabarnakrish@gmail.com',
        pass: process.env.SMTP_PASS || 'rpgc wkkj fueh xdhk'
      }
    });
    console.log('✅ Production email mode enabled - emails will be sent via Gmail');
  }

  // Method to check current email mode
  getEmailMode(): string {
    return this.isDevelopment ? 'development' : 'production';
  }

  // Method to override all recipient emails to a specific address
  public setRecipientOverride(email: string): void {
    this.overrideRecipient = email;
    console.log(`📧 Email recipient override set to: ${email}`);
    console.log('📬 All emails will now be sent to this address instead of original recipients');
  }

  // Method to clear recipient override
  public clearRecipientOverride(): void {
    this.overrideRecipient = null;
    console.log('📧 Email recipient override cleared - emails will go to original recipients');
  }

  // Method to get the actual recipient email (with override logic)
  public getActualRecipient(originalEmail: string): string {
    if (this.overrideRecipient) {
      console.log(`📧 Overriding recipient: ${originalEmail} → ${this.overrideRecipient}`);
      return this.overrideRecipient;
    }
    return originalEmail;
  }

  // Check if override is active
  public isOverrideActive(): boolean {
    return this.overrideRecipient !== null;
  }

  // Send booking confirmation email
  async sendBookingConfirmation(emailData: BookingEmailData): Promise<boolean> {
    try {
      const { booking, train, sourceStation, destinationStation, passengers, userEmail } = emailData;
      const actualRecipient = this.getActualRecipient(userEmail);
      
      // Development mode - just log the email
      if (this.isDevelopment) {
        console.log('\n📧 [DEVELOPMENT] Booking Confirmation Email:');
        console.log(`📍 Original To: ${userEmail}`);
        console.log(`📍 Actual To: ${actualRecipient}`);
        console.log(`✅ Subject: Booking Confirmed - PNR: ${booking.pnrNumber}`);
        console.log(`🚂 Train: ${train?.trainName} (${train?.trainNumber})`);
        console.log(`📍 Route: ${sourceStation?.stationName} → ${destinationStation?.stationName}`);
        console.log(`📅 Journey Date: ${new Date(booking.journeyDate).toLocaleDateString()}`);
        console.log(`👥 Passengers: ${passengers?.length || 0} passenger(s)\n`);
        return true;
      }
      
      const emailSubject = `🎫 Booking Confirmed - PNR: ${booking.pnrNumber}`;
      
      const emailBody = `
<!DOCTYPE html>
<html>
<head>
    <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: #28a745; color: white; padding: 20px; text-align: center; }
        .content { padding: 20px; background: #f9f9f9; }
        .booking-details { background: white; padding: 15px; margin: 10px 0; border-radius: 5px; }
        .confirmed { color: #28a745; font-weight: bold; }
        .footer { text-align: center; padding: 20px; color: #666; font-size: 12px; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>🚂 Booking Confirmed</h1>
        </div>
        
        <div class="content">
            <p class="confirmed">✅ Your booking has been confirmed!</p>
            
            <div class="booking-details">
                <h3>📋 Booking Details</h3>
                <p><strong>PNR Number:</strong> ${booking.pnrNumber}</p>
                <p><strong>Train:</strong> ${train.trainName} (${train.trainNumber})</p>
                <p><strong>Route:</strong> ${sourceStation.stationName} → ${destinationStation.stationName}</p>
                <p><strong>Journey Date:</strong> ${new Date(booking.journeyDate).toLocaleDateString()}</p>
                <p><strong>Booking Date:</strong> ${new Date(booking.bookingDate).toLocaleDateString()}</p>
                <p><strong>Total Amount:</strong> ₹${booking.totalAmount}</p>
            </div>

            ${passengers && passengers.length > 0 ? `
            <div class="booking-details">
                <h3>👥 Passenger Details</h3>
                ${passengers.map(passenger => `
                    <p><strong>${passenger.name}</strong> (Age: ${passenger.age}, Gender: ${passenger.gender})</p>
                `).join('')}
            </div>
            ` : ''}

            <div class="booking-details">
                <h3>📞 Contact Information</h3>
                <p>For any queries, contact us at support@trainticketconnect.com</p>
            </div>
        </div>

        <div class="footer">
            <p>Thank you for choosing TrainTicketConnect!</p>
        </div>
    </div>
</body>
</html>`;

      const mailOptions = {
        from: this.isDevelopment 
          ? 'TrainTicketConnect <noreply@trainticketconnect.com>'
          : '"TrainTicketConnect" <sabarnakrish@gmail.com>',
        to: actualRecipient,
        subject: emailSubject,
        html: emailBody
      };

      await this.transporter.sendMail(mailOptions);
      console.log(`✅ Booking confirmation email sent to ${actualRecipient} (original: ${userEmail}) for PNR: ${booking.pnrNumber}`);
      return true;
    } catch (error) {
      console.error('❌ Error sending booking confirmation email:', error);
      return false;
    }
  }

  // Send booking cancellation email - Enhanced Professional Template
  async sendBookingCancellation(emailData: BookingEmailData): Promise<boolean> {
    try {
      const { booking, train, sourceStation, destinationStation, passengers, userEmail } = emailData;
      const actualRecipient = this.getActualRecipient(userEmail);
      
      // Development mode - just log the email
      if (this.isDevelopment) {
        console.log('\n📧 [DEVELOPMENT] Booking Cancellation Email:');
        console.log(`📍 To: ${actualRecipient} (original: ${userEmail})`);
        console.log(`❌ Subject: Booking Cancelled - PNR: ${booking.pnrNumber}`);
        console.log(`🚂 Train: ${train?.trainName} (${train?.trainNumber})`);
        console.log(`📍 Route: ${sourceStation?.stationName} → ${destinationStation?.stationName}`);
        console.log(`📅 Journey Date: ${new Date(booking.journeyDate).toLocaleDateString()}`);
        console.log(`👥 Passengers: ${passengers?.length || 0} passenger(s)\n`);
        return true;
      }
      
      const emailSubject = `❌ Booking Cancelled - PNR: ${booking.pnrNumber}`;
      
      // Professional cancellation email template inspired by your BookingEmailService
      const emailBody = `
<!DOCTYPE html>
<html>
<head>
    <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #ddd; border-radius: 10px; }
        .header { 
            text-align: center; 
            background: linear-gradient(135deg, #dc3545 0%, #c82333 100%); 
            color: white; 
            padding: 20px; 
            border-radius: 10px 10px 0 0; 
            margin: -20px -20px 20px -20px; 
        }
        .greeting { background: #f8f9fa; padding: 15px; border-radius: 8px; margin-bottom: 20px; }
        .booking-details { 
            background: white; 
            border: 1px solid #e9ecef; 
            border-radius: 8px; 
            overflow: hidden; 
            margin-bottom: 20px; 
        }
        .details-header { background: #dc3545; color: white; padding: 12px; font-weight: bold; }
        .details-content { padding: 15px; }
        .details-table { width: 100%; border-collapse: collapse; }
        .details-table tr:nth-child(even) { background: #f8f9fa; }
        .details-table td { padding: 8px 0; }
        .details-table td:first-child { font-weight: bold; color: #495057; }
        .details-table td:last-child { color: #6c757d; }
        .refund-info { 
            background: #d4edda; 
            border: 1px solid #c3e6cb; 
            color: #155724; 
            padding: 15px; 
            border-radius: 8px; 
            margin-bottom: 20px; 
        }
        .contact-info { 
            background: #e2e3e5; 
            color: #383d41; 
            padding: 15px; 
            border-radius: 8px; 
            text-align: center; 
        }
        .footer { 
            text-align: center; 
            margin-top: 20px; 
            padding-top: 20px; 
            border-top: 1px solid #dee2e6; 
            color: #6c757d; 
            font-size: 14px; 
        }
        .passenger-list { list-style: none; padding: 0; margin: 0; }
        .passenger-list li { 
            background: #f8f9fa; 
            margin: 5px 0; 
            padding: 8px 12px; 
            border-radius: 4px; 
            border-left: 3px solid #dc3545; 
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1 style="margin: 0; font-size: 24px;">❌ Booking Cancelled</h1>
            <p style="margin: 5px 0 0 0; opacity: 0.9;">Your train reservation has been cancelled</p>
        </div>
        
        <div class="greeting">
            <h2 style="color: #333; margin-top: 0;">Dear Valued Customer,</h2>
            <p style="color: #666;">We wanted to confirm that your train booking has been cancelled as requested. Here are the complete details:</p>
        </div>

        <div class="booking-details">
            <div class="details-header">
                🚂 Cancelled Booking Details
            </div>
            <div class="details-content">
                <table class="details-table">
                    <tr>
                        <td>PNR Number:</td>
                        <td><strong>${booking.pnrNumber}</strong></td>
                    </tr>
                    <tr>
                        <td>Train:</td>
                        <td>${train?.trainName} (${train?.trainNumber})</td>
                    </tr>
                    <tr>
                        <td>Route:</td>
                        <td>${sourceStation?.stationName} → ${destinationStation?.stationName}</td>
                    </tr>
                    <tr>
                        <td>Journey Date:</td>
                        <td>${new Date(booking.journeyDate).toLocaleDateString()}</td>
                    </tr>
                    <tr>
                        <td>Class:</td>
                        <td>${booking.classCode || 'N/A'}</td>
                    </tr>
                    <tr>
                        <td>Total Amount:</td>
                        <td>₹${booking.totalAmount}</td>
                    </tr>
                    <tr>
                        <td>Cancellation Date:</td>
                        <td>${new Date().toLocaleDateString()}</td>
                    </tr>
                </table>
            </div>
        </div>

        ${passengers && passengers.length > 0 ? `
        <div class="booking-details">
            <div class="details-header">
                👥 Cancelled Passengers
            </div>
            <div class="details-content">
                <ul class="passenger-list">
                    ${passengers.map(passenger => `
                        <li>
                            <strong>${passenger.name}</strong> 
                            (Age: ${passenger.age}, Gender: ${passenger.gender})
                        </li>
                    `).join('')}
                </ul>
            </div>
        </div>
        ` : ''}

        <div class="refund-info">
            <h3 style="margin-top: 0; color: #155724;">💰 Refund Information</h3>
            <p style="margin-bottom: 0;">
                Your refund will be processed according to Indian Railway cancellation policy. 
                The refund amount will depend on the time of cancellation and ticket type. 
                Please allow 5-7 business days for the refund to reflect in your original payment method.
            </p>
        </div>

        <div class="contact-info">
            <h3 style="margin-top: 0;">📞 Need Assistance?</h3>
            <p style="margin-bottom: 0;">
                Email: <a href="mailto:support@trainticketconnect.com" style="color: #007bff;">support@trainticketconnect.com</a><br>
                For any queries regarding this cancellation or refund status, please contact us with your PNR number.
            </p>
        </div>

        <div class="footer">
            <p>We're sorry to see this booking cancelled.</p>
            <p style="margin-bottom: 0;">Feel free to book with us again anytime! - <strong>TrainTicketConnect</strong></p>
        </div>
    </div>
</body>
</html>`;

      const mailOptions = {
        from: this.isDevelopment 
          ? 'TrainTicketConnect <noreply@trainticketconnect.com>'
          : '"TrainTicketConnect" <sabarnakrish@gmail.com>',
        to: actualRecipient,
        subject: emailSubject,
        html: emailBody
      };

      await this.transporter.sendMail(mailOptions);
      console.log(`✅ Booking cancellation email sent to ${actualRecipient} (original: ${userEmail}) for PNR: ${booking.pnrNumber}`);
      return true;
    } catch (error) {
      console.error('❌ Error sending booking cancellation email:', error);
      return false;
    }
  }

  // Send booking status update email
  async sendStatusUpdate(emailData: BookingEmailData, newStatus: string): Promise<boolean> {
    try {
      const { booking, train, sourceStation, destinationStation, userEmail } = emailData;
      const actualRecipient = this.getActualRecipient(userEmail);
      
      // Development mode - just log the email
      if (this.isDevelopment) {
        console.log('\n📧 [DEVELOPMENT] Booking Status Update Email:');
        console.log(`📍 To: ${actualRecipient} (original: ${userEmail})`);
        console.log(`📋 Subject: Booking Status Updated - PNR: ${booking.pnrNumber}`);
        console.log(`🚂 Train: ${train?.trainName} (${train?.trainNumber})`);
        console.log(`📍 Route: ${sourceStation?.stationName} → ${destinationStation?.stationName}`);
        console.log(`🔄 New Status: ${newStatus}`);
        console.log(`📅 Journey Date: ${new Date(booking.journeyDate).toLocaleDateString()}\n`);
        return true;
      }
      
      const statusEmoji: { [key: string]: string } = {
        'Confirmed': '✅',
        'RAC': '⏳',
        'Waitlisted': '⏰',
        'Cancelled': '❌'
      };

      const emailSubject = `${statusEmoji[newStatus] || '📋'} Booking Status Update - PNR: ${booking.pnrNumber}`;
      
      const emailBody = `
<!DOCTYPE html>
<html>
<head>
    <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: #007bff; color: white; padding: 20px; text-align: center; }
        .content { padding: 20px; background: #f9f9f9; }
        .booking-details { background: white; padding: 15px; margin: 10px 0; border-radius: 5px; }
        .status-update { color: #007bff; font-weight: bold; }
        .footer { text-align: center; padding: 20px; color: #666; font-size: 12px; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>🚂 Booking Status Update</h1>
        </div>
        
        <div class="content">
            <p class="status-update">${statusEmoji[newStatus] || '📋'} Your booking status has been updated to: ${newStatus}</p>
            
            <div class="booking-details">
                <h3>📋 Booking Details</h3>
                <p><strong>PNR Number:</strong> ${booking.pnrNumber}</p>
                <p><strong>Train:</strong> ${train.trainName} (${train.trainNumber})</p>
                <p><strong>Route:</strong> ${sourceStation.stationName} → ${destinationStation.stationName}</p>
                <p><strong>Journey Date:</strong> ${new Date(booking.journeyDate).toLocaleDateString()}</p>
                <p><strong>Current Status:</strong> ${newStatus}</p>
            </div>

            <div class="booking-details">
                <h3>📞 Contact Information</h3>
                <p>For any queries, contact us at support@trainticketconnect.com</p>
            </div>
        </div>

        <div class="footer">
            <p>Thank you for choosing TrainTicketConnect!</p>
        </div>
    </div>
</body>
</html>`;

      const mailOptions = {
        from: this.isDevelopment 
          ? 'TrainTicketConnect <noreply@trainticketconnect.com>'
          : '"TrainTicketConnect" <sabarnakrish@gmail.com>',
        to: actualRecipient,
        subject: emailSubject,
        html: emailBody
      };

      await this.transporter.sendMail(mailOptions);
      console.log(`✅ Status update email sent to ${actualRecipient} (original: ${userEmail}) for PNR: ${booking.pnrNumber} - Status: ${newStatus}`);
      return true;
    } catch (error) {
      console.error('❌ Error sending status update email:', error);
      return false;
    }
  }

  // Send journey reminder email (24 hours before journey)
  async sendJourneyReminder(emailData: BookingEmailData): Promise<boolean> {
    try {
      const { booking, train, sourceStation, destinationStation, passengers, userEmail } = emailData;
      const actualRecipient = this.getActualRecipient(userEmail);
      
      if (this.isDevelopment) {
        console.log('\n📧 [DEVELOPMENT] Journey Reminder Email:');
        console.log(`📍 To: ${actualRecipient} (original: ${userEmail})`);
        console.log(`⏰ Subject: Journey Reminder - PNR: ${booking.pnrNumber}`);
        console.log(`🚂 Train: ${train?.trainName} (${train?.trainNumber})`);
        console.log(`📍 Route: ${sourceStation?.stationName} → ${destinationStation?.stationName}`);
        console.log(`📅 Journey Tomorrow: ${new Date(booking.journeyDate).toLocaleDateString()}\n`);
        return true;
      }
      
      const emailSubject = `⏰ Journey Reminder - PNR: ${booking.pnrNumber}`;
      
      const emailBody = `
<!DOCTYPE html>
<html>
<head>
    <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #ddd; border-radius: 10px; }
        .header { 
            text-align: center; 
            background: linear-gradient(135deg, #ffc107 0%, #ff8c00 100%); 
            color: white; 
            padding: 20px; 
            border-radius: 10px 10px 0 0; 
            margin: -20px -20px 20px -20px; 
        }
        .reminder-info { background: #fff3cd; border: 1px solid #ffeaa7; color: #856404; padding: 15px; border-radius: 8px; margin-bottom: 20px; }
        .travel-tips { background: #d1ecf1; border: 1px solid #bee5eb; color: #0c5460; padding: 15px; border-radius: 8px; margin-bottom: 20px; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>⏰ Journey Reminder</h1>
            <p>Your train journey is tomorrow!</p>
        </div>
        
        <div class="reminder-info">
            <h3>🚂 Journey Details</h3>
            <p><strong>PNR:</strong> ${booking.pnrNumber}</p>
            <p><strong>Train:</strong> ${train.trainName} (${train.trainNumber})</p>
            <p><strong>Journey Date:</strong> ${new Date(booking.journeyDate).toLocaleDateString()}</p>
            <p><strong>Route:</strong> ${sourceStation.stationName} → ${destinationStation.stationName}</p>
        </div>

        <div class="travel-tips">
            <h3>📝 Travel Checklist</h3>
            <ul>
                <li>✅ Carry valid ID proof (same as booking)</li>
                <li>✅ Reach station 30 minutes before departure</li>
                <li>✅ Keep this email/ticket handy</li>
                <li>✅ Check train running status</li>
            </ul>
        </div>
    </div>
</body>
</html>`;

      const mailOptions = {
        from: this.isDevelopment 
          ? 'TrainTicketConnect <noreply@trainticketconnect.com>'
          : '"TrainTicketConnect" <sabarnakrish@gmail.com>',
        to: actualRecipient,
        subject: emailSubject,
        html: emailBody
      };

      await this.transporter.sendMail(mailOptions);
      console.log(`✅ Journey reminder email sent to ${actualRecipient} (original: ${userEmail}) for PNR: ${booking.pnrNumber}`);
      return true;
    } catch (error) {
      console.error('❌ Error sending journey reminder email:', error);
      return false;
    }
  }

  // Send refund confirmation email
  async sendRefundConfirmation(emailData: BookingEmailData, refundAmount: number, refundMethod: string): Promise<boolean> {
    try {
      const { booking, userEmail } = emailData;
      const actualRecipient = this.getActualRecipient(userEmail);
      
      if (this.isDevelopment) {
        console.log('\n📧 [DEVELOPMENT] Refund Confirmation Email:');
        console.log(`📍 To: ${actualRecipient} (original: ${userEmail})`);
        console.log(`💰 Subject: Refund Processed - PNR: ${booking.pnrNumber}`);
        console.log(`💵 Refund Amount: ₹${refundAmount}`);
        console.log(`🔄 Refund Method: ${refundMethod}\n`);
        return true;
      }
      
      const emailSubject = `💰 Refund Processed - PNR: ${booking.pnrNumber}`;
      
      const emailBody = `
<!DOCTYPE html>
<html>
<head>
    <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #ddd; border-radius: 10px; }
        .header { 
            text-align: center; 
            background: linear-gradient(135deg, #28a745 0%, #20c997 100%); 
            color: white; 
            padding: 20px; 
            border-radius: 10px 10px 0 0; 
            margin: -20px -20px 20px -20px; 
        }
        .refund-details { background: #d4edda; border: 1px solid #c3e6cb; color: #155724; padding: 15px; border-radius: 8px; margin-bottom: 20px; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>💰 Refund Processed</h1>
            <p>Your refund has been successfully processed</p>
        </div>
        
        <div class="refund-details">
            <h3>💵 Refund Details</h3>
            <p><strong>PNR Number:</strong> ${booking.pnrNumber}</p>
            <p><strong>Refund Amount:</strong> ₹${refundAmount}</p>
            <p><strong>Refund Method:</strong> ${refundMethod}</p>
            <p><strong>Processing Date:</strong> ${new Date().toLocaleDateString()}</p>
            <p><em>Please allow 5-7 business days for the amount to reflect in your account.</em></p>
        </div>
    </div>
</body>
</html>`;

      const mailOptions = {
        from: this.isDevelopment 
          ? 'TrainTicketConnect <noreply@trainticketconnect.com>'
          : '"TrainTicketConnect" <sabarnakrish@gmail.com>',
        to: actualRecipient,
        subject: emailSubject,
        html: emailBody
      };

      await this.transporter.sendMail(mailOptions);
      console.log(`✅ Refund confirmation email sent to ${actualRecipient} (original: ${userEmail}) for PNR: ${booking.pnrNumber}`);
      return true;
    } catch (error) {
      console.error('❌ Error sending refund confirmation email:', error);
      return false;
    }
  }

  // Send welcome email for new users
  async sendWelcomeEmail(userEmail: string, userName: string): Promise<boolean> {
    try {
      const actualRecipient = this.getActualRecipient(userEmail);
      
      if (this.isDevelopment) {
        console.log('\n📧 [DEVELOPMENT] Welcome Email:');
        console.log(`📍 To: ${actualRecipient} (original: ${userEmail})`);
        console.log(`👋 Subject: Welcome to TrainTicketConnect, ${userName}!`);
        console.log(`🎉 New user welcome message\n`);
        return true;
      }
      
      const emailSubject = `🚂 Welcome to TrainTicketConnect, ${userName}!`;
      
      const emailBody = `
<!DOCTYPE html>
<html>
<head>
    <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #ddd; border-radius: 10px; }
        .header { 
            text-align: center; 
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); 
            color: white; 
            padding: 20px; 
            border-radius: 10px 10px 0 0; 
            margin: -20px -20px 20px -20px; 
        }
        .features { background: #f8f9fa; padding: 15px; border-radius: 8px; margin-bottom: 20px; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>🎉 Welcome to TrainTicketConnect!</h1>
            <p>Hello ${userName}, we're excited to have you aboard!</p>
        </div>
        
        <div class="features">
            <h3>🚂 What you can do:</h3>
            <ul>
                <li>✅ Book train tickets instantly</li>
                <li>✅ Check PNR status</li>
                <li>✅ View booking history</li>
                <li>✅ Cancel and get refunds</li>
                <li>✅ Get email notifications</li>
            </ul>
        </div>
        
        <p>Start your journey with us today! Book your first ticket and experience seamless travel.</p>
    </div>
</body>
</html>`;

      const mailOptions = {
        from: this.isDevelopment 
          ? 'TrainTicketConnect <noreply@trainticketconnect.com>'
          : '"TrainTicketConnect" <sabarnakrish@gmail.com>',
        to: actualRecipient,
        subject: emailSubject,
        html: emailBody
      };

      await this.transporter.sendMail(mailOptions);
      console.log(`✅ Welcome email sent to ${actualRecipient} (original: ${userEmail})`);
      return true;
    } catch (error) {
      console.error('❌ Error sending welcome email:', error);
      return false;
    }
  }

  async sendWaitlistConfirmation(emailData: any): Promise<boolean> {
    try {
      if (this.isDevelopment) {
        console.log('📧 [DEV] Waitlist Confirmation Email:', {
          passenger: emailData.passenger?.passengerName,
          pnr: emailData.passenger?.pnrNumber,
          seat: `${emailData.seat?.seatNumber} (${emailData.seat?.coachDesignation})`,
          message: emailData.message
        });
        return true;
      }

      const actualRecipient = this.overrideRecipient || 'sabarnakrishbalu@gmail.com'; // Fallback email
      const emailSubject = `🎉 Seat Confirmed - PNR ${emailData.passenger?.pnrNumber} | TrainTicketConnect`;

      const emailBody = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Waitlist Confirmation</title>
    <style>
        body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; margin: 0; padding: 0; background-color: #f8f9fa; }
        .container { max-width: 600px; margin: 0 auto; background-color: white; border-radius: 8px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); overflow: hidden; }
        .header { background: linear-gradient(135deg, #28a745, #20c997); color: white; padding: 30px 20px; text-align: center; }
        .header h1 { margin: 0; font-size: 28px; font-weight: 600; }
        .content { padding: 30px 20px; }
        .success-icon { font-size: 48px; text-align: center; margin-bottom: 20px; }
        .passenger-info { background-color: #f8f9fa; border-radius: 6px; padding: 20px; margin: 20px 0; }
        .seat-info { background: linear-gradient(135deg, #007bff, #6610f2); color: white; border-radius: 6px; padding: 20px; margin: 20px 0; text-align: center; }
        .seat-info h3 { margin: 0 0 10px 0; font-size: 20px; }
        .seat-details { font-size: 24px; font-weight: bold; margin: 10px 0; }
        .info-row { display: flex; justify-content: space-between; margin: 8px 0; padding: 8px 0; border-bottom: 1px solid #e9ecef; }
        .info-label { font-weight: 600; color: #495057; }
        .info-value { color: #212529; }
        .message { background-color: #e7f3ff; border-left: 4px solid #007bff; padding: 15px; margin: 20px 0; border-radius: 4px; }
        .footer { background-color: #f8f9fa; padding: 20px; text-align: center; font-size: 14px; color: #6c757d; }
        .cta-button { display: inline-block; background-color: #007bff; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; font-weight: bold; margin: 20px 0; }
        .highlight { background-color: #fff3cd; padding: 2px 6px; border-radius: 3px; font-weight: bold; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>🎉 Seat Confirmed!</h1>
            <p>Your waitlisted booking has been confirmed</p>
        </div>
        
        <div class="content">
            <div class="success-icon">✅</div>
            
            <p><strong>Great news!</strong> A seat has become available and your waitlisted booking has been automatically confirmed.</p>
            
            <div class="passenger-info">
                <h3>👤 Passenger Details</h3>
                <div class="info-row">
                    <span class="info-label">Name:</span>
                    <span class="info-value">${emailData.passenger?.passengerName || 'N/A'}</span>
                </div>
                <div class="info-row">
                    <span class="info-label">PNR Number:</span>
                    <span class="info-value highlight">${emailData.passenger?.pnrNumber || 'N/A'}</span>
                </div>
                <div class="info-row">
                    <span class="info-label">Booking Status:</span>
                    <span class="info-value" style="color: #28a745; font-weight: bold;">✅ CONFIRMED</span>
                </div>
            </div>

            <div class="seat-info">
                <h3>🚂 Seat Details</h3>
                <div class="seat-details">
                    ${emailData.seat?.seatNumber || 'N/A'} - ${emailData.seat?.coachDesignation || 'N/A'}
                </div>
                <p>Coach: ${emailData.seat?.coachDesignation || 'N/A'} | Seat: ${emailData.seat?.seatNumber || 'N/A'}</p>
                ${emailData.seat?.seatType ? `<p>Seat Type: ${emailData.seat.seatType}</p>` : ''}
                ${emailData.seat?.isWindowSeat ? '<p>🪟 Window Seat</p>' : ''}
            </div>

            ${emailData.message ? `<div class="message">
                <p><strong>Details:</strong></p>
                <p>${emailData.message}</p>
            </div>` : ''}

            <div style="text-align: center; margin: 30px 0;">
                <p><strong>Your booking is now confirmed!</strong> Please arrive at the station at least 30 minutes before departure.</p>
                <a href="#" class="cta-button">View Booking Details</a>
            </div>

            <div style="border-top: 1px solid #dee2e6; padding-top: 20px; margin-top: 30px;">
                <h4>📝 Important Notes:</h4>
                <ul style="margin: 0; padding-left: 20px; color: #495057;">
                    <li>Please carry a valid photo ID during your journey</li>
                    <li>Arrive at the station 30 minutes before departure</li>
                    <li>Keep this email for your records</li>
                    <li>Contact us if you have any questions</li>
                </ul>
            </div>
        </div>
        
        <div class="footer">
            <p>🚂 <strong>TrainTicketConnect</strong> - Making railway bookings simple and reliable</p>
            <p>📧 Need help? Contact us at support@trainticketconnect.com</p>
            <p style="font-size: 12px; margin-top: 15px;">
                This is an automated email. Please do not reply to this message.<br>
                © 2025 TrainTicketConnect. All rights reserved.
            </p>
        </div>
    </div>
</body>
</html>`;

      const mailOptions = {
        from: this.isDevelopment 
          ? 'TrainTicketConnect <noreply@trainticketconnect.com>'
          : '"TrainTicketConnect" <sabarnakrish@gmail.com>',
        to: actualRecipient,
        subject: emailSubject,
        html: emailBody
      };

      await this.transporter.sendMail(mailOptions);
      console.log(`✅ Waitlist confirmation email sent to ${actualRecipient} (PNR: ${emailData.passenger?.pnrNumber})`);
      return true;
    } catch (error) {
      console.error('❌ Error sending waitlist confirmation email:', error);
      return false;
    }
  }

  // Send payment confirmation email
  async sendPaymentConfirmation(emailData: BookingEmailData): Promise<boolean> {
    try {
      const { booking, train, sourceStation, destinationStation, passengers, userEmail } = emailData;
      
      const subject = `💳✅ Payment Confirmed - PNR ${booking.pnrNumber}`;
      const htmlContent = `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <style>
        .container { max-width: 600px; margin: 0 auto; font-family: Arial, sans-serif; }
        .header { background: linear-gradient(135deg, #28a745, #20c997); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
        .content { padding: 30px; background: #f8f9fa; }
        .payment-success { background: #d4edda; border: 1px solid #c3e6cb; color: #155724; padding: 20px; border-radius: 8px; margin-bottom: 25px; text-align: center; }
        .booking-details { background: white; padding: 20px; margin: 15px 0; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
        .detail-row { display: flex; justify-content: space-between; margin-bottom: 10px; }
        .label { font-weight: bold; color: #495057; }
        .value { color: #212529; }
        .passengers-list { background: #e9ecef; padding: 15px; border-radius: 5px; margin-top: 15px; }
        .passenger { background: white; padding: 10px; margin-bottom: 8px; border-radius: 4px; border-left: 4px solid #28a745; }
        .footer { text-align: center; padding: 25px; color: #6c757d; font-size: 14px; border-top: 1px solid #dee2e6; }
        .cta-button { display: inline-block; background: #007bff; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; margin-top: 15px; }
        .amount { font-size: 24px; font-weight: bold; color: #28a745; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>💳 Payment Successful!</h1>
            <p>Your booking payment has been processed successfully</p>
        </div>
        
        <div class="content">
            <div class="payment-success">
                <h2>✅ Payment Confirmed</h2>
                <p class="amount">₹${booking.totalAmount}</p>
                <p>Transaction completed successfully</p>
            </div>
            
            <div class="booking-details">
                <h3>🎫 Booking Confirmation</h3>
                <div class="detail-row"><span class="label">PNR Number:</span><span class="value">${booking.pnrNumber}</span></div>
                <div class="detail-row"><span class="label">Train:</span><span class="value">${train.trainNumber} - ${train.trainName}</span></div>
                <div class="detail-row"><span class="label">Journey:</span><span class="value">${sourceStation.stationName} → ${destinationStation.stationName}</span></div>
                <div class="detail-row"><span class="label">Date:</span><span class="value">${new Date(booking.journeyDate).toLocaleDateString()}</span></div>
                <div class="detail-row"><span class="label">Class:</span><span class="value">${booking.className || 'N/A'}</span></div>
                <div class="detail-row"><span class="label">Booking Date:</span><span class="value">${new Date(booking.bookingDate).toLocaleDateString()}</span></div>
            </div>
            
            <div class="passengers-list">
                <h4>👥 Passenger Details</h4>
                ${passengers.map(p => `
                    <div class="passenger">
                        <strong>${p.name}</strong> (${p.age}yrs, ${p.gender})
                        ${p.seatNumber ? `<br>Seat: ${p.seatNumber} ${p.coachDesignation || ''}` : '<br>Seat: Will be allocated soon'}
                        <br>Status: <span style="color: #28a745; font-weight: bold;">${p.currentStatus || 'Confirmed'}</span>
                    </div>
                `).join('')}
            </div>
            
            <div style="background: #fff3cd; border: 1px solid #ffeeba; color: #856404; padding: 15px; border-radius: 8px; margin-top: 20px;">
                <h4>📱 Next Steps:</h4>
                <ul style="margin: 10px 0; padding-left: 20px;">
                    <li>Save this email for your records</li>
                    <li>Carry a valid photo ID during travel</li>
                    <li>Arrive at the station 30 minutes before departure</li>
                    <li>Your ticket is confirmed and ready for travel</li>
                </ul>
            </div>
            
            <div style="text-align: center; margin-top: 20px;">
                <a href="#" class="cta-button">View Full Ticket</a>
            </div>
        </div>
        
        <div class="footer">
            <p>Thank you for choosing TrainTicketConnect!</p>
            <p>📧 This is an automated message. Please do not reply to this email.</p>
            <p>🌐 Visit our website for support and updates</p>
        </div>
    </div>
</body>
</html>`;
      
      // Send email using transporter
      const actualRecipient = this.overrideRecipient || userEmail;
      
      const mailOptions = {
        from: process.env.SMTP_USER || 'sabarnakrish@gmail.com',
        to: actualRecipient,
        subject,
        html: htmlContent
      };

      if (this.isDevelopment) {
        console.log(`📧 [DEVELOPMENT] Payment Confirmation Email:`);
        console.log(`📧 To: ${actualRecipient}`);
        console.log(`📧 Subject: ${subject}`);
        console.log(`📧 Content: Payment confirmation for PNR ${booking.pnrNumber}`);
        return true;
      }

      await this.transporter.sendMail(mailOptions);
      return true;
    } catch (error) {
      console.error('Error sending payment confirmation email:', error);
      return false;
    }
  }
  
  // Send payment failure email
  async sendPaymentFailure(failureData: {
    booking: { pnrNumber: string; totalAmount: number };
    train: { trainName: string; trainNumber: string };
    userEmail: string;
    transactionID: string;
    failureReason: string;
  }): Promise<boolean> {
    try {
      const { booking, train, userEmail, transactionID, failureReason } = failureData;
      
      const subject = `💳❌ Payment Failed - PNR ${booking.pnrNumber}`;
      const htmlContent = `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <style>
        .container { max-width: 600px; margin: 0 auto; font-family: Arial, sans-serif; }
        .header { background: linear-gradient(135deg, #dc3545, #c82333); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
        .content { padding: 30px; background: #f8f9fa; }
        .payment-failed { background: #f8d7da; border: 1px solid #f5c6cb; color: #721c24; padding: 20px; border-radius: 8px; margin-bottom: 25px; text-align: center; }
        .booking-details { background: white; padding: 20px; margin: 15px 0; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
        .detail-row { display: flex; justify-content: space-between; margin-bottom: 10px; }
        .label { font-weight: bold; color: #495057; }
        .value { color: #212529; }
        .footer { text-align: center; padding: 25px; color: #6c757d; font-size: 14px; border-top: 1px solid #dee2e6; }
        .cta-button { display: inline-block; background: #007bff; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; margin-top: 15px; }
        .retry-section { background: #d1ecf1; border: 1px solid #bee5eb; color: #0c5460; padding: 20px; border-radius: 8px; margin-top: 20px; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>💳 Payment Failed</h1>
            <p>We encountered an issue processing your payment</p>
        </div>
        
        <div class="content">
            <div class="payment-failed">
                <h2>❌ Payment Unsuccessful</h2>
                <p><strong>Amount:</strong> ₹${booking.totalAmount}</p>
                <p><strong>Reason:</strong> ${failureReason}</p>
                <p><strong>Transaction ID:</strong> ${transactionID}</p>
            </div>
            
            <div class="booking-details">
                <h3>📋 Booking Details</h3>
                <div class="detail-row"><span class="label">PNR Number:</span><span class="value">${booking.pnrNumber}</span></div>
                <div class="detail-row"><span class="label">Train:</span><span class="value">${train.trainNumber} - ${train.trainName}</span></div>
                <div class="detail-row"><span class="label">Amount:</span><span class="value">₹${booking.totalAmount}</span></div>
                <div class="detail-row"><span class="label">Status:</span><span class="value" style="color: #dc3545;">Payment Failed</span></div>
            </div>
            
            <div class="retry-section">
                <h4>🔄 What happens next?</h4>
                <ul style="margin: 10px 0; padding-left: 20px;">
                    <li>Your booking is currently on hold</li>
                    <li>You can retry payment within 30 minutes</li>
                    <li>Check your payment method and try again</li>
                    <li>Contact your bank if the issue persists</li>
                    <li>Seats will be released if payment is not completed</li>
                </ul>
                
                <div style="text-align: center; margin-top: 15px;">
                    <a href="#" class="cta-button">Retry Payment</a>
                </div>
            </div>
            
            <div style="background: #fff3cd; border: 1px solid #ffeeba; color: #856404; padding: 15px; border-radius: 8px; margin-top: 20px;">
                <h4>💡 Common solutions:</h4>
                <ul style="margin: 10px 0; padding-left: 20px;">
                    <li>Check if you have sufficient balance</li>
                    <li>Verify your card details are correct</li>
                    <li>Try a different payment method</li>
                    <li>Contact customer support if needed</li>
                </ul>
            </div>
        </div>
        
        <div class="footer">
            <p>Need help? Contact our support team</p>
            <p>📧 This is an automated message. Please do not reply to this email.</p>
            <p>🌐 Visit our website for support and updates</p>
        </div>
    </div>
</body>
</html>`;
      
      // Send email using transporter
      const actualRecipient = this.overrideRecipient || userEmail;
      
      const mailOptions = {
        from: process.env.SMTP_USER || 'sabarnakrish@gmail.com',
        to: actualRecipient,
        subject,
        html: htmlContent
      };

      if (this.isDevelopment) {
        console.log(`📧 [DEVELOPMENT] Payment Failure Email:`);
        console.log(`📧 To: ${actualRecipient}`);
        console.log(`📧 Subject: ${subject}`);
        console.log(`📧 Content: Payment failure for PNR ${booking.pnrNumber}`);
        return true;
      }

      await this.transporter.sendMail(mailOptions);
      return true;
    } catch (error) {
      console.error('Error sending payment failure email:', error);
      return false;
    }
  }

  // Test email connectivity
  async testEmailConnection(): Promise<boolean> {
    try {
      if (this.isDevelopment) {
        console.log('🔧 Development mode - email connection test skipped');
        return true;
      }
      
      await this.transporter.verify();
      console.log('✅ Email connection test successful');
      return true;
    } catch (error) {
      console.error('❌ Email connection test failed:', error);
      return false;
    }
  }
}

// Export a singleton instance
export const emailService = new EmailService();

// Automatically set override for development testing
if (process.env.NODE_ENV === 'development') {
  emailService.setRecipientOverride('sabarnakrishbalu@gmail.com');
  console.log('🔧 Development mode: All emails will be sent to sabarnakrishbalu@gmail.com');
}