import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { MapPin, TrendingUp, Shield, Clock, ArrowRight, CheckCircle, Sparkles, Zap, Users, BarChart3 } from 'lucide-react'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'

export default function Home({ socket }) {
  const features = [
    {
      icon: MapPin,
      title: 'Real-time Reporting',
      description: 'Report potholes instantly with geotagged photos',
      color: 'from-blue-500 to-cyan-500'
    },
    {
      icon: TrendingUp,
      title: 'Track Progress',
      description: 'Monitor the status of your reports in real-time',
      color: 'from-purple-500 to-pink-500'
    },
    {
      icon: Shield,
      title: 'Transparent Process',
      description: 'View verification and fix updates from municipalities',
      color: 'from-green-500 to-emerald-500'
    },
    {
      icon: Clock,
      title: 'Quick Response',
      description: 'Get faster municipal responses through our platform',
      color: 'from-orange-500 to-red-500'
    }
  ]

  const stats = [
    { label: 'Reports Submitted', value: '10,000+', icon: BarChart3, color: 'from-blue-500 to-indigo-600' },
    { label: 'Issues Fixed', value: '8,500+', icon: CheckCircle, color: 'from-green-500 to-emerald-600' },
    { label: 'Active Municipalities', value: '50+', icon: Users, color: 'from-purple-500 to-pink-600' },
    { label: 'Citizens Engaged', value: '25,000+', icon: Sparkles, color: 'from-orange-500 to-red-600' }
  ]

  return (
    <div className="min-h-screen flex flex-col relative overflow-hidden">
      <Navbar />
      
      <main className="flex-1">
        {/* Animated Background */}
        <div className="fixed inset-0 overflow-hidden pointer-events-none -z-10">
          <div className="absolute -top-40 -right-40 w-96 h-96 bg-blue-400 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob"></div>
          <div className="absolute -bottom-40 -left-40 w-96 h-96 bg-purple-400 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob animation-delay-2000"></div>
          <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-indigo-400 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob animation-delay-4000"></div>
        </div>

        {/* Hero Section */}
        <section className="relative py-24 px-4 sm:px-6 lg:px-8">
          <div className="max-w-7xl mx-auto">
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8 }}
              className="text-center relative z-10"
            >
              <motion.div
                initial={{ scale: 0, rotate: -180 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ delay: 0.3, type: 'spring', stiffness: 200 }}
                className="inline-flex items-center justify-center w-24 h-24 bg-gradient-to-br from-blue-500 via-indigo-500 to-purple-500 rounded-3xl mb-8 shadow-2xl"
              >
                <Zap className="w-12 h-12 text-white" />
              </motion.div>
              
              <motion.h1
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 }}
                className="text-6xl md:text-7xl lg:text-8xl font-black mb-6 leading-tight"
              >
                <span className="bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 bg-clip-text text-transparent">
                  Report Potholes.
                </span>
                <br />
                <span className="bg-gradient-to-r from-purple-600 via-pink-600 to-red-600 bg-clip-text text-transparent">
                  Track Fixes.
                </span>
                <br />
                <span className="bg-gradient-to-r from-green-600 via-emerald-600 to-teal-600 bg-clip-text text-transparent">
                  Build Better Roads.
                </span>
              </motion.h1>
              
              <motion.p
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.6 }}
                className="text-2xl md:text-3xl text-gray-600 dark:text-gray-300 mb-12 max-w-3xl mx-auto font-medium"
              >
                Join thousands of citizens making their cities safer, one report at a time.
              </motion.p>
              
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.8 }}
                className="flex flex-col sm:flex-row gap-6 justify-center items-center"
              >
                <Link to="/report">
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    className="btn-primary text-xl px-12 py-5 flex items-center space-x-3 shadow-2xl"
                  >
                    <span>Report a Pothole</span>
                    <ArrowRight className="w-6 h-6" />
                  </motion.button>
                </Link>
                <Link to="/map">
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    className="btn-secondary text-xl px-12 py-5 flex items-center space-x-3"
                  >
                    <MapPin className="w-6 h-6" />
                    <span>View Map</span>
                  </motion.button>
                </Link>
              </motion.div>
              
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 1 }}
                className="flex gap-4 justify-center items-center mt-6"
              >
                <Link to="/user/login" className="text-blue-600 dark:text-blue-400 hover:underline font-semibold">
                  Login
                </Link>
                <span className="text-gray-400">|</span>
                <Link to="/user/signup" className="text-blue-600 dark:text-blue-400 hover:underline font-semibold">
                  Sign Up
                </Link>
              </motion.div>
            </motion.div>
          </div>
        </section>

        {/* Stats Section */}
        <section className="relative py-16 px-4 sm:px-6 lg:px-8">
          <div className="max-w-7xl mx-auto">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
              {stats.map((stat, index) => {
                const Icon = stat.icon
                return (
                  <motion.div
                    key={stat.label}
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: index * 0.1, duration: 0.5 }}
                    className="card text-center relative overflow-hidden group"
                  >
                    <div className={`absolute inset-0 bg-gradient-to-br ${stat.color} opacity-0 group-hover:opacity-10 transition-opacity duration-300`}></div>
                    <div className="relative z-10">
                      <div className={`inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br ${stat.color} rounded-2xl mb-4 shadow-lg`}>
                        <Icon className="w-8 h-8 text-white" />
                      </div>
                      <div className="text-4xl md:text-5xl font-black mb-2 bg-gradient-to-r from-gray-900 to-gray-700 dark:from-white dark:to-gray-200 bg-clip-text text-transparent">
                        {stat.value}
                      </div>
                      <div className="text-sm md:text-base font-semibold text-gray-600 dark:text-gray-400">{stat.label}</div>
                    </div>
                  </motion.div>
                )
              })}
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section className="relative py-24 px-4 sm:px-6 lg:px-8">
          <div className="max-w-7xl mx-auto">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.6 }}
              className="text-center mb-20"
            >
              <h2 className="text-5xl md:text-6xl font-black mb-6 bg-gradient-to-r from-gray-900 via-gray-800 to-gray-900 dark:from-white dark:via-gray-100 dark:to-white bg-clip-text text-transparent">
                Why Choose Pothole Reporter?
              </h2>
              <p className="text-2xl text-gray-600 dark:text-gray-400 max-w-2xl mx-auto">
                A comprehensive platform designed for citizens and municipalities
              </p>
            </motion.div>

            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
              {features.map((feature, index) => {
                const Icon = feature.icon
                return (
                  <motion.div
                    key={feature.title}
                    initial={{ opacity: 0, y: 30 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.15, duration: 0.6 }}
                    whileHover={{ y: -10, scale: 1.02 }}
                    className="card relative overflow-hidden group cursor-pointer"
                  >
                    <div className={`absolute inset-0 bg-gradient-to-br ${feature.color} opacity-0 group-hover:opacity-10 transition-opacity duration-300`}></div>
                    <div className="relative z-10">
                      <div className={`w-16 h-16 bg-gradient-to-br ${feature.color} rounded-2xl flex items-center justify-center mb-6 shadow-xl group-hover:scale-110 transition-transform duration-300`}>
                        <Icon className="w-8 h-8 text-white" />
                      </div>
                      <h3 className="text-2xl font-bold mb-3 text-gray-900 dark:text-gray-100">
                        {feature.title}
                      </h3>
                      <p className="text-gray-600 dark:text-gray-400 leading-relaxed">
                        {feature.description}
                      </p>
                    </div>
                  </motion.div>
                )
              })}
            </div>
          </div>
        </section>

        {/* How It Works Section */}
        <section className="relative py-24 px-4 sm:px-6 lg:px-8 bg-white/50 dark:bg-gray-900/50 backdrop-blur-sm">
          <div className="max-w-7xl mx-auto">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.6 }}
              className="text-center mb-20"
            >
              <h2 className="text-5xl md:text-6xl font-black mb-6 bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
                How It Works
              </h2>
            </motion.div>

            <div className="grid md:grid-cols-3 gap-12">
              {[
                { step: '1', title: 'Take a Photo', desc: 'Capture the pothole with your phone camera', icon: '📸' },
                { step: '2', title: 'Auto-Location', desc: 'We automatically tag your location', icon: '📍' },
                { step: '3', title: 'Track Progress', desc: 'Watch as municipalities fix the issue', icon: '✅' }
              ].map((item, index) => (
                <motion.div
                  key={item.step}
                  initial={{ opacity: 0, x: -30 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.2, duration: 0.6 }}
                  className="relative text-center"
                >
                  <motion.div
                    whileHover={{ scale: 1.1, rotate: 5 }}
                    className="card"
                  >
                    <div className="text-6xl mb-4">{item.icon}</div>
                    <div className="w-20 h-20 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-full flex items-center justify-center mx-auto mb-6 text-white text-3xl font-black shadow-2xl">
                      {item.step}
                    </div>
                    <h3 className="text-2xl font-bold mb-3 text-gray-900 dark:text-gray-100">
                      {item.title}
                    </h3>
                    <p className="text-gray-600 dark:text-gray-400 text-lg">
                      {item.desc}
                    </p>
                  </motion.div>
                  {index < 2 && (
                    <div className="hidden md:block absolute top-1/2 -right-6 transform -translate-y-1/2">
                      <ArrowRight className="w-12 h-12 text-blue-400 opacity-50" />
                    </div>
                  )}
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="relative py-24 px-4 sm:px-6 lg:px-8">
          <div className="max-w-4xl mx-auto text-center">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.6 }}
              className="card bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 text-white relative overflow-hidden"
            >
              <div className="absolute inset-0 bg-black/10"></div>
              <div className="relative z-10">
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
                  className="w-32 h-32 bg-white/20 rounded-full mx-auto mb-8 flex items-center justify-center"
                >
                  <CheckCircle className="w-16 h-16 text-white" />
                </motion.div>
                <h2 className="text-4xl md:text-5xl font-black mb-6">
                  Ready to Make a Difference?
                </h2>
                <p className="text-xl mb-10 text-blue-100">
                  Start reporting potholes in your area and help build safer roads for everyone.
                </p>
                <Link to="/report">
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    className="btn-primary bg-white text-blue-600 hover:bg-blue-50 text-xl px-12 py-5 inline-flex items-center space-x-3 shadow-2xl"
                  >
                    <span>Get Started Now</span>
                    <ArrowRight className="w-6 h-6" />
                  </motion.button>
                </Link>
              </div>
            </motion.div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  )
}
