# 🚄 TrainTicketConnect - Complete Railway Booking System

A comprehensive train booking system built with React, Node.js, and PostgreSQL, implementing complete IRCTC functionality including train booking, e-catering, hotel reservations, and email notifications.

## 🌟 Features

### 🚂 Core Train Booking
- **Train Search & Booking**: Search trains by route, date, class
- **Real-time Seat Availability**: Live availability checking
- **Multiple Classes**: 1A, 2A, 3A, SL, CC, 2S support
- **PNR Status Checking**: Real-time booking status
- **Tatkal Booking**: Emergency booking system
- **Quota Management**: General, Ladies, Senior Citizen, Defence quotas

### 📧 Email Notification System
- **Booking Confirmations**: Automated email confirmations with professional templates
- **Cancellation Notifications**: Email alerts for cancelled bookings
- **Journey Reminders**: Pre-travel reminder emails
- **Welcome Emails**: New user onboarding emails
- **Refund Confirmations**: Email notifications for refund processing
- **Email Override**: Development mode for testing (redirects all emails)

### 🍽️ E-Catering System
- **Vendor Management**: Multi-vendor food ordering
- **Station-wise Delivery**: Food delivery at train stations
- **Menu Categories**: South Indian, North Indian, Chinese, Snacks, etc.
- **Order Tracking**: Real-time order status updates
- **Rating & Reviews**: Customer feedback system

### 🏨 Hotel Booking
- **Railway Hotels**: Retiring rooms and guest houses
- **Private Hotels**: Partner hotel bookings
- **Room Types**: Single, Double, Twin, Suite, Family rooms
- **Dynamic Pricing**: Weekend and seasonal pricing
- **Guest Management**: Multiple guest support

### 👤 User Management
- **Secure Authentication**: JWT-based auth with session management
- **Profile Management**: Complete user profiles
- **Wallet System**: Digital wallet for payments
- **Booking History**: Complete transaction history with segregated views
- **Account Security**: Password hashing, account lockout, login attempt tracking

### 💳 Payment & Booking Management
- **Multiple Payment Methods**: UPI, Cards, Net Banking, Wallets
- **Booking History**: Active and cancelled booking segregation
- **Ticket Downloads**: PDF ticket generation
- **Refund Management**: Automated refund processing
- **Booking Cancellation**: Easy cancellation with email notifications

## 🛠️ Technology Stack

### Frontend
- **React 18** with TypeScript
- **Wouter** for routing
- **TailwindCSS** for styling
- **Radix UI** components
- **React Hook Form** for forms
- **Lucide Icons** for iconography

### Backend
- **Node.js** with Express.js
- **TypeScript** for type safety
- **PostgreSQL** database with Drizzle ORM
- **Nodemailer** for email notifications (Gmail SMTP)
- **bcrypt** for password hashing
- **JWT** for authentication

### Database
- **PostgreSQL** with comprehensive schema
- **Drizzle ORM** for database operations
- **Multi-connection fallback** for reliability

## � Prerequisites

Before setting up the project, ensure you have:

