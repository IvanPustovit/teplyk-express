# Overview

This is a local delivery platform application for the Teplichka territorial community in Ukraine. The application connects local businesses and service providers with customers, enabling efficient ordering and delivery of goods and services within the community. It features a modern web interface built with React and TypeScript, a REST API backend with Express.js, and uses PostgreSQL for data persistence with Drizzle ORM for database management.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture
The client application uses React with TypeScript, utilizing the "new-york" style variant of shadcn/ui components. The frontend employs a single-page application (SPA) architecture with Wouter for client-side routing. Key architectural decisions include:

- **Component System**: Extensive use of Radix UI primitives through shadcn/ui for consistent, accessible UI components
- **State Management**: TanStack Query for server state management and caching, providing efficient data fetching and synchronization
- **Styling**: Tailwind CSS with CSS custom properties for theming, enabling consistent design system implementation
- **Build System**: Vite for fast development and optimized production builds

## Backend Architecture
The server implements a REST API using Express.js with TypeScript support. The architecture follows a layered approach:

- **Storage Layer**: Abstract storage interface (`IStorage`) with in-memory implementation for development, designed to be easily replaceable with database-backed storage
- **Route Layer**: Express routes handling HTTP requests and responses, with structured error handling
- **Data Validation**: Zod schemas for runtime type validation and data transformation
- **Development Setup**: Custom Vite integration for seamless full-stack development experience

## Database Design
The application uses PostgreSQL with Drizzle ORM for type-safe database operations. The schema includes:

- **Users**: Authentication and user management with role-based access (customer, partner, admin)
- **Categories**: Product/service categorization with multilingual support (Ukrainian/English)
- **Partners**: Local business information including ratings, delivery times, and operational details
- **Products**: Item catalog with pricing, descriptions, and availability
- **Orders**: Complete order management with status tracking and history
- **Order Items**: Detailed order line items for accurate order fulfillment

## Authentication & Authorization
The application implements a role-based access control system:
- **Customer Role**: Basic users who can browse and place orders
- **Partner Role**: Business owners who can manage their products and orders
- **Admin Role**: System administrators with full access

## Real-time Features
Order tracking functionality provides customers with real-time updates on their order status, from confirmation through delivery completion.

# External Dependencies

## Core Technologies
- **Database**: PostgreSQL with Neon serverless hosting for scalable cloud database management
- **ORM**: Drizzle ORM for type-safe database operations and migrations
- **UI Framework**: React with TypeScript for type safety and developer experience
- **Component Library**: Radix UI primitives via shadcn/ui for accessible, customizable components

## Development Tools
- **Build System**: Vite for fast development server and optimized production builds
- **Routing**: Wouter for lightweight client-side routing
- **Styling**: Tailwind CSS for utility-first styling approach
- **State Management**: TanStack Query for server state management and caching
- **Form Handling**: React Hook Form with Hookform Resolvers for form validation
- **Validation**: Zod for runtime schema validation and type inference

## Deployment & Hosting
- **Platform**: Replit for development environment with specialized plugins for error handling and development tooling
- **Session Management**: PostgreSQL-backed session storage using connect-pg-simple for scalable session management
- **Asset Management**: Vite-based asset optimization and bundling for production deployment

## Localization
The application supports bilingual content (Ukrainian and English) at the database level, with Ukrainian as the primary language for the local community focus.