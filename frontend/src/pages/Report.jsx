import { useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Upload, MapPin, Camera, X, CheckCircle, Loader, Sparkles, Image as ImageIcon } from 'lucide-react'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import axios from 'axios'
import { getApiUrl } from '../utils/apiConfig'

const API_URL = getApiUrl()

export default function Report({ socket }) {
  const navigate = useNavigate()
  const fileInputRef = useRef(null)
  const [photo, setPhoto] = useState(null)
  const [photoPreview, setPhotoPreview] = useState(null)
  const [description, setDescription] = useState('')
  const [location, setLocation] = useState(null)
  const [loading, setLoading] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [reportData, setReportData] = useState(null)
  const [error, setError] = useState('')
  const [gettingLocation, setGettingLocation] = useState(false)

  const getCurrentLocation = () => {
    setGettingLocation(true)
    setError('')
    
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by your browser')
      setGettingLocation(false)
      return
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocation({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude
        })
        setGettingLocation(false)
      },
      (err) => {
        setError('Unable to retrieve your location. Please enable location services.')
        setGettingLocation(false)
      },
      { timeout: 10000 }
    )
  }

  const handlePhotoSelect = (e) => {
    const file = e.target.files[0]
    if (file) {
      if (file.size > 10 * 1024 * 1024) {
        setError('File size must be less than 10MB')
        return
      }
      setPhoto(file)
      const reader = new FileReader()
      reader.onloadend = () => {
        setPhotoPreview(reader.result)
      }
      reader.readAsDataURL(file)
      
      // Try to extract location from EXIF if available
      getCurrentLocation()
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (!photo) {
      setError('Please upload a photo')
      return
    }

    if (!location) {
      setError('Please allow location access or manually enter location')
      return
    }

    setLoading(true)

    try {
      const formData = new FormData()
      formData.append('photo', photo)
      formData.append('description', description)
      formData.append('latitude', location.latitude)
      formData.append('longitude', location.longitude)

      const response = await axios.post(`${API_URL}/reports`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      })

      if (response.data.success) {
        setReportData(response.data.data)
        setSubmitted(true)
        setTimeout(() => {
          navigate('/map')
        }, 3000)
      }
    } catch (err) {
      console.error('Submit error:', err)
      setError(err.response?.data?.error || 'Failed to submit report. Please check your connection and try again.')
    } finally {
      setLoading(false)
    }
  }

  if (submitted && reportData) {
    return (
      <div className="min-h-screen flex flex-col bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 dark:from-gray-950 dark:via-gray-900 dark:to-indigo-950">
        <Navbar />
        <main className="flex-1 flex items-center justify-center px-4 py-20">
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="card max-w-md w-full text-center relative overflow-hidden"
          >
            <div className="absolute inset-0 bg-gradient-to-r from-green-400/20 via-blue-400/20 to-purple-400/20 animate-pulse"></div>
            <div className="relative z-10">
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.2, type: 'spring', stiffness: 200 }}
                className="w-24 h-24 bg-gradient-to-br from-green-400 to-emerald-500 rounded-full flex items-center justify-center mx-auto mb-6 shadow-2xl"
              >
                <CheckCircle className="w-14 h-14 text-white" />
              </motion.div>
              <h2 className="text-4xl font-bold mb-4 bg-gradient-to-r from-green-600 to-emerald-600 bg-clip-text text-transparent">
                Report Submitted!
              </h2>
              <p className="text-gray-600 dark:text-gray-400 mb-8">
                Your report has been successfully submitted and will be reviewed by the municipality.
              </p>
              <div className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-gray-800 dark:to-gray-700 rounded-2xl p-6 mb-6 border-2 border-blue-200 dark:border-gray-600">
                <p className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">Report ID</p>
                <p className="text-2xl font-mono font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
                  {reportData.reportId.substring(0, 8).toUpperCase()}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-4 mb-2">Tracking Token</p>
                <p className="text-lg font-mono font-bold text-indigo-600 dark:text-indigo-400">
                  {reportData.token}
                </p>
              </div>
              <p className="text-gray-600 dark:text-gray-400 mb-6 text-sm">
                Redirecting to map view in 3 seconds...
              </p>
              <button
                onClick={() => navigate('/map')}
                className="btn-primary w-full"
              >
                View on Map
              </button>
            </div>
          </motion.div>
        </main>
        <Footer />
      </div>
    )
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 px-4 py-12 sm:px-6 lg:px-8 relative overflow-hidden">
        {/* Animated background elements */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-40 -right-40 w-80 h-80 bg-blue-400 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob"></div>
          <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-purple-400 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob animation-delay-2000"></div>
          <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-80 h-80 bg-indigo-400 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob animation-delay-4000"></div>
        </div>

        <div className="max-w-3xl mx-auto relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center mb-10"
          >
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.2, type: 'spring' }}
              className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl mb-6 shadow-2xl"
            >
              <Sparkles className="w-10 h-10 text-white" />
            </motion.div>
            <h1 className="text-5xl md:text-6xl font-extrabold mb-4 bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 bg-clip-text text-transparent">
              Report a Pothole
            </h1>
            <p className="text-xl text-gray-600 dark:text-gray-400 max-w-2xl mx-auto">
              Help make your city safer by reporting damaged roads. Your contribution matters!
            </p>
          </motion.div>

          <motion.form
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            onSubmit={handleSubmit}
            className="card relative"
          >
            {/* Photo Upload */}
            <div className="mb-8">
              <label className="block text-lg font-bold text-gray-800 dark:text-gray-200 mb-4 flex items-center gap-2">
                <Camera className="w-6 h-6 text-blue-600" />
                Upload Photo <span className="text-red-500">*</span>
              </label>
              {photoPreview ? (
                <div className="relative group">
                  <motion.img
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    src={photoPreview}
                    alt="Preview"
                    className="w-full h-80 object-cover rounded-2xl border-4 border-blue-200 dark:border-gray-600 shadow-xl"
                  />
                  <motion.button
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    type="button"
                    onClick={() => {
                      setPhoto(null)
                      setPhotoPreview(null)
                      if (fileInputRef.current) fileInputRef.current.value = ''
                    }}
                    className="absolute top-4 right-4 p-3 bg-red-500 text-white rounded-full shadow-2xl hover:bg-red-600 transition-colors"
                  >
                    <X className="w-6 h-6" />
                  </motion.button>
                </div>
              ) : (
                <motion.div
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => fileInputRef.current?.click()}
                  className="border-4 border-dashed border-blue-300 dark:border-gray-600 rounded-2xl p-16 text-center cursor-pointer bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-gray-800 dark:to-gray-700 hover:border-blue-500 dark:hover:border-blue-400 transition-all group"
                >
                  <motion.div
                    animate={{ y: [0, -10, 0] }}
                    transition={{ duration: 2, repeat: Infinity }}
                  >
                    <ImageIcon className="w-20 h-20 mx-auto mb-4 text-blue-500 dark:text-blue-400 group-hover:scale-110 transition-transform" />
                  </motion.div>
                  <p className="text-xl font-semibold text-gray-700 dark:text-gray-300 mb-2">
                    Click to upload or drag and drop
                  </p>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    PNG, JPG, GIF up to 10MB
                  </p>
                </motion.div>
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handlePhotoSelect}
                className="hidden"
                capture="environment"
              />
            </div>

            {/* Description */}
            <div className="mb-8">
              <label className="block text-lg font-bold text-gray-800 dark:text-gray-200 mb-4">
                Description <span className="text-gray-400 text-sm font-normal">(Optional)</span>
              </label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={5}
                className="input-field resize-none"
                placeholder="Add any additional details about the pothole or damage... (e.g., size, depth, nearby landmarks)"
              />
            </div>

            {/* Location */}
            <div className="mb-8">
              <label className="block text-lg font-bold text-gray-800 dark:text-gray-200 mb-4 flex items-center gap-2">
                <MapPin className="w-6 h-6 text-blue-600" />
                Location <span className="text-red-500">*</span>
              </label>
              {location ? (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 border-2 border-green-300 dark:border-green-700 rounded-2xl p-6 flex items-center justify-between shadow-lg"
                >
                  <div className="flex items-center space-x-4">
                    <div className="w-14 h-14 bg-green-500 rounded-xl flex items-center justify-center shadow-lg">
                      <MapPin className="w-8 h-8 text-white" />
                    </div>
                    <div>
                      <p className="text-base font-bold text-green-900 dark:text-green-100">
                        Location Captured ✓
                      </p>
                      <p className="text-sm text-green-700 dark:text-green-300 font-mono">
                        {location.latitude.toFixed(6)}, {location.longitude.toFixed(6)}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={getCurrentLocation}
                    className="text-sm text-green-600 dark:text-green-400 hover:underline font-semibold"
                  >
                    Update
                  </button>
                </motion.div>
              ) : (
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  type="button"
                  onClick={getCurrentLocation}
                  disabled={gettingLocation}
                  className="w-full btn-secondary flex items-center justify-center space-x-3 py-4 text-lg disabled:opacity-50"
                >
                  {gettingLocation ? (
                    <>
                      <Loader className="w-6 h-6 animate-spin" />
                      <span>Getting location...</span>
                    </>
                  ) : (
                    <>
                      <MapPin className="w-6 h-6" />
                      <span>Get Current Location</span>
                    </>
                  )}
                </motion.button>
              )}
            </div>

            {error && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="mb-6 p-5 bg-red-50 dark:bg-red-900/20 border-2 border-red-200 dark:border-red-800 rounded-xl"
              >
                <p className="text-sm text-red-600 dark:text-red-400 font-semibold">{error}</p>
              </motion.div>
            )}

            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              type="submit"
              disabled={loading || !photo || !location}
              className="btn-primary w-full disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-3 py-4 text-lg"
            >
              {loading ? (
                <>
                  <Loader className="w-6 h-6 animate-spin" />
                  <span>Submitting Report...</span>
                </>
              ) : (
                <>
                  <Upload className="w-6 h-6" />
                  <span>Submit Report</span>
                </>
              )}
            </motion.button>
          </motion.form>
        </div>
      </main>
      <Footer />
    </div>
  )
}
