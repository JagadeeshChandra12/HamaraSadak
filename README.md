# 🛣️ Pothole Reporter

**AI-powered Civic Issue Detection & Fix Tracking System**

A full-stack web application that empowers citizens to report potholes anonymously, tracks municipal responses, and provides transparent verification of fixes. Built for Smart India Hackathon.

![Pothole Reporter](https://img.shields.io/badge/Built%20for-Smart%20India%20Hackathon-blue)
![React](https://img.shields.io/badge/React-18.2.0-61DAFB?logo=react)
![Node.js](https://img.shields.io/badge/Node.js-Express-green?logo=node.js)

---

## ✨ Features

### 👥 Citizen Features
- **Anonymous Reporting**: Report potholes without creating an account
- **Auto-Geolocation**: Automatically captures location from GPS/EXIF data
- **Photo Upload**: Upload high-quality photos of damaged roads
- **Live Tracking**: Real-time updates on report status
- **Interactive Map**: View all reports on an interactive map with status indicators
- **Upvote & Flag**: Community-driven quality control

### 🏛️ Municipality Features
- **Token-Based Access**: Simple token authentication for municipal staff
- **Dashboard**: Comprehensive dashboard with analytics and metrics
- **Status Management**: Update report status (Open → In Progress → Fixed)
- **Fix Verification**: Upload fix photos with automatic location verification
- **Area Filtering**: Filter reports by municipality area
- **Real-time Updates**: Instant notifications of new reports

### 🎨 UI/UX Features
- **Dark/Light Theme**: Toggle between themes seamlessly
- **Responsive Design**: Works perfectly on desktop, tablet, and mobile
- **Smooth Animations**: Framer Motion powered transitions
- **Modern UI**: TailwindCSS with premium design components
- **Live Updates**: Socket.IO for real-time synchronization

---

## 🏗️ Tech Stack

### Frontend
- **React 18** with Vite
- **TailwindCSS** for styling
- **Leaflet.js** for interactive maps
- **Framer Motion** for animations
- **Socket.IO Client** for real-time updates
- **Axios** for API calls
- **React Router** for navigation

### Backend
- **Node.js** with Express.js
- **Socket.IO** for WebSocket connections
- **Multer** for file uploads
- **CORS** enabled for cross-origin requests
- **REST API** proxy layer to friend's DB API

### Database Integration
- **MongoDB Atlas** (handled by friend)
- REST API endpoints for CRUD operations
- Automatic proximity verification for fixes

---

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ and npm
- Git

### Installation

1. **Clone the repository**
   ```bash
   git clone <your-repo-url>
   cd HamaraSadak
   ```

2. **Install dependencies**
   ```bash
   npm run install:all
   ```
   Or manually:
   ```bash
   npm install
   cd frontend && npm install
   cd ../backend && npm install
   ```

3. **Configure environment variables**

   Create `backend/.env`:
   ```env
   PORT=3001
   FRONTEND_URL=http://localhost:5173
   DB_API_URL=http://localhost:3002
   ```

   Create `frontend/.env` (optional):
   ```env
   VITE_API_URL=http://localhost:3001
   ```

4. **Create uploads directory**
   ```bash
   mkdir backend/uploads
   ```

5. **Start the development servers**

   **Option 1: Run both simultaneously**
   ```bash
   npm run dev
   ```

   **Option 2: Run separately**
   ```bash
   # Terminal 1 - Backend
   npm run dev:backend

   # Terminal 2 - Frontend
   npm run dev:frontend
   ```

6. **Open your browser**
   - Frontend: http://localhost:5173
   - Backend API: http://localhost:3001

---

## 📱 Usage

### For Citizens

1. **Report a Pothole**
   - Navigate to `/report`
   - Upload a photo of the pothole
   - Allow location access (or manually enter)
   - Add optional description
   - Submit and receive a tracking token

2. **View Reports on Map**
   - Go to `/map`
   - See all reports with color-coded status:
     - 🔴 Red = Open
     - 🟡 Yellow = In Progress
     - 🟢 Green = Fixed
   - Click markers to view details
   - Upvote or flag reports

### For Municipalities

1. **Login**
   - Go to `/municipality/login`
   - Use demo tokens: `admin123` or `admin456`

2. **Dashboard**
   - View analytics and metrics
   - Filter reports by status
   - Click any report to view details

3. **Update Status**
   - Mark reports as "In Progress"
   - Upload fix photo with location
   - System automatically verifies proximity
   - Mark as "Fixed" when complete

---

## 🔌 Database API Integration

The backend acts as a proxy layer to your friend's MongoDB API. Configure the `DB_API_URL` in `backend/.env` to point to your friend's database API endpoints.

### Expected DB API Endpoints

```
POST   /db/reports              - Create new report
GET    /db/reports              - Get all reports
POST   /db/reports/:id/upvote   - Upvote a report
POST   /db/reports/:id/flag     - Flag a report
POST   /db/reports/:id/fix      - Submit fix with photo
POST   /db/reports/:id/status   - Update report status
GET    /db/hotspots             - Get hotspot data
GET    /db/admin/reports        - Get admin analytics
```

**Note**: The current implementation uses in-memory storage for development. Replace with actual DB API calls in production.

---

## 🗂️ Project Structure

```
HamaraSadak/
├── frontend/
│   ├── src/
│   │   ├── components/       # Reusable components
│   │   │   ├── Navbar.jsx
│   │   │   └── Footer.jsx
│   │   ├── pages/            # Page components
│   │   │   ├── Home.jsx
│   │   │   ├── Report.jsx
│   │   │   ├── MapView.jsx
│   │   │   ├── MunicipalityLogin.jsx
│   │   │   └── MunicipalityDashboard.jsx
│   │   ├── context/          # React contexts
│   │   │   └── ThemeContext.jsx
│   │   ├── App.jsx           # Main app component
│   │   ├── main.jsx          # Entry point
│   │   └── index.css         # Global styles
│   ├── package.json
│   ├── vite.config.js
│   └── tailwind.config.js
├── backend/
│   ├── server.js             # Express server
│   ├── uploads/              # Uploaded images
│   ├── .env.example
│   └── package.json
├── package.json              # Root package.json
├── .gitignore
└── README.md
```

---

## 🚢 Deployment

### Frontend (Vercel/Netlify)

1. Build the frontend:
   ```bash
   cd frontend
   npm run build
   ```

2. Deploy the `dist` folder to Vercel or Netlify

3. Set environment variable:
   - `VITE_API_URL` = your backend URL

### Backend (Render/Railway)

1. Push to GitHub

2. Connect to Render/Railway

3. Set environment variables:
   - `PORT` = 3001 (or auto-assigned)
   - `FRONTEND_URL` = your frontend URL
   - `DB_API_URL` = your friend's DB API URL

4. Add build command: `npm install`

5. Add start command: `npm start`

---

## 🧪 Testing

### Demo Municipality Tokens
- `admin123` - City Municipality
- `admin456` - Suburban District

### Test Flow
1. Report a pothole with photo
2. View it on the map
3. Login as municipality
4. Update status to "In Progress"
5. Upload fix photo
6. Mark as "Fixed"
7. Verify on map (green marker)

---

## 🎯 Hackathon Highlights

✅ **Smart India Domain**: Civic Tech / Smart Governance  
✅ **Real-time Features**: Socket.IO live updates  
✅ **Transparency**: Public verification of fixes  
✅ **Scalable**: Can extend to other civic issues  
✅ **Modern Tech**: Latest React, Node.js, WebSockets  
✅ **Beautiful UI**: Premium design with animations  
✅ **Mobile-Friendly**: Responsive across all devices  

---

## 👥 Team Roles

| Member | Role | Responsibilities |
|--------|------|------------------|
| **P1** | Report Frontend Lead | Report submission UI, image upload, geolocation |
| **P2** | Map & Viewer Lead | Interactive map, filters, upvotes/flags |
| **P3** | Backend Lead | Express backend, API proxy, Socket.IO, file uploads |
| **P4** | Municipality Dashboard Lead | Municipal panel, status updates, fix upload |
| **P5** | QA & DevOps | Testing, deployment, demo preparation |
| **Friend** | Database Owner | MongoDB, REST API endpoints |

---

## 📝 License

MIT License - feel free to use this project for your hackathon!

---

## 🤝 Contributing

This is a hackathon project. Contributions and improvements are welcome!

---

## 📧 Support

For issues or questions, please open an issue on GitHub.

---

**Built with ❤️ for Smart India Hackathon**

*Empowering citizens through transparent civic issue tracking*

