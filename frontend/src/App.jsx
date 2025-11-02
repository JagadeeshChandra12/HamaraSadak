import { useState, useEffect } from 'react'
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { io } from 'socket.io-client'
import Home from './pages/Home'
import Report from './pages/Report'
import MapView from './pages/MapView'
import MunicipalityDashboard from './pages/MunicipalityDashboard'
import GovernmentPortal from './pages/GovernmentPortal'
import GovernmentLogin from './pages/GovernmentLogin'
import GovernmentSignup from './pages/GovernmentSignup'
import UserLogin from './pages/UserLogin'
import UserSignup from './pages/UserSignup'
import ThemeProvider from './context/ThemeContext'
import './App.css'

// Socket.IO needs direct backend URL (not proxy)
// Use environment variable or detect from current host for network access
const getSocketURL = () => {
  // Use environment variable if set (for production/deployment)
  if (import.meta.env.VITE_SOCKET_URL) {
    return import.meta.env.VITE_SOCKET_URL
  }
  
  // Detect if we're on HTTPS (Netlify deployment)
  const isHTTPS = window.location.protocol === 'https:'
  const protocol = isHTTPS ? 'https' : 'http'
  
  // If accessed via network IP or Netlify domain, use that hostname
  const hostname = window.location.hostname
  if (hostname !== 'localhost' && hostname !== '127.0.0.1') {
    // For Netlify or deployed sites, use environment variable or default port
    const port = isHTTPS ? '' : ':3001' // HTTPS uses default port (443), no :3001 needed
    return `${protocol}://${hostname}${port}`
  }
  
  // Default to localhost for local development
  return 'http://localhost:3001'
}

const SOCKET_URL = getSocketURL()

function App() {
  const [socket, setSocket] = useState(null)
  const [municipality, setMunicipality] = useState(() => {
    const saved = localStorage.getItem('municipality')
    return saved ? JSON.parse(saved) : null
  })
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('user')
    return saved ? JSON.parse(saved) : null
  })

  useEffect(() => {
    const newSocket = io(SOCKET_URL)
    setSocket(newSocket)

    return () => newSocket.close()
  }, [])

  const handleMunicipalityLogin = (municipalityData) => {
    setMunicipality(municipalityData)
    localStorage.setItem('municipality', JSON.stringify(municipalityData))
    window.dispatchEvent(new Event('municipalityLogin'))
  }

  const handleMunicipalityLogout = () => {
    setMunicipality(null)
    localStorage.removeItem('municipality')
    window.dispatchEvent(new Event('municipalityLogout'))
  }

  const handleUserLogin = (userData) => {
    setUser(userData)
    localStorage.setItem('user', JSON.stringify(userData))
    window.dispatchEvent(new Event('userLogin'))
  }

  const handleUserLogout = () => {
    setUser(null)
    localStorage.removeItem('user')
    window.dispatchEvent(new Event('userLogout'))
  }

  return (
    <ThemeProvider>
      <Router>
        <Routes>
          <Route path="/" element={<Home socket={socket} user={user} onLogout={handleUserLogout} />} />
          <Route 
            path="/report" 
            element={
              municipality ? (
                <Navigate to="/government/dashboard" replace />
              ) : (
                <Report socket={socket} user={user} />
              )
            } 
          />
          <Route path="/map" element={<MapView socket={socket} user={user} />} />
          <Route path="/user/login" element={<UserLogin onLogin={handleUserLogin} />} />
          <Route path="/user/signup" element={<UserSignup />} />
          <Route 
            path="/government" 
            element={
              municipality ? (
                <Navigate to="/government/dashboard" replace />
              ) : (
                <GovernmentPortal />
              )
            } 
          />
          <Route 
            path="/government/login" 
            element={
              municipality ? (
                <Navigate to="/government/dashboard" replace />
              ) : (
                <GovernmentLogin onLogin={handleMunicipalityLogin} />
              )
            } 
          />
          <Route path="/government/signup" element={<GovernmentSignup />} />
          <Route 
            path="/government/dashboard" 
            element={
              municipality ? (
                <MunicipalityDashboard socket={socket} municipality={municipality} onLogout={handleMunicipalityLogout} />
              ) : (
                <Navigate to="/government/login" replace />
              )
            } 
          />
        </Routes>
      </Router>
    </ThemeProvider>
  )
}

export default App

