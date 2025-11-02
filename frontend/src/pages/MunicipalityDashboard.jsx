import { useState, useEffect, useRef } from 'react'
import { motion } from 'framer-motion'
import { 
  Building2, LogOut, Upload, CheckCircle, Clock, AlertCircle, 
  TrendingUp, FileText, MapPin, Camera, X, Loader, BarChart3
} from 'lucide-react'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import axios from 'axios'
import { getPhotoUrl } from '../utils/photoUrl'
import { getApiUrl } from '../utils/apiConfig'

const API_URL = getApiUrl()

export default function MunicipalityDashboard({ socket, municipality, onLogout }) {
  const [reports, setReports] = useState([])
  const [selectedReport, setSelectedReport] = useState(null)
  const [statusFilter, setStatusFilter] = useState('all')
  const [loading, setLoading] = useState(true)
  const [submittingFix, setSubmittingFix] = useState(false)
  const [fixPhoto, setFixPhoto] = useState(null)
  const [fixPhotoPreview, setFixPhotoPreview] = useState(null)
  const [location, setLocation] = useState(null)
  const fileInputRef = useRef(null)
  const [analytics, setAnalytics] = useState(null)

  useEffect(() => {
    if (municipality) {
      fetchReports()
      fetchAnalytics()
    }

    // Check socket connection
    if (socket) {
      console.log('🔌 Socket connected in MunicipalityDashboard:', socket.connected)
      
      // Listen for connection confirmation
      socket.on('connected', (data) => {
        console.log('✅ MunicipalityDashboard: Socket connected', data)
      })

      socket.on('new-report', (report) => {
        console.log('🆕 New report received in MunicipalityDashboard:', report)
        // Only add reports that belong to this municipality's area
        // For now, add all reports and let backend filter
        const normalizedReport = {
          ...report,
          id: report.id || report._id || report.reportId || `report-${Date.now()}-${Math.random()}`
        }
        
        // Check if report already exists
        setReports(prev => {
          const exists = prev.some(r => {
            const rId = r.id || r._id || r.reportId
            const nId = normalizedReport.id || normalizedReport._id || normalizedReport.reportId
            return rId === nId || rId?.toString() === nId?.toString()
          })
          
          if (exists) {
            console.log('⚠️ Report already exists, updating instead')
            return prev.map(r => {
              const rId = r.id || r._id || r.reportId
              const nId = normalizedReport.id || normalizedReport._id || normalizedReport.reportId
              return (rId === nId || rId?.toString() === nId?.toString()) ? normalizedReport : r
            })
          }
          
          console.log('✅ Adding new report to list')
          return [...prev, normalizedReport]
        })
        fetchAnalytics()
      })
      
      socket.on('report-updated', (updatedReport) => {
        console.log('📝 Report updated in MunicipalityDashboard:', updatedReport)
        // Normalize the updated report ID
        const normalizedReport = {
          ...updatedReport,
          id: updatedReport.id || updatedReport._id || updatedReport.reportId
        }
        setReports(prev => {
          const updated = prev.map(r => {
            const rId = r.id || r._id || r.reportId
            const uId = normalizedReport.id || normalizedReport._id || normalizedReport.reportId
            if (rId === uId || rId?.toString() === uId?.toString()) {
              console.log('✅ Updated report in list:', uId)
              return normalizedReport
            }
            return r
          })
          return updated
        })
        fetchAnalytics()
      })
      
      socket.on('report-fixed', (fixedReport) => {
        console.log('✅ Report fixed in MunicipalityDashboard:', fixedReport)
        // Normalize the fixed report ID
        const normalizedReport = {
          ...fixedReport,
          id: fixedReport.id || fixedReport._id || fixedReport.reportId
        }
        setReports(prev => {
          const updated = prev.map(r => {
            const rId = r.id || r._id || r.reportId
            const fId = normalizedReport.id || normalizedReport._id || normalizedReport.reportId
            if (rId === fId || rId?.toString() === fId?.toString()) {
              console.log('✅ Updated fixed report in list:', fId)
              return normalizedReport
            }
            return r
          })
          return updated
        })
        fetchAnalytics()
      })

      socket.on('disconnect', () => {
        console.warn('⚠️ Socket disconnected in MunicipalityDashboard')
      })

      socket.on('connect_error', (error) => {
        console.error('❌ Socket connection error in MunicipalityDashboard:', error)
      })
    } else {
      console.warn('⚠️ Socket not available in MunicipalityDashboard')
    }

    // Set up periodic refresh as backup (every 30 seconds)
    const refreshInterval = setInterval(() => {
      if (municipality) {
        console.log('🔄 Periodic refresh of reports...')
        fetchReports()
      }
    }, 30000) // 30 seconds

    return () => {
      if (socket) {
        socket.off('connected')
        socket.off('new-report')
        socket.off('report-updated')
        socket.off('report-fixed')
        socket.off('disconnect')
        socket.off('connect_error')
      }
      clearInterval(refreshInterval)
    }
  }, [socket, municipality])

  const fetchReports = async () => {
    if (!municipality || !municipality.municipalityId) {
      console.log('Municipality not available for fetching reports')
      setLoading(false)
      return
    }
    
    try {
      console.log('Fetching reports for municipality:', municipality.municipalityId)
      const response = await axios.get(`${API_URL}/municipality/reports`, {
        params: { municipalityId: municipality.municipalityId }
      })
      console.log('API Response:', response.data)
      
      if (response.data && response.data.success) {
        const reportsData = response.data.data || []
        console.log('Raw reports data:', reportsData, 'Type:', Array.isArray(reportsData))
        
        // Normalize report IDs and status values (handle both id and _id)
        const normalizedReports = Array.isArray(reportsData) ? reportsData.map((report, index) => ({
          ...report,
          id: report.id || report._id || report.reportId || `report-${Date.now()}-${index}`,
          // Normalize status to lowercase for filtering
          status: report.status ? report.status.toLowerCase() : 'open'
        })) : []
        
        console.log('Fetched reports:', normalizedReports.length, normalizedReports)
        console.log('Report statuses:', normalizedReports.map(r => ({ id: r.id, status: r.status })))
        setReports(normalizedReports)
      } else {
        console.error('Failed to fetch reports: No success in response', response.data)
        setReports([])
      }
    } catch (error) {
      console.error('Failed to fetch reports:', error)
      console.error('Error details:', error.response?.data || error.message)
      setReports([])
    } finally {
      setLoading(false)
    }
  }

  const fetchAnalytics = async () => {
    try {
      const response = await axios.get(`${API_URL}/admin/analytics`)
      if (response.data.success) {
        setAnalytics(response.data.data)
      }
    } catch (error) {
      console.error('Failed to fetch analytics:', error)
    }
  }

  const handleStatusUpdate = async (reportId, newStatus) => {
    try {
      console.log('📝 Updating status for report:', reportId, 'to:', newStatus)
      const response = await axios.post(`${API_URL}/reports/${reportId}/status`, {
        status: newStatus,
        municipalityId: municipality.municipalityId
      })
      console.log('📝 Status update response:', response.data)
      
      if (response.data.success) {
        // Normalize the updated report
        const updatedReport = {
          ...response.data.data,
          id: response.data.data.id || response.data.data._id || response.data.data.reportId || reportId
        }
        
        console.log('✅ Updating report in state:', updatedReport.id)
        setReports(prev => {
          const updated = prev.map(r => {
            const rId = r.id || r._id || r.reportId
            const uId = updatedReport.id || updatedReport._id || updatedReport.reportId
            if (rId === uId || rId?.toString() === uId?.toString()) {
              console.log('✅ Found and updated report:', uId)
              return updatedReport
            }
            return r
          })
          // If report not found in current list, refresh from server
          const found = updated.some(r => {
            const rId = r.id || r._id || r.reportId
            const uId = updatedReport.id || updatedReport._id || updatedReport.reportId
            return rId === uId || rId?.toString() === uId?.toString()
          })
          
          if (!found) {
            console.log('⚠️ Report not found in current list, refreshing...')
            setTimeout(() => fetchReports(), 500) // Refresh after a short delay
          }
          
          return updated
        })
        fetchAnalytics()
      }
    } catch (error) {
      console.error('❌ Failed to update status:', error)
      console.error('Error details:', error.response?.data || error.message)
      alert(error.response?.data?.error || 'Failed to update report status')
    }
  }

  const getCurrentLocation = () => {
    if (!navigator.geolocation) {
      alert('Geolocation is not supported by your browser')
      return
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocation({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude
        })
      },
      (err) => {
        alert('Unable to retrieve your location')
      }
    )
  }

  const handleFixPhotoSelect = (e) => {
    const file = e.target.files[0]
    if (file) {
      setFixPhoto(file)
      const reader = new FileReader()
      reader.onloadend = () => {
        setFixPhotoPreview(reader.result)
      }
      reader.readAsDataURL(file)
      getCurrentLocation()
    }
  }

  const handleSubmitFix = async () => {
    if (!fixPhoto || !location) {
      alert('Please upload a fix photo and allow location access')
      return
    }

    setSubmittingFix(true)

    try {
      const formData = new FormData()
      formData.append('fixPhoto', fixPhoto)
      formData.append('latitude', location.latitude)
      formData.append('longitude', location.longitude)
      formData.append('municipalityId', municipality.municipalityId)

      const response = await axios.post(
        `${API_URL}/reports/${selectedReport.id}/fix`,
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data'
          }
        }
      )

      if (response.data.success) {
        console.log('✅ Fix submitted successfully:', response.data.data)
        
        // Normalize the updated report
        const updatedReport = {
          ...response.data.data,
          id: response.data.data.id || response.data.data._id || response.data.data.reportId || selectedReport.id
        }
        
        setReports(prev => {
          const updated = prev.map(r => {
            const rId = r.id || r._id || r.reportId
            const uId = updatedReport.id || updatedReport._id || selectedReport.id
            if (rId === uId || rId?.toString() === uId?.toString()) {
              console.log('✅ Updated fixed report in state:', uId)
              return updatedReport
            }
            return r
          })
          return updated
        })
        
        setSelectedReport(updatedReport)
        setFixPhoto(null)
        setFixPhotoPreview(null)
        setLocation(null)
        fetchAnalytics()
      }
    } catch (error) {
      alert(error.response?.data?.error || 'Failed to submit fix')
    } finally {
      setSubmittingFix(false)
    }
  }

  // Normalize status values for filtering
  const filteredReports = statusFilter === 'all' 
    ? reports 
    : reports.filter(r => {
        const reportStatus = (r.status || 'open').toLowerCase()
        const filterValue = statusFilter.toLowerCase()
        return reportStatus === filterValue
      })

  // Debug logging
  useEffect(() => {
    console.log('📊 Current reports:', reports.length)
    console.log('📊 Filter:', statusFilter)
    console.log('📊 Filtered reports:', filteredReports.length)
    console.log('📊 Report statuses:', reports.map(r => ({ id: r.id, status: r.status })))
  }, [reports, statusFilter, filteredReports])

  const getStatusIcon = (status) => {
    switch(status) {
      case 'fixed':
        return <CheckCircle className="w-5 h-5 text-green-500" />
      case 'in-progress':
        return <Clock className="w-5 h-5 text-yellow-500" />
      case 'closed':
        return <X className="w-5 h-5 text-gray-500" />
      default:
        return <AlertCircle className="w-5 h-5 text-red-500" />
    }
  }

  const getStatusColor = (status) => {
    switch(status) {
      case 'fixed':
        return 'bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200'
      case 'in-progress':
        return 'bg-yellow-100 dark:bg-yellow-900 text-yellow-800 dark:text-yellow-200'
      case 'closed':
        return 'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200'
      default:
        return 'bg-red-100 dark:bg-red-900 text-red-800 dark:text-red-200'
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-gray-50 to-white dark:from-gray-900 dark:to-gray-800">
      <Navbar />
      
      <main className="flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          {/* Header */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8">
            <div>
              <h1 className="text-3xl md:text-4xl font-bold mb-2 text-gray-900 dark:text-gray-100">
                Municipality Dashboard
              </h1>
              <p className="text-gray-600 dark:text-gray-400">
                Welcome, <span className="font-semibold">{municipality.name}</span>
              </p>
            </div>
            <button
              onClick={() => {
                onLogout()
                window.location.href = '/government'
              }}
              className="mt-4 sm:mt-0 btn-secondary flex items-center space-x-2"
            >
              <LogOut className="w-4 h-4" />
              <span>Logout</span>
            </button>
          </div>

          {/* Analytics Cards */}
          {analytics && (
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="card bg-gradient-to-br from-blue-500 to-blue-600 text-white"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-blue-100 text-sm mb-1">Total Reports</p>
                    <p className="text-3xl font-bold">{analytics.total}</p>
                  </div>
                  <BarChart3 className="w-12 h-12 text-blue-200" />
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="card bg-gradient-to-br from-red-500 to-red-600 text-white"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-red-100 text-sm mb-1">Open</p>
                    <p className="text-3xl font-bold">{analytics.open}</p>
                  </div>
                  <AlertCircle className="w-12 h-12 text-red-200" />
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="card bg-gradient-to-br from-yellow-500 to-yellow-600 text-white"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-yellow-100 text-sm mb-1">In Progress</p>
                    <p className="text-3xl font-bold">{analytics.inProgress}</p>
                  </div>
                  <Clock className="w-12 h-12 text-yellow-200" />
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
                className="card bg-gradient-to-br from-green-500 to-green-600 text-white"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-green-100 text-sm mb-1">Fixed</p>
                    <p className="text-3xl font-bold">{analytics.fixed}</p>
                  </div>
                  <CheckCircle className="w-12 h-12 text-green-200" />
                </div>
              </motion.div>
            </div>
          )}

          {/* Filters */}
          <div className="flex flex-wrap gap-2 mb-6">
            {['all', 'open', 'in-progress', 'fixed', 'closed'].map(filter => (
              <button
                key={filter}
                onClick={() => setStatusFilter(filter)}
                className={`px-4 py-2 rounded-lg font-semibold transition-all ${
                  statusFilter === filter
                    ? 'bg-primary-600 text-white'
                    : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-300 dark:hover:bg-gray-600'
                }`}
              >
                {filter === 'all' ? 'All' : filter.replace('-', ' ')}
                {filter !== 'all' && (
                  <span className="ml-2 text-xs">
                    ({reports.filter(r => {
                      const reportStatus = (r.status || 'open').toLowerCase()
                      return reportStatus === filter.toLowerCase()
                    }).length})
                  </span>
                )}
              </button>
            ))}
          </div>

          {/* Reports List */}
          {loading ? (
            <div className="text-center py-20">
              <Loader className="w-12 h-12 animate-spin mx-auto mb-4 text-primary-600" />
              <p className="text-gray-600 dark:text-gray-400">Loading reports...</p>
            </div>
          ) : reports.length === 0 ? (
            <div className="card text-center py-12">
              <FileText className="w-16 h-16 mx-auto mb-4 text-gray-400" />
              <p className="text-gray-600 dark:text-gray-400">No reports found</p>
              <p className="text-sm text-gray-500 dark:text-gray-500 mt-2">
                Reports will appear here once they are submitted
              </p>
            </div>
          ) : filteredReports.length === 0 ? (
            <div className="card text-center py-12">
              <FileText className="w-16 h-16 mx-auto mb-4 text-gray-400" />
              <p className="text-gray-600 dark:text-gray-400">No {statusFilter} reports found</p>
              <button
                onClick={() => setStatusFilter('all')}
                className="mt-4 btn-primary"
              >
                Show All Reports ({reports.length})
              </button>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredReports.map(report => (
                <motion.div
                  key={report.id}
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="card cursor-pointer hover:scale-105 transition-transform"
                  onClick={() => setSelectedReport(report)}
                >
                  <div className="relative mb-4">
                    {report.photoUrl ? (
                      <img
                        src={getPhotoUrl(report.photoUrl)}
                        alt="Report"
                        className="w-full h-40 object-cover rounded-lg"
                        onError={(e) => {
                          e.target.src = 'https://via.placeholder.com/400x200?text=No+Photo'
                        }}
                      />
                    ) : (
                      <div className="w-full h-40 bg-gray-200 dark:bg-gray-700 rounded-lg flex items-center justify-center">
                        <Camera className="w-12 h-12 text-gray-400" />
                      </div>
                    )}
                    <div className={`absolute top-2 right-2 px-3 py-1 rounded-full text-xs font-semibold ${getStatusColor(report.status || 'open')}`}>
                      {(report.status || 'open').replace('-', ' ')}
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <p className="text-xs font-mono text-gray-500 dark:text-gray-400">
                      #{String(report.id || report._id || 'unknown').substring(0, 8)}
                    </p>
                    {report.description && (
                      <p className="text-sm text-gray-700 dark:text-gray-300 line-clamp-2">
                        {report.description}
                      </p>
                    )}
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      {report.reportedAt ? new Date(report.reportedAt).toLocaleDateString() : 'Unknown date'}
                    </p>
                    <div className="flex items-center space-x-4 text-xs text-gray-500 dark:text-gray-400">
                      <span className="flex items-center space-x-1">
                        <TrendingUp className="w-3 h-3" />
                        <span>{report.upvotes || 0}</span>
                      </span>
                      {report.location && (
                        <span className="flex items-center space-x-1">
                          <MapPin className="w-3 h-3" />
                          <span>{report.location.latitude ? report.location.latitude.toFixed(4) : 'N/A'}</span>
                        </span>
                      )}
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </main>

      {/* Report Detail Modal */}
      {selectedReport && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="card max-w-2xl w-full max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                Report Details
              </h2>
              <button
                onClick={() => {
                  setSelectedReport(null)
                  setFixPhoto(null)
                  setFixPhotoPreview(null)
                  setLocation(null)
                }}
                className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-6">
              {/* Status */}
              <div className={`inline-flex items-center space-x-2 px-4 py-2 rounded-full ${getStatusColor(selectedReport.status)}`}>
                {getStatusIcon(selectedReport.status)}
                <span className="font-semibold capitalize">{selectedReport.status.replace('-', ' ')}</span>
              </div>

              {/* Before Photo */}
              <div>
                <h3 className="font-semibold text-gray-900 dark:text-gray-100 mb-2">Before</h3>
                <img
                  src={getPhotoUrl(selectedReport.photoUrl)}
                  alt="Report"
                  className="w-full h-64 object-cover rounded-lg border border-gray-200 dark:border-gray-700"
                  onError={(e) => {
                    e.target.src = 'https://via.placeholder.com/400x300?text=Image+Not+Available'
                  }}
                />
              </div>

              {/* After Photo if exists */}
              {selectedReport.fixPhotoUrl && (
                <div>
                  <h3 className="font-semibold text-gray-900 dark:text-gray-100 mb-2">
                    After {selectedReport.verified && <span className="text-green-600 dark:text-green-400">✓ Verified</span>}
                  </h3>
                  <img
                    src={getPhotoUrl(selectedReport.fixPhotoUrl)}
                    alt="Fix"
                    className="w-full h-64 object-cover rounded-lg border border-gray-200 dark:border-gray-700"
                    onError={(e) => {
                      e.target.src = 'https://via.placeholder.com/400x300?text=Image+Not+Available'
                    }}
                  />
                </div>
              )}

              {/* Description */}
              {selectedReport.description && (
                <div>
                  <h3 className="font-semibold text-gray-900 dark:text-gray-100 mb-2">Description</h3>
                  <p className="text-gray-600 dark:text-gray-400">{selectedReport.description}</p>
                </div>
              )}

              {/* Location */}
              <div>
                <h3 className="font-semibold text-gray-900 dark:text-gray-100 mb-2">Location</h3>
                <p className="text-gray-600 dark:text-gray-400 font-mono text-sm">
                  {selectedReport.location.latitude.toFixed(6)}, {selectedReport.location.longitude.toFixed(6)}
                </p>
              </div>

              {/* Status Update */}
              {selectedReport.status !== 'fixed' && selectedReport.status !== 'closed' && (
                <div className="space-y-4">
                  <h3 className="font-semibold text-gray-900 dark:text-gray-100">Update Status</h3>
                  
                  <div className="flex flex-wrap gap-2">
                    {selectedReport.status !== 'in-progress' && (
                      <button
                        onClick={() => handleStatusUpdate(selectedReport.id, 'in-progress')}
                        className="px-4 py-2 bg-yellow-500 hover:bg-yellow-600 text-white rounded-lg transition-colors"
                      >
                        Mark as In Progress
                      </button>
                    )}
                    
                    {selectedReport.status !== 'closed' && (
                      <button
                        onClick={() => {
                          if (confirm('Are you sure you want to close this report? This action cannot be undone.')) {
                            handleStatusUpdate(selectedReport.id, 'closed')
                          }
                        }}
                        className="px-4 py-2 bg-gray-500 hover:bg-gray-600 text-white rounded-lg transition-colors"
                      >
                        Close Report
                      </button>
                    )}
                    
                    {/* Fix Photo Upload */}
                    {selectedReport.status !== 'fixed' && (
                      <div className="w-full space-y-4">
                        <div>
                          <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                            Upload Fix Photo
                          </label>
                          {fixPhotoPreview ? (
                            <div className="relative">
                              <img
                                src={fixPhotoPreview}
                                alt="Fix preview"
                                className="w-full h-48 object-cover rounded-lg border-2 border-gray-300 dark:border-gray-600"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  setFixPhoto(null)
                                  setFixPhotoPreview(null)
                                  if (fileInputRef.current) fileInputRef.current.value = ''
                                }}
                                className="absolute top-2 right-2 p-2 bg-red-500 text-white rounded-full hover:bg-red-600 transition-colors"
                              >
                                <X className="w-5 h-5" />
                              </button>
                            </div>
                          ) : (
                            <div
                              onClick={() => fileInputRef.current?.click()}
                              className="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg p-8 text-center cursor-pointer hover:border-primary-500 dark:hover:border-primary-400 transition-colors"
                            >
                              <Camera className="w-10 h-10 mx-auto mb-2 text-gray-400 dark:text-gray-500" />
                              <p className="text-gray-600 dark:text-gray-400">Click to upload fix photo</p>
                            </div>
                          )}
                          <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/*"
                            onChange={handleFixPhotoSelect}
                            className="hidden"
                            capture="environment"
                          />
                        </div>

                        {location && (
                          <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-3">
                            <p className="text-sm text-green-800 dark:text-green-200">
                              ✓ Location captured: {location.latitude.toFixed(6)}, {location.longitude.toFixed(6)}
                            </p>
                          </div>
                        )}

                        <button
                          onClick={handleSubmitFix}
                          disabled={submittingFix || !fixPhoto || !location}
                          className="btn-primary w-full disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
                        >
                          {submittingFix ? (
                            <>
                              <Loader className="w-5 h-5 animate-spin" />
                              <span>Submitting...</span>
                            </>
                          ) : (
                            <>
                              <CheckCircle className="w-5 h-5" />
                              <span>Mark as Fixed</span>
                            </>
                          )}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}

      <Footer />
    </div>
  )
}

