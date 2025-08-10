# Overview

This is an IRCTC (Indian Railway Catering and Tourism Corporation) clone - a comprehensive railway booking platform built with React and Express. The application provides train ticket booking, PNR status checking, hotel reservations, meal ordering, and travel package services. It mimics the functionality of India's official railway booking system with features like user authentication, booking management, and various travel-related services.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture

The frontend is built using React with TypeScript, leveraging a modern component-based architecture:

- **UI Framework**: React with TypeScript for type safety and better development experience
- **Styling**: Tailwind CSS with shadcn/ui component library for consistent, accessible UI components
- **Routing**: Wouter for lightweight client-side routing
- **State Management**: TanStack React Query for server state management and caching
- **Form Handling**: React Hook Form with Zod validation for robust form management
- **Build Tool**: Vite for fast development and optimized production builds

The application uses a modular component structure with reusable UI components, custom hooks for shared logic, and utility functions for common operations.

## Backend Architecture

The backend follows a REST API architecture using Express.js:

- **Runtime**: Node.js with Express framework
- **Language**: TypeScript with ES modules for modern JavaScript features
- **Database ORM**: Drizzle ORM for type-safe database operations
- **Database**: PostgreSQL with Neon serverless database provider
- **Storage Layer**: Abstracted storage interface with both in-memory and database implementations
- **Session Management**: Express sessions with PostgreSQL session store

The server implements a clean separation of concerns with dedicated modules for routing, storage abstraction, and development tooling.

## Data Storage Solutions

The application uses a dual storage approach:

- **Development Storage**: In-memory storage implementation for rapid development and testing
- **Production Database**: PostgreSQL database with Drizzle ORM for type-safe schema management
- **Session Storage**: PostgreSQL-backed session storage for user authentication
- **Static Data**: JSON files for reference data like train schedules, stations, hotels, and meal options

Database migrations are managed through Drizzle Kit, ensuring schema consistency across environments.

## Authentication and Authorization

The authentication system uses session-based authentication:

- **Session Management**: Express sessions with secure cookie handling
- **User Storage**: Database-backed user management with encrypted passwords
- **Authorization Context**: React context for managing authentication state across components
- **Protected Routes**: Component-level authentication checks for restricted features

## External Dependencies

### Database and Backend Services
- **Neon Database**: Serverless PostgreSQL database for production data storage
- **Drizzle ORM**: Type-safe database operations and schema management
- **Express Session Store**: PostgreSQL-backed session persistence

### Frontend Libraries and Frameworks
- **React Query**: Server state management, caching, and data synchronization
- **Radix UI**: Accessible, unstyled UI component primitives
- **shadcn/ui**: Pre-built component library built on Radix UI and Tailwind CSS
- **React Hook Form**: Form state management and validation
- **Zod**: Runtime type validation and schema definition
- **Tailwind CSS**: Utility-first CSS framework for responsive design

### Development and Build Tools
- **Vite**: Development server and build tool with HMR support
- **TypeScript**: Static type checking and enhanced developer experience
- **ESBuild**: Fast JavaScript bundling for production builds
- **Replit Integration**: Development environment integration with runtime error handling

### UI and Styling
- **Lucide React**: Icon library for consistent iconography
- **Class Variance Authority**: Utility for managing conditional CSS classes
- **Embla Carousel**: Touch-friendly carousel component
- **Date-fns**: Date manipulation and formatting utilities

The application is designed to be modular and extensible, with clear separation between development and production configurations, comprehensive type safety, and a focus on user experience through responsive design and accessibility features.