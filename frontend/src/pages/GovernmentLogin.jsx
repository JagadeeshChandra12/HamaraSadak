import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Building2, Lock, Loader, AlertCircle, Mail, ArrowLeft } from 'lucide-react'
import Footer from '../components/Footer'
import axios from 'axios'

import { getApiUrl } from '../utils/apiConfig'

const API_URL = getApiUrl()

export default function GovernmentLogin({ onLogin }) {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      // Try email/password login first
      const response = await axios.post(`${API_URL}/government/login`, {
        email,
        password
      })
      
      if (response.data.success) {
        onLogin(response.data.data)
        navigate('/government/dashboard')
      }
    } catch (err) {
      // Fallback to token-based login for demo
      if (password === 'admin123' || password === 'admin456') {
        try {
          const tokenResponse = await axios.post(`${API_URL}/municipality/login`, {
            token: password
          })
          if (tokenResponse.data.success) {
            onLogin(tokenResponse.data.data)
            navigate('/government/dashboard')
          }
        } catch (tokenErr) {
          setError('Invalid credentials. Please try again.')
        }
      } else {
        setError(err.response?.data?.error || 'Invalid email or password. Please try again.')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex flex-col relative overflow-hidden">
      {/* Animated Background */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-96 h-96 bg-blue-400 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob"></div>
        <div className="absolute -bottom-40 -left-40 w-96 h-96 bg-purple-400 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob animation-delay-2000"></div>
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-indigo-400 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob animation-delay-4000"></div>
      </div>

      <div className="flex-1 flex items-center justify-center px-4 py-20 relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="card max-w-md w-full relative overflow-hidden"
        >
          <div className="absolute inset-0 bg-gradient-to-r from-blue-500/10 via-indigo-500/10 to-purple-500/10"></div>
          
          <div className="relative z-10">
            <Link
              to="/government"
              className="inline-flex items-center text-gray-600 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 mb-6 transition-colors"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Portal
            </Link>

            <div className="text-center mb-8">
              <motion.div
                initial={{ scale: 0, rotate: -180 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ delay: 0.2, type: 'spring', stiffness: 200 }}
                className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 rounded-2xl mx-auto mb-6 shadow-2xl"
              >
                <Lock className="w-10 h-10 text-white" />
              </motion.div>
              <h1 className="text-4xl font-black mb-3 bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 bg-clip-text text-transparent">
                Government Login
              </h1>
              <p className="text-gray-600 dark:text-gray-400">
                Access your municipality dashboard
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <label className="block text-base font-bold text-gray-800 dark:text-gray-200 mb-3 flex items-center gap-2">
                  <Mail className="w-5 h-5 text-indigo-600" />
                  Email Address
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="municipality@example.com"
                  className="input-field"
                  required
                  autoFocus
                />
              </div>

              <div>
                <label className="block text-base font-bold text-gray-800 dark:text-gray-200 mb-3 flex items-center gap-2">
                  <Lock className="w-5 h-5 text-indigo-600" />
                  Password / Token
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password or token"
                  className="input-field"
                  required
                />
                <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                  Demo: Use token <code className="bg-gray-100 dark:bg-gray-700 px-2 py-1 rounded">admin123</code> or <code className="bg-gray-100 dark:bg-gray-700 px-2 py-1 rounded">admin456</code> as password
                </p>
              </div>

              {error && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="p-5 bg-red-50 dark:bg-red-900/20 border-2 border-red-200 dark:border-red-800 rounded-xl flex items-start space-x-3"
                >
                  <AlertCircle className="w-6 h-6 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
                  <p className="text-sm text-red-600 dark:text-red-400 font-semibold">{error}</p>
                </motion.div>
              )}

              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                type="submit"
                disabled={loading || !email || !password}
                className="btn-primary w-full disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-3 py-4 text-lg"
              >
                {loading ? (
                  <>
                    <Loader className="w-6 h-6 animate-spin" />
                    <span>Logging in...</span>
                  </>
                ) : (
                  <>
                    <Lock className="w-6 h-6" />
                    <span>Login</span>
                  </>
                )}
              </motion.button>

              <div className="text-center pt-4 border-t border-gray-200 dark:border-gray-700">
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Don't have an account?{' '}
                  <Link to="/government/signup" className="text-indigo-600 dark:text-indigo-400 font-semibold hover:underline">
                    Sign Up
                  </Link>
                </p>
              </div>
            </form>
          </div>
        </motion.div>
      </div>

      <Footer />
    </div>
  )
}

