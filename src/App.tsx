import React, { useState } from 'react'
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { useAuth } from './hooks/useAuth'
import Layout from './components/Layout'
import LoginForm from './components/Auth/LoginForm'
import Dashboard from './components/Dashboard/Dashboard'
import MultiStepForm from './components/Form/MultiStepForm'
import { ArrowLeft } from 'lucide-react'

function AppContent() {
  const { user, company, loading } = useAuth()
  const [showForm, setShowForm] = useState(false)
  const location = useLocation()

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <div className="text-lg text-gray-600">Loading...</div>
        </div>
      </div>
    )
  }

  if (!user || !company) {
    return <LoginForm />
  }

  return (
    <Layout>
      <Routes>
        <Route
          path="/"
          element={
            showForm ? (
              <div className="animate-fade-in">
                <div className="mb-6">
                  <button
                    onClick={() => setShowForm(false)}
                    className="flex items-center space-x-2 text-blue-600 hover:text-blue-800 text-sm font-medium transition-colors group"
                  >
                    <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
                    <span>Back to Dashboard</span>
                  </button>
                </div>
                <MultiStepForm />
              </div>
            ) : (
              <div className="animate-fade-in">
                <Dashboard onNewSubmission={() => setShowForm(true)} />
              </div>
            )
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Layout>
  )
}

function App() {
  return (
    <Router>
      <AppContent />
    </Router>
  )
}

export default App