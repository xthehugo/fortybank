import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import Home from './pages/Home'
import Register from './pages/Register'
import Login from './pages/Login'
import BancaInternet from './pages/BancaInternet'
import Dashboard from './pages/Dashboard'
import './App.css'
import type { ReactNode } from 'react'
import { useEffect } from 'react'

interface ProtectedRouteProps {
  children: ReactNode
}

function ProtectedRoute({ children }: ProtectedRouteProps) {
  const { bancaVerificada } = useAuth()
  
  if (!bancaVerificada) {
    return <Navigate to="/banca-internet" />
  }
  
  return children
}

function AppContent() {
  const { restoreSession } = useAuth()

  useEffect(() => {
    // Restaurar sesión cuando la app se monta
    restoreSession()
  }, [])

  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/register" element={<Register />} />
      <Route path="/login" element={<Login />} />
      <Route path="/banca-internet" element={<BancaInternet />} />
      <Route path="/dashboard" element={
        <ProtectedRoute>
          <Dashboard />
        </ProtectedRoute>
      } />
    </Routes>
  )
}

function App() {
  return (
    <Router>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </Router>
  )
}

export default App
