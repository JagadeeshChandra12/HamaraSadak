import { useState, useEffect, useRef } from 'react'
import { MapContainer, TileLayer, Marker, Popup, Circle, useMap, CircleMarker } from 'react-leaflet'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  MapPin, AlertCircle, CheckCircle, Clock, ThumbsUp, Flag, X, ZoomIn, 
  Search, Filter, Layers, Navigation, Share2, Download, RefreshCw, 
  Calendar, TrendingUp, BarChart3, Info, Maximize2
} from 'lucide-react'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import axios from 'axios'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { getPhotoUrl } from '../utils/photoUrl'
import { getApiUrl } from '../utils/apiConfig'

const API_URL = getApiUrl()

// Fix Leaflet default marker icons
delete L.Icon.Default.prototype._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
})

function createStatusIcon(status) {
  const colors = {
    'fixed': '#10b981',
    'in-progress': '#f59e0b',
    'open': '#ef4444'
  }
  
  return L.divIcon({
    className: 'custom-marker',
    html: `
      <div style="
        width: 36px;
        height: 36px;
        background-color: ${colors[status] || colors.open};
        border: 4px solid white;
        border-radius: 50%;
        box-shadow: 0 4px 12px rgba(0,0,0,0.4);
        display: flex;
        align-items: center;
        justify-content: center;
      ">
        <div style="
          width: 16px;
          height: 16px;
          background-color: white;
          border-radius: 50%;
        "></div>
      </div>
    `,
    iconSize: [36, 36],
    iconAnchor: [18, 18]
  })
}

function MapController({ center, zoom }) {
  const map = useMap()
  
  useEffect(() => {
    if (center && zoom) {
      map.setView(center, zoom)
      map.invalidateSize()
    }
  }, [center, zoom, map])
  
  return null
}

