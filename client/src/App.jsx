import { Routes, Route } from 'react-router-dom'
import { ThemeProvider } from './context/ThemeContext'
import { NotificationProvider } from './context/NotificationContext'
import { AuthProvider } from './context/AuthContext'
import Navbar from './components/Navbar'
import Footer from './components/Footer'
import NotificationToast from './components/NotificationToast'
import ProtectedRoute from './components/ProtectedRoute'
import Landing from './pages/Landing'
import Events from './pages/Events'
import EventDetails from './pages/EventDetails'
import EventForm from './pages/EventForm'
import Dashboard from './pages/Dashboard'
import Login from './pages/Login'
import Signup from './pages/Signup'
import Certificate from './pages/Certificate'

export default function App() {
  return (
    <ThemeProvider>
      <NotificationProvider>
        <AuthProvider>
          <div className="flex min-h-screen flex-col">
            <Navbar />
            <div className="flex-1">
              <Routes>
                <Route path="/" element={<Landing />} />
                <Route path="/login" element={<Login />} />
                <Route path="/signup" element={<Signup />} />
                <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
                <Route path="/events" element={<Events />} />
                <Route path="/events/new" element={<ProtectedRoute adminOnly><EventForm /></ProtectedRoute>} />
                <Route path="/events/:id" element={<EventDetails />} />
                <Route path="/events/:id/edit" element={<ProtectedRoute adminOnly><EventForm /></ProtectedRoute>} />
                <Route path="/certificate/:regId" element={<ProtectedRoute><Certificate /></ProtectedRoute>} />
              </Routes>
            </div>
            <Footer />
            <NotificationToast />
          </div>
        </AuthProvider>
      </NotificationProvider>
    </ThemeProvider>
  )
}
