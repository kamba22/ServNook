# ServNook: Geo-Spatial Service Discovery Platform

A professional-grade, full-stack MERN mobile application developed as a graduation project at Altınbaş University. ServNook is designed to bridge the gap between international residents and local service providers in Istanbul through high-performance, location-aware technology.

##  Core Functionalities
- **Proximity-Based Discovery:** Leverages MongoDB's `2dsphere` indexing and `$near` operators to calculate Great-Circle distance via the Haversine formula, ensuring users find the closest help.
- **Secure Authentication & Verification:** Features a multi-stage security flow including JWT-based stateless sessions, bcrypt password hashing, and a dedicated NodeMailer SMTP email verification system.
- **Provider Management Suite:** A robust dashboard for service providers to track bookings, view real-time revenue analytics, and manage service availability.
- **Atomic Financial Transactions:** Implements MongoDB `$inc` operators to manage earnings, preventing race conditions during simultaneous booking completions.
- **In-App Messaging:** A RESTful polling-based communication system with real-time unread count logic to facilitate safe peer-to-peer coordination.

##  Technical Architecture
- **Frontend:** React Native with Expo SDK and Tailwind CSS for cross-platform UI/UX.
- **Backend:** Node.js & Express.js architecture following the MVC (Model-View-Controller) design pattern.
- **Database:** MongoDB Atlas (NoSQL) utilizing BSON serialization for JSON-native performance.
- **Network:** Ngrok reverse-proxy tunneling to enable local development server access for physical mobile hardware.

##  Repository Structure
- `/backend`: Express.js server logic, Mongoose models, and API routes.
- `/app`: React Native components, navigation logic, and state management.