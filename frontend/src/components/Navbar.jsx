import { Link } from 'react-router-dom'
import { useTheme } from '../context/ThemeContext'
import { Moon, Sun, Home, MapPin, FileText, Building2, User, LogOut } from 'lucide-react'
import { motion } from 'framer-motion'
import { useState, useEffect } from 'react'

export default function Navbar() {
  const { theme, toggleTheme } = useTheme()
  const [user, setUser] = useState(null)
  const [municipality, setMunicipality] = useState(null)

  useEffect(() => {
    const checkUser = () => {
      const saved = localStorage.getItem('user')
      if (saved) {
        try {
          setUser(JSON.parse(saved))
        } catch {
          setUser(null)
        }
      } else {
        setUser(null)
      }
    }

    const checkMunicipality = () => {
      const saved = localStorage.getItem('municipality')
      if (saved && saved !== 'null' && saved !== 'undefined') {
        try {
          const parsed = JSON.parse(saved)
          setMunicipality(parsed)
        } catch {
          setMunicipality(null)
        }
      } else {
        setMunicipality(null)
      }
    }

    checkUser()
    checkMunicipality()
    
    // Listen for storage changes (cross-tab)
    window.addEventListener('storage', () => {
      checkUser()
      checkMunicipality()
    })
    // Listen for custom event (same-tab)
    window.addEventListener('userLogin', checkUser)
    window.addEventListener('userLogout', checkUser)
    window.addEventListener('municipalityLogin', checkMunicipality)
    window.addEventListener('municipalityLogout', checkMunicipality)

    return () => {
      window.removeEventListener('storage', checkUser)
      window.removeEventListener('userLogin', checkUser)
      window.removeEventListener('userLogout', checkUser)
      window.removeEventListener('municipalityLogin', checkMunicipality)
      window.removeEventListener('municipalityLogout', checkMunicipality)
    }
  }, [])

  const handleLogout = () => {
    localStorage.removeItem('user')
    setUser(null)
    window.location.href = '/'
  }

  const handleMunicipalityLogout = () => {
    localStorage.removeItem('municipality')
    setMunicipality(null)
    window.dispatchEvent(new Event('municipalityLogout'))
    window.location.href = '/'
  }

  return (
    <nav className="sticky top-0 z-50 glass-effect backdrop-blur-xl border-b border-white/20 dark:border-gray-700/50 shadow-lg">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-20">
          <Link to="/" className="flex items-center space-x-3 group">
            <motion.div
              whileHover={{ rotate: 360, scale: 1.1 }}
              transition={{ duration: 0.6 }}
              className="w-12 h-12 bg-gradient-to-br from-blue-500 via-indigo-500 to-purple-500 rounded-xl flex items-center justify-center shadow-lg group-hover:shadow-2xl transition-shadow"
            >
              <MapPin className="w-7 h-7 text-white" />
            </motion.div>
            <span className="text-2xl font-black bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 bg-clip-text text-transparent">
              Pothole Reporter
            </span>
          </Link>

          <div className="hidden md:flex items-center space-x-8">
            <Link
              to="/"
              className="flex items-center space-x-2 text-gray-700 dark:text-gray-300 hover:text-blue-600 dark:hover:text-blue-400 transition-colors font-semibold group"
            >
              <Home className="w-5 h-5 group-hover:scale-110 transition-transform" />
              <span>Home</span>
            </Link>
            {!municipality && (
              <Link
                to="/report"
                className="flex items-center space-x-2 text-gray-700 dark:text-gray-300 hover:text-blue-600 dark:hover:text-blue-400 transition-colors font-semibold group"
              >
                <FileText className="w-5 h-5 group-hover:scale-110 transition-transform" />
                <span>Report</span>
              </Link>
            )}
            <Link
              to="/map"
              className="flex items-center space-x-2 text-gray-700 dark:text-gray-300 hover:text-blue-600 dark:hover:text-blue-400 transition-colors font-semibold group"
            >
              <MapPin className="w-5 h-5 group-hover:scale-110 transition-transform" />
              <span>Map</span>
            </Link>
            {!municipality ? (
              <Link
                to="/government"
                className="flex items-center space-x-2 text-gray-700 dark:text-gray-300 hover:text-blue-600 dark:hover:text-blue-400 transition-colors font-semibold group"
              >
                <Building2 className="w-5 h-5 group-hover:scale-110 transition-transform" />
                <span>Government Portal</span>
              </Link>
            ) : (
              <Link
                to="/government/dashboard"
                className="flex items-center space-x-2 text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 transition-colors font-semibold group"
              >
                <Building2 className="w-5 h-5 group-hover:scale-110 transition-transform" />
                <span>Dashboard</span>
              </Link>
            )}
          </div>

          <div className="flex items-center space-x-4">
            {municipality ? (
              <div className="flex items-center space-x-3">
                <div className="hidden sm:flex items-center space-x-2 px-4 py-2 bg-indigo-50 dark:bg-indigo-900/20 rounded-lg">
                  <Building2 className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                  <span className="text-sm font-semibold text-indigo-600 dark:text-indigo-400">{municipality.name}</span>
                </div>
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={handleMunicipalityLogout}
                  className="p-2 rounded-lg bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-900/30 transition-colors"
                  title="Logout"
                >
                  <LogOut className="w-5 h-5" />
                </motion.button>
              </div>
            ) : user ? (
              <div className="flex items-center space-x-3">
                <div className="hidden sm:flex items-center space-x-2 px-4 py-2 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                  <User className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  <span className="text-sm font-semibold text-blue-600 dark:text-blue-400">{user.name}</span>
                </div>
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={handleLogout}
                  className="p-2 rounded-lg bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-900/30 transition-colors"
                  title="Logout"
                >
                  <LogOut className="w-5 h-5" />
                </motion.button>
              </div>
            ) : (
              <div className="flex items-center space-x-2">
                <Link
                  to="/user/login"
                  className="px-4 py-2 text-sm font-semibold text-gray-700 dark:text-gray-300 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                >
                  Login
                </Link>
                <Link
                  to="/user/signup"
                  className="px-4 py-2 text-sm font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
                >
                  Sign Up
                </Link>
              </div>
            )}
            
            <motion.button
              whileHover={{ scale: 1.1, rotate: 180 }}
              whileTap={{ scale: 0.9 }}
              onClick={toggleTheme}
              className="p-3 rounded-xl bg-white/80 dark:bg-gray-800/80 text-gray-700 dark:text-gray-300 hover:bg-white dark:hover:bg-gray-700 transition-colors shadow-lg backdrop-blur-sm border border-gray-200 dark:border-gray-700"
              aria-label="Toggle theme"
            >
              {theme === 'light' ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5" />}
            </motion.button>
          </div>
        </div>
      </div>
    </nav>
  )
}