- **Node.js** (v18 or higher) - [Download here](https://nodejs.org/)
- **PostgreSQL** (v13 or higher) - [Download here](https://www.postgresql.org/download/)
- **Git** - [Download here](https://git-scm.com/)
- **Gmail Account** (for email notifications)

## 🚀 Installation & Setup

### 1. Clone the Repository

```bash
git clone <your-repository-url>
cd TrainTicketConnect
```

### 2. Install Dependencies

```bash
# Install all dependencies (both client and server)
npm install
```

### 3. Database Setup

#### Option A: Using pgAdmin (Recommended)

1. **Install pgAdmin** - [Download here](https://www.pgadmin.org/download/)

2. **Open pgAdmin** and connect to your PostgreSQL server

3. **Create Database:**
   - Right-click on "Databases" → "Create" → "Database"
   - Database name: `trainticket`
   - Owner: `postgres` (or your PostgreSQL user)
   - Click "Save"

#### Option B: Using Command Line

```bash
# Connect to PostgreSQL (replace 'postgres' with your username)
psql -U postgres -h localhost

# Create database
CREATE DATABASE trainticket;

# Connect to the new database
\c trainticket;

# Exit psql
\q
```

#### Database Configuration Options

The application supports multiple PostgreSQL configurations:

- Default: `postgresql://postgres:postgres@localhost:5432/trainticket`
- Alternative port: `postgresql://postgres:postgres@localhost:5433/trainticket`
- Custom password: `postgresql://postgres:yourpassword@localhost:5432/trainticket`

### 4. Environment Configuration

1. **Copy the example environment file:**
   ```bash
   cp .env.example .env
   ```

2. **Update `.env` file with your configuration:**
   ```env
   # Database Configuration
   DATABASE_URL=postgresql://postgres:yourpassword@localhost:5432/trainticket
   
   # Email Configuration (Gmail)
   SMTP_HOST=smtp.gmail.com
   SMTP_PORT=465
   SMTP_USER=youremail@gmail.com
   SMTP_PASS=your_app_password_here
   SMTP_FROM=TrainTicketConnect <noreply@trainticketconnect.com>
   
   # Application Settings
   NODE_ENV=development
   PORT=3000
   
   # Security Keys (generate secure random strings)
   JWT_SECRET=your_jwt_secret_key_here_make_it_long_and_secure
   SESSION_SECRET=your_session_secret_here_also_make_it_secure
   ```

### 5. Gmail App Password Setup (Required for Email Notifications)

1. **Enable 2-Factor Authentication** on your Google Account
2. **Generate App Password:**
   - Go to [Google Account Settings](https://myaccount.google.com/)
   - Security → 2-Step Verification → App passwords
   - Select "Mail" and your device
   - Copy the 16-character password (no spaces)
   - Use this as `SMTP_PASS` in your `.env` file

### 6. Build the Application

```bash
# Build both client and server
npm run build
```

## 🚀 Running the Application

### Development Mode

```bash
# Start development server (with hot reload)
npm run dev
```

This will start:
- **Frontend**: http://localhost:5173 (Vite dev server)
- **Backend**: http://localhost:3000 (Express server)
- **Email Mode**: Development (emails logged to console, redirected to sabarnakrishbalu@gmail.com)

### Production Mode

```bash
# Build and start production server
npm run build
npm start
```

## 📧 Email System Features

### Development Mode
- All emails are logged to console for debugging
- Automatic recipient override to `sabarnakrishbalu@gmail.com` for testing
- Professional HTML email templates with gradients and responsive design

### Production Mode
- Real emails sent via Gmail SMTP with SSL (port 465)
- Beautiful email templates for all booking actions
- Comprehensive email tracking and error handling

### Email Types
1. **Booking Confirmation** - Detailed booking information with journey details
2. **Booking Cancellation** - Cancellation confirmation with refund information
3. **Status Updates** - PNR status change notifications
4. **Journey Reminders** - 24-hour before travel reminders
5. **Refund Confirmations** - Payment refund processing notifications
6. **Welcome Emails** - New user onboarding emails

## 🔧 Development Commands

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build

# Start production server
npm start

# Run TypeScript compiler
npm run build:server

# Build client only
npm run build:client
```

## 📁 Project Structure

```
TrainTicketConnect/
├── client/                 # React frontend
│   ├── src/
│   │   ├── components/     # React components (Header, Footer, BookingModal, etc.)
│   │   ├── pages/          # Page components (Home, BookingHistory, etc.)
│   │   ├── hooks/          # Custom React hooks (useAuth, useToast)
│   │   ├── data/           # Static data files (hotels, meals, packages)
│   │   └── utils/          # Utility functions
├── server/                 # Express backend
│   ├── services/           # Business logic services
│   │   ├── emailService.ts # Email handling with professional templates
│   │   ├── bookingService.ts # Booking operations
│   │   ├── trainService.ts # Train search and management
│   │   └── otherServices.ts # Hotel, meal services
│   ├── controllers/        # Route controllers
│   ├── utils/              # Server utilities
│   └── routes.ts           # API routes
├── shared/                 # Shared types and schemas
│   └── schema.ts           # Database schema with Drizzle ORM
└── .env                    # Environment configuration
```

## � Testing the Setup

### 1. Health Check

Visit: http://localhost:3000/api/health

Should return:
```json
{
  "status": "ok",
  "database": {
    "connected": true
  }
}
```

### 2. Test Email Configuration

```bash
# Test email sending
curl -X POST http://localhost:3000/api/email/test \
  -H "Content-Type: application/json" \
  -d '{"recipient": "your-email@gmail.com"}'
```

### 3. Frontend Access

Visit: http://localhost:5173 (development) or http://localhost:3000 (production)

## 🗃️ Database Schema

The application uses comprehensive PostgreSQL schema with:

- **users** - User accounts with security features
- **trains** - Train information and schedules
- **stations** - Railway stations with codes
- **bookings** - Ticket bookings with PNR system
- **passengers** - Passenger details with preferences
- **train_classes** - Seat classes (1A, 2A, 3A, SL, etc.)
- **routes** - Train routes between stations
- **user_sessions** - Session management
- **system_configurations** - Application settings

## 🔐 Security Features

- **Password Hashing** using bcrypt with salt
- **JWT Authentication** for API security
- **Session Management** with secure tokens and expiry
- **Account Lockout** after failed login attempts (5 attempts, 30-min lockout)
- **Input Validation** on all user inputs
- **Email Verification** system ready
- **Two-Factor Authentication** ready (infrastructure in place)

## 🛠️ Troubleshooting

### Common Issues:

1. **Database Connection Failed:**
   - Check if PostgreSQL is running: `pg_ctl status`
   - Verify database exists: `psql -l | grep trainticket`
   - Check credentials in `.env` file
   - Try alternative ports (5432 or 5433)

2. **Email Not Sending:**
   - Verify Gmail App Password (16 characters, no spaces)
   - Check 2-Factor Authentication is enabled on Gmail
   - Ensure `NODE_ENV=development` for testing mode
   - Check console logs for email debugging information

3. **Port Already in Use:**
   - Change `PORT` in `.env` file
   - Kill existing processes: `taskkill /f /im node.exe` (Windows) or `killall node` (Mac/Linux)

4. **Build Errors:**
   - Clear node_modules: `rm -rf node_modules && npm install`
   - Clear build cache: `rm -rf dist`
   - Check TypeScript errors: `npx tsc --noEmit`

### Debug Information:

The application provides extensive logging:
- Database connection attempts with fallback
- Email sending with recipient override in development
- Booking operations with detailed user feedback
- Error handling with user-friendly messages

## 🚀 Production Deployment

For production deployment:

1. **Environment Variables:**
   ```env
   NODE_ENV=production
   DATABASE_URL=<production-database-url>
   SMTP_USER=<production-email>
   SMTP_PASS=<production-app-password>
   JWT_SECRET=<secure-random-string>
   SESSION_SECRET=<secure-random-string>
   ```

2. **Build:**
   ```bash
   npm run build
   ```

3. **Start:**
   ```bash
   npm start
   ```

## 🎯 Key Features Implemented

### ✅ **Completed Features:**
- ✅ Complete train booking system with PNR generation
- ✅ Professional email notification system with Gmail SMTP
- ✅ User authentication with security features
- ✅ Booking history with active/cancelled segregation
- ✅ PDF ticket download functionality
- ✅ Hotel and meal booking integration
- ✅ Real-time train search and availability
- ✅ Responsive UI with modern design
- ✅ Database with comprehensive schema
- ✅ Error handling and user feedback

### 🔄 **Ready for Enhancement:**
- Admin panel functionality (routes available)
- Payment gateway integration
- Real-time seat availability
- Mobile app support
- Advanced reporting

## 📞 Support

For issues and questions:

1. Check this README for setup instructions
2. Review the troubleshooting section
3. Check console logs for debugging information
4. Open an issue on GitHub

## 🎯 Quick Start (TL;DR)

```bash
# 1. Clone and install
git clone <repo-url> && cd TrainTicketConnect && npm install

# 2. Setup PostgreSQL database 'trainticket'

# 3. Configure .env file with database and Gmail credentials

# 4. Build and run
npm run build && npm run dev

# 5. Visit http://localhost:5173
```

## 🔗 Important URLs

- **Frontend (Dev)**: http://localhost:5173
- **Backend API**: http://localhost:3000
- **Health Check**: http://localhost:3000/api/health
- **Email Test**: http://localhost:3000/api/email/test

---

**Happy Coding! 🚂✨**

*Built with ❤️ for seamless train travel booking experience*

### Backend
- **Node.js** with Express
- **TypeScript** for type safety
- **Drizzle ORM** for database operations
- **PostgreSQL** as primary database
- **JWT** for authentication

### Database Schema
- **Comprehensive IRCTC Schema**: Complete railway system modeling
- **30+ Tables**: Users, Trains, Stations, Bookings, Hotels, E-catering
- **Foreign Key Constraints**: Data integrity enforcement
- **Optimized Indexes**: Fast query performance

## 🚀 Quick Start

### Prerequisites
- **Node.js 18+**
- **PostgreSQL 14+**
- **Git**

### 1. Clone Repository
```bash
git clone <your-repo-url>
cd TrainTicketConnect
```

### 2. Install PostgreSQL
Follow the detailed guide: [POSTGRESQL_SETUP.md](./POSTGRESQL_SETUP.md)

**Quick Setup:**
1. Download PostgreSQL from https://www.postgresql.org/download/
2. Install with password for 'postgres' user
3. Create database and user:
```sql
psql -U postgres
CREATE DATABASE trainticket;
CREATE USER trainuser WITH PASSWORD 'your_password';
GRANT ALL PRIVILEGES ON DATABASE trainticket TO trainuser;
```

### 3. Configure Environment
```bash
# Copy environment template
cp .env.example .env

# Edit .env file with your database credentials
DATABASE_URL=postgresql://trainuser:your_password@localhost:5432/trainticket
```

### 4. Run Setup Script
**Windows:**
```cmd
setup-database.bat
```

**Linux/Mac:**
```bash
chmod +x setup-database.sh
./setup-database.sh
```

**Manual Setup:**
```bash
npm install
npm run db:push
npm run db:seed
npm run dev
```

### 5. Open Application
- Frontend: http://localhost:3000
- Backend API: http://localhost:3000/api

## 📊 Database Schema Overview

### Core Railway Tables
- `railway_zones` - Railway administrative zones
- `stations` - Railway stations with facilities
- `trains` - Train master data
- `train_schedules` - Detailed train timings
- `train_classes` - Class types (1A, 2A, etc.)
- `seat_availability` - Real-time seat availability

### Booking System
- `bookings` - Main booking records
- `passengers` - Passenger details
- `payments` - Payment transactions
- `quotas` - Quota management

### E-Catering System
- `ecatering_vendors` - Food vendors
- `menu_items` - Food menu with pricing
- `ecatering_orders` - Food orders
- `station_vendor_mapping` - Vendor-station relationships

### Hotel System
- `hotels` - Hotel master data
- `room_types` - Room categories
- `hotel_rooms` - Individual room inventory
- `hotel_bookings` - Hotel reservations

## 🔧 Configuration

### Database Configuration
```env
# Local PostgreSQL
DATABASE_URL=postgresql://trainuser:password@localhost:5432/trainticket

# Cloud PostgreSQL (Supabase)
DATABASE_URL=postgresql://postgres:password@db.project.supabase.co:5432/postgres

# Railway
DATABASE_URL=postgresql://postgres:password@containers-us-west-xxx.railway.app:5432/railway
```

### Environment Variables
```env
NODE_ENV=development
PORT=3000
JWT_SECRET=your_jwt_secret_here
SESSION_SECRET=your_session_secret_here
```

## 📚 API Documentation

### Train APIs
```
GET    /api/trains                    # Get all trains
GET    /api/trains/search             # Search trains
GET    /api/trains/:id                # Get train details
GET    /api/stations                  # Get all stations
GET    /api/stations/search           # Search stations
```

### Booking APIs
```
POST   /api/bookings                  # Create booking
GET    /api/bookings/pnr/:pnr         # Get booking by PNR
GET    /api/bookings/user/:userId     # Get user bookings
PUT    /api/bookings/:id/cancel       # Cancel booking
```

### E-Catering APIs
```
GET    /api/ecatering/vendors         # Get vendors
GET    /api/ecatering/menu/:vendorId  # Get vendor menu
POST   /api/ecatering/orders          # Place food order
GET    /api/ecatering/orders/:id      # Get order details
```

### Hotel APIs
```
GET    /api/hotels                    # Get all hotels
GET    /api/hotels/:id                # Get hotel details
POST   /api/hotels/bookings           # Create hotel booking
GET    /api/hotels/bookings/:id       # Get booking details
```

## 🗄️ Database Management

### Common Commands
```bash
# Generate migrations
npm run db:generate

# Push schema to database
npm run db:push

# Seed database with sample data
npm run db:seed

# Reset database (drop + recreate + seed)
npm run db:reset
```

### Direct PostgreSQL Access
```bash
# Connect to database
psql -U trainuser -d trainticket -h localhost

# Common queries
\dt                                    # List tables
SELECT * FROM trains LIMIT 5;         # View trains
SELECT * FROM bookings LIMIT 5;       # View bookings
SELECT * FROM users;                   # View users
```

## 🔐 Security Features

- **Password Hashing**: bcrypt with salt
- **JWT Authentication**: Secure token-based auth
- **SQL Injection Prevention**: Parameterized queries
- **Input Validation**: Comprehensive input sanitization
- **Rate Limiting**: API rate limiting
- **CORS Configuration**: Cross-origin request handling

## 🚀 Production Deployment

### Database Setup
1. **Cloud PostgreSQL**: Recommended services:
   - Supabase (Free tier available)
   - Railway ($5/month)
   - AWS RDS
   - Google Cloud SQL

2. **Environment Configuration**:
```env
NODE_ENV=production
DATABASE_URL=postgresql://user:pass@host:5432/db
JWT_SECRET=production_jwt_secret
```

3. **Deployment Steps**:
```bash
# Build application
npm run build

# Start production server
npm start
```

## 📈 Performance Optimization

### Database Indexes
- Train search optimization
- Station lookup indexes
- Booking date range indexes
- User booking history indexes

### Caching Strategy
- Train schedules caching
- Station data caching
- Fare calculation caching
- User session caching

## 🤝 Contributing

1. Fork the repository
2. Create feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open Pull Request

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🆘 Support

### Common Issues
1. **Database Connection Failed**:
   - Check PostgreSQL is running
   - Verify credentials in .env file
   - Ensure database exists

2. **Schema Push Failed**:
   - Check database permissions
   - Verify connection string format
   - Review error logs

3. **Seeding Failed**:
   - Ensure schema is pushed first
   - Check for existing data conflicts
   - Verify foreign key constraints

### Getting Help
- 📧 Email: support@trainticketconnect.com
- 🐛 Issues: GitHub Issues
- 💬 Discord: [Join our community]
- 📖 Docs: [Full Documentation]

---

**🚄 Built with ❤️ for the Indian Railway System**