export default function MapView({ socket, user }) {
  const [reports, setReports] = useState([])
  const [selectedReport, setSelectedReport] = useState(null)
  const [filter, setFilter] = useState('all')
  const [loading, setLoading] = useState(true)
  const [center, setCenter] = useState([28.6139, 77.2090]) // Default to Delhi
  const [zoom, setZoom] = useState(13)
  const [searchQuery, setSearchQuery] = useState('')
  const [showFilters, setShowFilters] = useState(false)
  const [dateFilter, setDateFilter] = useState('all')
  const [mapType, setMapType] = useState('standard')
  const [showHeatmap, setShowHeatmap] = useState(false)
  const [showFullscreen, setShowFullscreen] = useState(false)
  const mapRef = useRef(null)

  useEffect(() => {
    // Get user's location for map center
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setCenter([position.coords.latitude, position.coords.longitude])
          setZoom(15)
        },
        () => {
          // Use default if location access denied
        }
      )
    }
  }, [])

  useEffect(() => {
    fetchReports()

    if (socket) {
      // Listen for connection confirmation
      socket.on('connected', (data) => {
        console.log('✅ Connected to real-time updates:', data.message)
        console.log(`📡 Total users online: ${data.connectedUsers}`)
      })

      // Listen for new reports - ALL users will see this
      socket.on('new-report', (report) => {
        console.log('🆕 New report received:', report.id || report._id)
        // Ensure report has proper id format
        const reportWithId = {
          ...report,
          id: report.id || report._id || Date.now().toString()
        }
        setReports(prev => {
          // Check if report already exists (avoid duplicates)
          const exists = prev.some(r => 
            (r.id === reportWithId.id) || 
            (r._id === reportWithId.id) || 
            (r._id === reportWithId._id)
          )
          if (exists) {
            console.log('⚠️ Report already exists, updating instead')
            return prev.map(r => 
              (r.id === reportWithId.id || r._id === reportWithId.id) ? reportWithId : r
            )
          }
          return [reportWithId, ...prev] // Add new report at the beginning
        })
      })
      
      socket.on('report-updated', (updatedReport) => {
        const reportId = updatedReport.id || updatedReport._id
        console.log('📝 Report updated on public map:', reportId, 'Status:', updatedReport.status)
        setReports(prev => {
          const updated = prev.map(r => {
            const rId = r.id || r._id
            if (rId === reportId || rId?.toString() === reportId?.toString()) {
              console.log('✅ Updated report in public map view:', updatedReport)
              return { ...updatedReport, id: reportId }
            }
            return r
          })
          
          // If report not found (newly closed or updated), ensure it's in the list
          const exists = updated.some(r => {
            const rId = r.id || r._id
            return rId === reportId || rId?.toString() === reportId?.toString()
          })
          
          if (!exists) {
            console.log('📝 Report not in list, adding it:', updatedReport)
            return [{ ...updatedReport, id: reportId }, ...updated]
          }
          
          return updated
        })
      })
      
      socket.on('report-fixed', (fixedReport) => {
        const reportId = fixedReport.id || fixedReport._id
        console.log('✅ Report fixed on public map:', reportId)
        setReports(prev => prev.map(r => {
          const rId = r.id || r._id
          if (rId === reportId || rId?.toString() === reportId?.toString()) {
            console.log('✅ Updated fixed report in public map view:', fixedReport)
            return { ...fixedReport, id: reportId }
          }
          return r
        }))
      })
    }

    return () => {
      if (socket) {
        socket.off('connected')
        socket.off('new-report')
        socket.off('report-updated')
        socket.off('report-fixed')
      }
    }
  }, [socket])

  const fetchReports = async () => {
    try {
      setLoading(true)
      const response = await axios.get(`${API_URL}/reports`)
      if (response.data.success) {
        // Ensure all reports have proper id format
        const formattedReports = response.data.data.map(report => ({
          ...report,
          id: report.id || report._id || Date.now().toString()
        }))
        console.log(`📊 Loaded ${formattedReports.length} reports from server`)
        
        // Debug: Log sample photo URLs
        if (formattedReports.length > 0 && formattedReports[0].photoUrl) {
          console.log(`📸 Sample report photoUrl from API: ${formattedReports[0].photoUrl}`);
          console.log(`📸 Converted photoUrl would be: ${getPhotoUrl(formattedReports[0].photoUrl)}`);
        }
        
        setReports(formattedReports)
      }
    } catch (error) {
      console.error('Failed to fetch reports:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleUpvote = async (reportId) => {
    try {
      const response = await axios.post(`${API_URL}/reports/${reportId}/upvote`)
      if (response.data.success) {
        setReports(prev => prev.map(r => 
          r.id === reportId ? response.data.data : r
        ))
      }
    } catch (error) {
      console.error('Failed to upvote:', error)
    }
  }

  const handleFlag = async (reportId) => {
    try {
      const response = await axios.post(`${API_URL}/reports/${reportId}/flag`)
      if (response.data.success) {
        setReports(prev => prev.map(r => 
          r.id === reportId ? response.data.data : r
        ))
      }
    } catch (error) {
      console.error('Failed to flag:', error)
    }
  }

  const goToMyLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setCenter([position.coords.latitude, position.coords.longitude])
          setZoom(15)
        },
        () => {
          alert('Unable to get your location')
        }
      )
    }
  }

  const shareMap = () => {
    if (navigator.share) {
      navigator.share({
        title: 'Pothole Reports Map',
        text: 'Check out pothole reports on the map',
        url: window.location.href
      })
    } else {
      navigator.clipboard.writeText(window.location.href)
      alert('Map link copied to clipboard!')
    }
  }

  const filteredReports = reports.filter(report => {
    // Status filter (case-insensitive)
    const reportStatus = (report.status || 'open').toLowerCase()
    const filterValue = filter.toLowerCase()
    const matchesStatus = filter === 'all' || reportStatus === filterValue
    
    // Search filter
    const matchesSearch = !searchQuery || 
      report.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      report.id?.toLowerCase().includes(searchQuery.toLowerCase())
    
    // Date filter
    const matchesDate = dateFilter === 'all' || (() => {
      const reportDate = new Date(report.reportedAt || report.createdAt)
      const now = new Date()
      const diffDays = Math.floor((now - reportDate) / (1000 * 60 * 60 * 24))
      
      switch(dateFilter) {
        case 'today': return diffDays === 0
        case 'week': return diffDays <= 7
        case 'month': return diffDays <= 30
        default: return true
      }
    })()
    
    return matchesStatus && matchesSearch && matchesDate
  })
  
  // Debug: Log reports and photos
  useEffect(() => {
    console.log('📊 MapView - Total reports:', reports.length)
    console.log('📊 MapView - Filter:', filter)
    console.log('📊 MapView - Filtered reports:', filteredReports.length)
    console.log('📊 MapView - Reports with photos:', reports.filter(r => r.photoUrl).length)
    if (reports.length > 0) {
      console.log('📸 Sample report:', {
        id: reports[0].id,
        status: reports[0].status,
        hasPhoto: !!reports[0].photoUrl,
        photoUrl: reports[0].photoUrl
      })
    }
  }, [reports, filter, filteredReports])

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

  const getTileLayer = () => {
    switch(mapType) {
      case 'satellite':
        return 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'
      case 'terrain':
        return 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png'
      default:
        return 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png'
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-400">Loading map...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex flex-col bg-gray-50 dark:bg-gray-900">
      <Navbar />
      
      <main className="flex-1 relative" style={{ height: 'calc(100vh - 160px)', minHeight: '600px' }}>
        {/* Top Control Bar */}
        <div className="absolute top-4 left-4 right-4 z-[1000] flex flex-wrap gap-2">
          {/* Search Bar */}
          <div className="flex-1 min-w-[200px] max-w-md">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search reports..."
                className="w-full pl-10 pr-4 py-3 rounded-xl border-2 border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent shadow-lg"
              />
            </div>
          </div>

          {/* Filter Button */}
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => setShowFilters(!showFilters)}
            className={`px-4 py-3 rounded-xl font-semibold shadow-lg flex items-center space-x-2 ${
              showFilters 
                ? 'bg-blue-600 text-white' 
                : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300'
            }`}
          >
            <Filter className="w-5 h-5" />
            <span className="hidden sm:inline">Filters</span>
          </motion.button>

          {/* Map Type */}
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => {
              const types = ['standard', 'satellite', 'terrain']
              setMapType(types[(types.indexOf(mapType) + 1) % types.length])
            }}
            className="px-4 py-3 rounded-xl font-semibold shadow-lg bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 flex items-center space-x-2"
            title="Switch map style"
          >
            <Layers className="w-5 h-5" />
          </motion.button>

          {/* My Location */}
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={goToMyLocation}
            className="px-4 py-3 rounded-xl font-semibold shadow-lg bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 flex items-center space-x-2"
            title="Go to my location"
          >
            <Navigation className="w-5 h-5" />
          </motion.button>

          {/* Share */}
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={shareMap}
            className="px-4 py-3 rounded-xl font-semibold shadow-lg bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 flex items-center space-x-2"
            title="Share map"
          >
            <Share2 className="w-5 h-5" />
          </motion.button>

          {/* Refresh */}
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={fetchReports}
            className="px-4 py-3 rounded-xl font-semibold shadow-lg bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 flex items-center space-x-2"
            title="Refresh reports"
          >
            <RefreshCw className="w-5 h-5" />
          </motion.button>
        </div>

        {/* Filter Panel */}
        <AnimatePresence>
          {showFilters && (
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="absolute top-20 left-4 z-[1000] bg-white dark:bg-gray-800 rounded-2xl shadow-2xl p-6 w-80"
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100">Filters</h3>
                <button
                  onClick={() => setShowFilters(false)}
                  className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Status Filter */}
              <div className="mb-4">
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                  Status
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {['all', 'open', 'in-progress', 'fixed', 'closed'].map(status => (
                    <button
                      key={status}
                      onClick={() => setFilter(status)}
                      className={`px-3 py-2 rounded-lg text-sm font-semibold transition-all ${
                        filter === status
                          ? 'bg-blue-600 text-white'
                          : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
                      }`}
                    >
                      {status === 'all' ? 'All' : status.replace('-', ' ')}
                    </button>
                  ))}
                </div>
              </div>

              {/* Date Filter */}
              <div className="mb-4">
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2 flex items-center gap-2">
                  <Calendar className="w-4 h-4" />
                  Date Range
                </label>
                <select
                  value={dateFilter}
                  onChange={(e) => setDateFilter(e.target.value)}
                  className="w-full px-4 py-2 rounded-lg border-2 border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="all">All Time</option>
                  <option value="today">Today</option>
                  <option value="week">Last Week</option>
                  <option value="month">Last Month</option>
                </select>
              </div>

              {/* Stats */}
              <div className="pt-4 border-t border-gray-200 dark:border-gray-700">
                <p className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">Results</p>
                <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                  {filteredReports.length} <span className="text-sm text-gray-600 dark:text-gray-400">reports</span>
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Status Filter Buttons (Compact) */}
        <div className="absolute top-4 right-4 z-[1000] flex flex-col gap-2">
          {['all', 'open', 'in-progress', 'fixed', 'closed'].map(filterType => {
            const count = reports.filter(r => filterType === 'all' ? true : r.status === filterType).length
            const colors = {
              'all': 'bg-blue-600',
              'open': 'bg-red-600',
              'in-progress': 'bg-yellow-600',
              'fixed': 'bg-green-600',
              'closed': 'bg-gray-600'
            }
            
            return (
              <motion.button
                key={filterType}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setFilter(filterType)}
                className={`px-4 py-2 rounded-xl font-semibold shadow-lg flex items-center space-x-2 text-white ${colors[filterType]} ${
                  filter === filterType ? 'ring-4 ring-white' : ''
                }`}
              >
                {filterType === 'open' && <AlertCircle className="w-4 h-4" />}
                {filterType === 'in-progress' && <Clock className="w-4 h-4" />}
                {filterType === 'fixed' && <CheckCircle className="w-4 h-4" />}
                {filterType === 'all' && <BarChart3 className="w-4 h-4" />}
                <span className="hidden sm:inline">{filterType === 'all' ? 'All' : filterType.replace('-', ' ')}</span>
                <span className="bg-white/30 px-2 py-0.5 rounded-full text-xs">{count}</span>
              </motion.button>
            )
          })}
        </div>

        {/* Map */}
        <div className="absolute inset-0" style={{ height: '100%', width: '100%' }}>
          <MapContainer
            center={center}
            zoom={zoom}
            style={{ height: '100%', width: '100%', zIndex: 1 }}
            ref={mapRef}
            whenReady={(mapInstance) => {
              // Map is ready - invalidate size to ensure proper rendering
              setTimeout(() => {
                mapInstance.target.invalidateSize()
              }, 100)
            }}
          >
            <MapController center={center} zoom={zoom} />
          
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url={getTileLayer()}
          />
          
          {filteredReports.map(report => {
            if (!report.location || !report.location.latitude || !report.location.longitude) {
              return null
            }
            
            const reportId = report.id || report._id || 'unknown'
            
            return (
              <Marker
                key={reportId}
                position={[report.location.latitude, report.location.longitude]}
                icon={createStatusIcon(report.status || 'open')}
                eventHandlers={{
                  click: () => setSelectedReport(report)
                }}
              >
                <Popup>
                  <div className="text-center min-w-[150px]">
                    <p className="font-semibold mb-1">Report #{String(reportId).substring(0, 8)}</p>
                    <p className="text-xs text-gray-600 capitalize mb-2">{report.status || 'open'}</p>
                    <button
                      onClick={() => setSelectedReport(report)}
                      className="text-xs text-blue-600 hover:underline"
                    >
                      View Details
                    </button>
                  </div>
                </Popup>
              </Marker>
            )
          })}

          {/* Heatmap Circles (for hotspots) */}
          {showHeatmap && filteredReports.map(report => (
            <CircleMarker
              key={`heat-${report.id || report._id}`}
              center={[report.location.latitude, report.location.longitude]}
              radius={15}
              pathOptions={{
                color: report.status === 'fixed' ? '#10b981' : report.status === 'in-progress' ? '#f59e0b' : '#ef4444',
                fillColor: report.status === 'fixed' ? '#10b981' : report.status === 'in-progress' ? '#f59e0b' : '#ef4444',
                fillOpacity: 0.3,
                weight: 2
              }}
            />
          ))}
          </MapContainer>
        </div>

        {/* Report Detail Panel */}
        <AnimatePresence>
          {selectedReport && (
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25 }}
              className="absolute top-0 right-0 h-full w-full sm:w-96 bg-white dark:bg-gray-800 shadow-2xl z-[1000] overflow-y-auto"
            >
              <div className="sticky top-0 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 p-4 flex items-center justify-between backdrop-blur-lg">
                <h3 className="text-xl font-bold text-gray-900 dark:text-gray-100">Report Details</h3>
                <button
                  onClick={() => setSelectedReport(null)}
                  className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 space-y-6">
                {/* Status Badge */}
                <div className={`inline-flex items-center space-x-2 px-4 py-2 rounded-full ${getStatusColor(selectedReport.status)}`}>
                  {getStatusIcon(selectedReport.status)}
                  <span className="font-semibold capitalize">{selectedReport.status.replace('-', ' ')}</span>
                </div>

                {/* Report ID */}
                <div className="bg-gray-50 dark:bg-gray-700 rounded-xl p-4">
                  <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Report ID</p>
                  <p className="font-mono font-bold text-gray-900 dark:text-gray-100">
                    #{String(selectedReport.id || selectedReport._id).substring(0, 12).toUpperCase()}
                  </p>
                </div>

                {/* Photos */}
                <div>
                  <h4 className="font-semibold text-gray-900 dark:text-gray-100 mb-2 flex items-center gap-2">
                    Before Photo
                  </h4>
                  <img
                    src={getPhotoUrl(selectedReport.photoUrl)}
                    alt="Report"
                    className="w-full h-64 object-cover rounded-xl border-2 border-gray-200 dark:border-gray-700 shadow-lg"
                    onError={(e) => {
                      console.error('❌ Image failed to load:', selectedReport.photoUrl);
                      console.error('   Converted URL:', getPhotoUrl(selectedReport.photoUrl));
                      e.target.src = 'https://via.placeholder.com/400x300?text=Image+Not+Available'
                    }}
                    onLoad={() => {
                      console.log('✅ Image loaded successfully:', getPhotoUrl(selectedReport.photoUrl));
                    }}
                  />
                </div>

                {selectedReport.fixPhotoUrl && (
                  <div>
                    <h4 className="font-semibold text-gray-900 dark:text-gray-100 mb-2 flex items-center gap-2">
                      After Photo {selectedReport.verified && <span className="text-green-600 dark:text-green-400 text-sm">✓ Verified</span>}
                    </h4>
                    <img
                      src={getPhotoUrl(selectedReport.fixPhotoUrl)}
                      alt="Fix"
                      className="w-full h-64 object-cover rounded-xl border-2 border-gray-200 dark:border-gray-700 shadow-lg"
                      onError={(e) => {
                        console.error('❌ Fix image failed to load:', selectedReport.fixPhotoUrl);
                        console.error('   Converted URL:', getPhotoUrl(selectedReport.fixPhotoUrl));
                        e.target.src = 'https://via.placeholder.com/400x300?text=Image+Not+Available'
                      }}
                      onLoad={() => {
                        console.log('✅ Fix image loaded successfully:', getPhotoUrl(selectedReport.fixPhotoUrl));
                      }}
                    />
                  </div>
                )}

                {/* Description */}
                {selectedReport.description && (
                  <div>
                    <h4 className="font-semibold text-gray-900 dark:text-gray-100 mb-2">Description</h4>
                    <p className="text-gray-600 dark:text-gray-400">{selectedReport.description}</p>
                  </div>
                )}

                {/* Location */}
                <div>
                  <h4 className="font-semibold text-gray-900 dark:text-gray-100 mb-2 flex items-center gap-2">
                    <MapPin className="w-4 h-4" />
                    Location
                  </h4>
                  <div className="bg-gray-50 dark:bg-gray-700 rounded-xl p-4">
                    <p className="text-sm font-mono text-gray-900 dark:text-gray-100">
                      {selectedReport.location.latitude.toFixed(6)}, {selectedReport.location.longitude.toFixed(6)}
                    </p>
                    <a
                      href={`https://www.google.com/maps?q=${selectedReport.location.latitude},${selectedReport.location.longitude}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-blue-600 dark:text-blue-400 hover:underline mt-2 inline-block"
                    >
                      Open in Google Maps →
                    </a>
                  </div>
                </div>

                {/* Dates */}
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600 dark:text-gray-400">Reported:</span>
                    <span className="text-gray-900 dark:text-gray-100 font-semibold">
                      {new Date(selectedReport.reportedAt || selectedReport.createdAt).toLocaleDateString('en-US', {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </span>
                  </div>
                  {selectedReport.fixedAt && (
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600 dark:text-gray-400">Fixed:</span>
                      <span className="text-gray-900 dark:text-gray-100 font-semibold">
                        {new Date(selectedReport.fixedAt).toLocaleDateString('en-US', {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </span>
                    </div>
                  )}
                </div>

                {/* Stats */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-blue-50 dark:bg-blue-900/20 rounded-xl p-4 text-center">
                    <ThumbsUp className="w-6 h-6 mx-auto mb-2 text-blue-600 dark:text-blue-400" />
                    <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">{selectedReport.upvotes || 0}</p>
                    <p className="text-xs text-gray-600 dark:text-gray-400">Upvotes</p>
                  </div>
                  <div className="bg-red-50 dark:bg-red-900/20 rounded-xl p-4 text-center">
                    <Flag className="w-6 h-6 mx-auto mb-2 text-red-600 dark:text-red-400" />
                    <p className="text-2xl font-bold text-red-600 dark:text-red-400">{selectedReport.flags || 0}</p>
                    <p className="text-xs text-gray-600 dark:text-gray-400">Flags</p>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex space-x-2 pt-4 border-t border-gray-200 dark:border-gray-700">
                  <button
                    onClick={() => handleUpvote(selectedReport.id || selectedReport._id)}
                    className="flex-1 flex items-center justify-center space-x-2 px-4 py-3 bg-blue-50 dark:bg-blue-900/20 hover:bg-blue-100 dark:hover:bg-blue-900/30 rounded-xl transition-colors text-blue-600 dark:text-blue-400 font-semibold"
                  >
                    <ThumbsUp className="w-5 h-5" />
                    <span>Upvote ({selectedReport.upvotes || 0})</span>
                  </button>
                  <button
                    onClick={() => handleFlag(selectedReport.id || selectedReport._id)}
                    className="flex-1 flex items-center justify-center space-x-2 px-4 py-3 bg-red-50 dark:bg-red-900/20 hover:bg-red-100 dark:hover:bg-red-900/30 rounded-xl transition-colors text-red-600 dark:text-red-400 font-semibold"
                  >
                    <Flag className="w-5 h-5" />
                    <span>Flag ({selectedReport.flags || 0})</span>
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Bottom Stats Bar */}
        <div className="absolute bottom-4 left-4 right-4 z-[1000] flex flex-wrap gap-2 justify-center">
          <div className="bg-white/90 dark:bg-gray-800/90 backdrop-blur-lg rounded-xl shadow-2xl px-6 py-4 flex items-center space-x-6">
            <div className="text-center">
              <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">{reports.length}</p>
              <p className="text-xs text-gray-600 dark:text-gray-400">Total Reports</p>
            </div>
            <div className="h-12 w-px bg-gray-200 dark:bg-gray-700"></div>
            <div className="text-center">
              <p className="text-2xl font-bold text-red-600">{reports.filter(r => r.status === 'open').length}</p>
              <p className="text-xs text-gray-600 dark:text-gray-400">Open</p>
            </div>
            <div className="h-12 w-px bg-gray-200 dark:bg-gray-700"></div>
            <div className="text-center">
              <p className="text-2xl font-bold text-yellow-600">{reports.filter(r => r.status === 'in-progress').length}</p>
              <p className="text-xs text-gray-600 dark:text-gray-400">In Progress</p>
            </div>
            <div className="h-12 w-px bg-gray-200 dark:bg-gray-700"></div>
            <div className="text-center">
              <p className="text-2xl font-bold text-green-600">{reports.filter(r => r.status === 'fixed').length}</p>
              <p className="text-xs text-gray-600 dark:text-gray-400">Fixed</p>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  )
}
