# USER MANUAL: IT INVENTORY TRACKER

**Software Development Capstone at Georgia Gwinnett College**  
**Course:** Software Development Capstone (Dr. B)  
**Authors:** Ricky Wang, Sebastian Londono Escobar  
**Date:** Fall Semester 2026  
**Document Version:** 1.0.0  

*Statement of Academic Attribution:*  
"This project or part of this project was developed as part of the SD Capstone course at GGC under Dr. B."

---

## TABLE OF CONTENTS

1. [Title Page](#user-manual-it-inventory-tracker)
2. [Introduction](#1-introduction)
   - 1.1 Application Overview
   - 1.2 Purpose and Target Audience
   - 1.3 Key Features Summary
3. [System Requirements](#2-system-requirements)
   - 2.1 Hardware Requirements
   - 2.2 Software and Client Environment
4. [Installation and Environment Setup](#3-installation-and-environment-setup)
   - 3.1 Prerequisites
   - 3.2 Step-by-Step Installation
   - 3.3 Environment Variable Configuration
5. [Getting Started](#4-getting-started)
   - 4.1 Launching the Application
   - 4.2 Logging In and Role Authentication
   - 4.3 Navigating the User Interface
6. [Feature-by-Feature Guide](#5-feature-by-feature-guide)
   - 5.1 Inventory Overview and Device Catalog
   - 5.2 Adding and Editing Devices
   - 5.3 Device Assignment and Return Workflow
   - 5.4 Office Format (Visual Floorplan and Room Assignment)
   - 5.5 Ticket Management and Real-Time Chat
   - 5.6 Team Member (User) Management
   - 5.7 Annual Spending Tracker and Budgeting
   - 5.8 Activity Audit Center and Notification Center
   - 5.9 Account Settings and Profile Management
7. [AI Features: Product Finder](#6-ai-features-product-finder)
   - 6.1 Purpose and Setup
   - 6.2 Step-by-Step AI Search Workflow
   - 6.3 Limitations and Accuracy Guidelines
8. [Troubleshooting and Frequently Asked Questions (FAQ)](#7-troubleshooting-and-frequently-asked-questions-faq)
9. [Future Developer Guidance](#8-future-developer-guidance)
   - 8.1 System Architecture Overview
   - 8.2 Technology Stack and Library Versions
   - 8.3 Core Modules and Component Responsibilities
   - 8.4 State Management and Database Synchronization Flow
   - 8.5 Local Development Environment Setup
   - 8.6 Known Issues and Technical Debt
   - 8.7 Recommended Future Improvements
10. [Support, Maintenance, and Contact Information](#9-support-maintenance-and-contact-information)

---

## 1. INTRODUCTION

### 1.1 Application Overview
The IT Inventory Tracker is a full-featured asset management web application built to eliminate spreadsheet chaos and manual tracking in organizational IT operations. It manages physical technology assets (laptops, monitors, workstations, peripherals, and network hardware), tracks lifecycle events, visualizes physical office placement, automates employee equipment requests, and delivers real-time synchronization backed by Google Firebase.

### 1.2 Purpose and Target Audience
- **Purpose:** Provide an intuitive, centralized system to catalog assets, prevent loss, expedite procurement, and oversee department IT budgets without the complexity and licensing costs of heavyweight enterprise suites.
- **Target Audience:**
  1. *IT Administrators and Tech Support Specialists:* Responsible for cataloging equipment, assigning devices to personnel, managing warranties, monitoring spend, and fulfilling equipment tickets.
  2. *General Organization Employees:* Able to view their currently assigned devices, submit requests for new hardware, track approval status, and chat directly with administrators.

### 1.3 Key Features Summary
- **Unified Inventory Registry:** Instant filtering by device type, assignment status, department, and warranty state.
- **Office Format (Visual Spatial Layout):** Interactive 2D floorplan view allowing administrators to position and reassign hardware across physical office zones and conference rooms.
- **Full Ticket Lifecycle with Live Conversation:** User hardware requests with urgency levels, attachments, and built-in chat messaging synced via Firestore.
- **Annual Spending and Budget Analytics:** Interactive monthly bar chart breakdowns with Apple-style floating spending indicators and annual budget threshold tracking.
- **AI-Powered Product Finder:** Multimodal search using the Google Gemini API to analyze device replacement queries, technical specs, or uploaded photos.
- **Real-Time Activity Audit Trail:** Immutable log recording logins, additions, modifications, assignments, and deletions across the organization.

---

## 2. SYSTEM REQUIREMENTS

### 2.1 Hardware Requirements
- **Server / Local Host Machine:**
  - Processor: Dual-core 2.0 GHz or higher (x86_64 or ARM64).
  - RAM: Minimum 4 GB (8 GB recommended for build operations).
  - Storage: Minimum 1 GB available disk space for Node dependencies and build artifacts.
- **End-User Client Device:**
  - Any standard workstation, laptop, or tablet with display resolution of 1280x720 or higher.

### 2.2 Software and Client Environment
- **Server / Host Machine:**
  - Operating System: Windows 10/11, macOS 12+, or modern Linux distribution (Ubuntu 20.04+).
  - Node.js Runtime: Version 20.x LTS or 22.x LTS.
  - Package Manager: npm (v9+) or pnpm (v9+).
- **Web Browser Support:**
  - Google Chrome (v110+), Mozilla Firefox (v110+), Apple Safari (v16+), Microsoft Edge (v110+).
  - JavaScript must be enabled in browser settings.

---

## 3. INSTALLATION AND ENVIRONMENT SETUP

### 3.1 Prerequisites
1. Ensure Node.js (version 20 LTS or higher) is installed. Verify by running:
   ```bash
   node -v
   npm -v
   ```
2. Ensure Git is installed:
   ```bash
   git --version
   ```

### 3.2 Step-by-Step Installation
1. **Clone the Repository:**
   ```bash
   git clone https://github.com/RickyWanggc/software-development-project.git
   cd software-development-project
   ```

2. **Install Dependencies:**
   ```bash
   npm install
   ```

3. **Configure Environment Variables:**
   Create a `.env.local` file in the root directory and define the required Firebase and API credentials:
   ```env
   NEXT_PUBLIC_FIREBASE_API_KEY=your_firebase_api_key
   NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
   NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
   NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
   NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
   NEXT_PUBLIC_FIREBASE_APP_ID=your_app_id
   NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID=your_measurement_id
   GEMINI_API_KEY=your_gemini_api_key_optional
   ```

4. **Run the Development Server:**
   ```bash
   npm run dev
   ```
   Open `http://localhost:3000` in your web browser.

5. **Build for Production:**
   ```bash
   npm run build
   npm run start
   ```

---

## 4. GETTING STARTED

### 4.1 Launching the Application
Navigate to `http://localhost:3000` (or the deployed public URL). If not authenticated, the system presents the login screen.

### 4.2 Logging In and Role Authentication
The application supports two user roles:

| Role | Username / Email | Password | Access Rights |
| :--- | :--- | :--- | :--- |
| **Administrator** | `admin` (or `rwang1@ggc.edu`) | `admin` (or Firebase password) | Full access: Dashboard, Inventory, Activity Center, Office Format, Spending, Tickets, Users |
| **Standard User** | `user` | `user` | View assigned devices, AI Product Finder, Submit Equipment Request, Profile |

*Quick Fill Buttons:* For demonstration and testing purposes, quick fill buttons (`Ricky (Admin)`, `Demo Admin`, `Demo User`) are available at the bottom of the sign-in modal.

### 4.3 Navigating the User Interface
- **Left Sidebar:** Provides links to all primary pages relevant to the logged-in user's role.
- **Top Right Bar:** Contains the real-time Notification Bell and unread counter badge.
- **Theme Toggle:** Located at the bottom of the sidebar to switch between macOS-inspired light and dark modes.

---

## 5. FEATURE-BY-FEATURE GUIDE

### 5.1 Inventory Overview and Device Catalog
- **Viewing Equipment:** Navigate to **Inventory** in the sidebar. Devices are presented in responsive cards or tabular view.
- **Filtering and Search:**
  - Use the top search bar to find assets by serial number, device name, model, or user name.
  - Filter by asset category (Laptops, Monitors, Mobile Devices, Peripherals, Infrastructure).
  - Filter by status (Available, Assigned, Maintenance, Retired).
- **Device Details Modal:** Clicking any item card opens its full inspection panel displaying serial number, warranty expiration, assignment timeline, and physical office room.

### 5.2 Adding and Editing Devices
1. Select **Add Device** from the Inventory header (Admin only).
2. Enter the device specifications:
   - Device Name (e.g., *MacBook Pro 16"*).
   - Category / Type (Dropdown selection).
   - Serial Number and Asset Tag.
   - Initial Status (*Available*, *Assigned*, etc.).
   - Target Room / Zone.
3. Click **Save Device**. The asset is saved to Firestore and instantly synced to the catalog.

### 5.3 Device Assignment and Return Workflow
- **Assigning an Asset:**
  1. Open the device details modal.
  2. Click **Assign to User**.
  3. Select an employee from the dropdown list.
  4. Confirm assignment. The status changes to *Assigned*, an audit log entry is recorded, and a notification is dispatched to the user.
- **Unassigning an Asset:**
  1. Click **Unassign Device** in the modal.
  2. Confirm return. The device status returns to *Available*, and it is removed from the user profile.

### 5.4 Office Format (Visual Floorplan and Room Assignment)
- **Concept:** A visual representation of office spaces (Executive Suites, Hot Desks, Conference Rooms, Server Rooms).
- **Usage:**
  1. Navigate to **Office Format** in the admin sidebar.
  2. View real-time device counts per room.
  3. Drag and drop or select devices to reassign them to specific rooms.

### 5.5 Ticket Management and Real-Time Chat
1. **Submitting a Request (User):**
   - Navigate to **Request a Device**.
   - Select reason, urgency priority, and optional URL or product attachment.
   - Click **Submit Ticket**.
2. **Reviewing and Responding (Admin):**
   - Navigate to **Tickets**.
   - Review pending tickets sorted by submission timestamp and severity.
   - Click **Chat / View Ticket** to open the real-time message dialogue.
   - Send replies or change the status to *Approved* or *Denied*. All messages update across active sessions instantly via Firestore synchronization.

### 5.6 Team Member (User) Management
- Navigate to **Team Members** (Admin only).
- View all registered staff, active statuses, departments, and counts of checked-out hardware.
- Create new user accounts or edit department, job title, and role privileges.

### 5.7 Annual Spending Tracker and Budgeting
- Navigate to **Spending** in the sidebar.
- Select the active budget year from the Apple-styled year selector.
- Review primary metrics cards: Total Year Spending, Monthly Average, and Budget Cap.
- **Hover Micro-Interactions:** Hovering your mouse over any month column reveals a floating Apple-style pill badge displaying the formatted dollar amount without clipping the chart boundary.

### 5.8 Activity Audit Center and Notification Center
- **Activity Center:** Displays a chronological audit feed tracking actions across the system (User Logins, Device Created, Assignment Changed, Device Status Updated).
- **Notification Center:** Click the bell icon in the top header to view unread alerts. Mark individual alerts as read or click *Mark all read*.

### 5.9 Account Settings and Profile Management
- Navigate to **Profile** to review current account credentials, assigned company devices, and contact email.
- Log out securely using the **Sign Out** button in the lower sidebar.

---

## 6. AI FEATURES: PRODUCT FINDER

### 6.1 Purpose and Setup
The **AI Product Finder** assists users and IT specialists in finding exact replacement hardware, recommended vendor links, and approximate pricing when submitting equipment tickets. It is powered by the Google Gemini API.

### 6.2 Step-by-Step AI Search Workflow
1. Navigate to **AI Product Finder** in the sidebar.
2. Enter a natural language query (e.g., *"Ergonomic wireless keyboard with Mac and Windows dual layout under $120"*).
3. *(Optional)* Upload an image of existing hardware or an equipment label.
4. If prompting for API key access, enter a valid Gemini API key (persisted locally in browser storage) or utilize the default environment key.
5. Click **Search**. The system executes analysis and returns:
   - Product name and verified specifications.
   - Direct purchase/vendor link.
   - One-click button to attach the result directly to a new hardware ticket.

### 6.3 Limitations and Accuracy Guidelines
- **Pricing Estimates:** Vendor prices fluctuate; AI pricing estimates must be confirmed at the supplier source before purchase order submission.
- **Image Input Quality:** For image-based recognition, ensure model numbers, ports, and brand emblems are legible and well-lit.
- **Network Dependency:** Requires an active internet connection to communicate with the Gemini API endpoint.

---

## 7. TROUBLESHOOTING AND FREQUENTLY ASKED QUESTIONS (FAQ)

### Frequently Asked Questions
**Q: I pulled latest changes from Git, but my browser does not show the new screens.**  
*A:* Check whether you have two copies of the project folder on your machine (e.g., `Downloads` vs. your primary workspace). Stop the current development terminal with `Ctrl + C`, verify your working directory, and restart with `npm run dev`. Perform a hard refresh in the browser (`Ctrl + F5` or `Cmd + Shift + R`).

**Q: Why can't I see the Admin Dashboard or Spending Tracker?**  
*A:* These tabs are role-restricted to Administrators. Log out and sign in using the `Demo Admin` button or an admin account (`admin` / `admin`).

**Q: Where is my data saved?**  
*A:* The system is connected to Google Cloud Firestore. If Firestore connectivity is disabled or offline, fallback data structures in `lib/data.ts` and local React state ensure uninterrupted offline demo capability.

### Common Error Resolutions
| Error / Issue | Probable Cause | Recommended Resolution |
| :--- | :--- | :--- |
| `Missing or insufficient permissions` | Firebase Firestore Security Rules in test mode or unauthenticated token | Ensure Firebase console Firestore rules permit read/write for authenticated users, or sign in through Firebase Auth. |
| Port 3000 already in use (`EADDRINUSE`) | Another Node.js dev server instance is running in the background | Run `npx kill-port 3000` or terminate the existing Node process using Windows Task Manager / `taskkill /PID <PID> /F`. |
| Script execution disabled on Windows Powershell | Windows execution policy blocks `.ps1` execution | Run scripts via `cmd /c "npm run dev"` or execute `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` in an elevated PowerShell terminal. |

---

## 8. FUTURE DEVELOPER GUIDANCE

### 8.1 System Architecture Overview
The application follows a modern Next.js App Router architecture with client-side state hydration and real-time Firestore listeners.

```
                  ┌─────────────────────────────────────────┐
                  │          Next.js App Router             │
                  │   (app/page.tsx -> components/app-shell)│
                  └────────────────────┬────────────────────┘
                                       │
                 ┌─────────────────────┴─────────────────────┐
                 │                                           │
       ┌─────────▼──────────┐                     ┌──────────▼──────────┐
       │   Client UI Layer  │                     │   Next.js API Layer │
       │  (Tailwind CSS v4, │                     │(app/api/product-    │
       │   Lucide, Base UI) │                     │ finder/route.ts)    │
       └─────────┬──────────┘                     └──────────┬──────────┘
                 │                                           │
       ┌─────────▼───────────────────────────────────────────▼──────────┐
       │                 Unified Store Context Layer                    │
       │                       (lib/store.tsx)                          │
       └───────────────────────────────┬────────────────────────────────┘
                                       │ Real-time onSnapshot & setDoc
                      ┌────────────────▼────────────────┐
                      │   Google Cloud Firestore & Auth │
                      │       (Firebase SDK v12)        │
                      └─────────────────────────────────┘
```

### 8.2 Technology Stack and Library Versions
- **Framework:** Next.js 16.3.3 (React 19.2.4, React DOM 19.2.4)
- **Styling:** Tailwind CSS 4.3.3 with PostCSS and custom Apple glassmorphism styling
- **Backend / BaaS:** Google Firebase 12.19.0 (Firestore, Authentication, Analytics)
- **AI Integration:** Google AI SDK / `@google/genai`
- **Component Primitives:** `@base-ui/react`, `shadcn`, `clsx`, `tailwind-merge`
- **Iconography:** `lucide-react` 1.16.0
- **TypeScript:** Version 5.7.3

### 8.3 Core Modules and Component Responsibilities
- `app/page.tsx`: Entry point mounting `StoreProvider` and toggling between `LoginScreen` and `AppShell`.
- `lib/store.tsx`: Centralized React Context state container managing users, devices, tickets, notifications, office rooms, spending records, and Firestore listeners.
- `lib/firebase.ts`: Firebase client initialization and credentials binding.
- `components/app-shell.tsx`: Master layout holding navigation sidebar, top notification center, and page switcher.
- `components/spending-tracker.tsx`: Annual and monthly expenditure charts with responsive hover pill badges.
- `components/ticket-chat-modal.tsx`: Real-time conversation modal linking requesters and admins.
- `components/office-format-page.tsx`: Spatial 2D floorplan management of room-level device placements.
- `app/api/product-finder/route.ts`: Server-side endpoint routing queries to Google Gemini.

### 8.4 State Management and Database Synchronization Flow
All entity actions follow an optimistic local update pattern combined with remote Firestore persistence:
1. Trigger action in UI (e.g., `replyToTicket(ticketId, message)`).
2. Create message payload with unique ID and ISO timestamp.
3. Call `setDoc(doc(db, "tickets", ticketId), { ...ticket, messages: updatedMessages }, { merge: true })`.
4. Optimistically update local React state for instantaneous UI response.
5. Create parallel audit entry in `activityLogs` collection and dispatch a notification document.

### 8.5 Local Development Environment Setup
1. Fork and clone the repository.
2. Run `npm install`.
3. To test production builds locally, execute `npm run build` (configured to use standard stable compilation).
4. Run `npm run dev` to start hot-module reloading.

### 8.6 Known Issues and Technical Debt
- **Firebase Security Rules:** In development environments, Firestore rules must be kept aligned with production Auth requirements to prevent transient permission rejections.
- **Vercel Analytics Deprecation:** Analytics tags have been removed in favor of direct Firebase Analytics logging to avoid build-time telemetry warnings.

### 8.7 Recommended Future Improvements
1. **Automated Barcode / RFID Hardware Scanning:** Integrate device camera hardware scanners for physical asset intake.
2. **Automated Procurement Purchase Orders:** Connect ticket approvals directly to vendor APIs (e.g., CDW, Dell, Apple Business Manager) for one-click purchasing.
3. **SSO / SAML 2.0 Integration:** Implement enterprise single sign-on (Google Workspace, Microsoft Entra ID / Azure AD).
4. **PDF Asset Tag Export:** Add a utility to generate printable adhesive asset tags with QR codes.

---

## 9. SUPPORT, MAINTENANCE, AND CONTACT INFORMATION

- **Lead Developers:**
  - Ricky Wang (rwang1@ggc.edu)
  - Sebastian Londono Escobar (slondonoescobar@ggc.edu)
- **Institution:** Georgia Gwinnett College (GGC)
- **Course:** Software Development Capstone — Senior Project
- **Faculty Advisor:** Dr. B
- **Source Code Repository:** [GitHub - RickyWanggc/software-development-project](https://github.com/RickyWanggc/software-development-project)
- **Manual Version:** 1.0.0 (Release Build)
