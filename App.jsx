import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './hooks/useAuth'
import Header from './components/Header'
import SetupPage from './pages/SetupPage'
import VotePage from './pages/VotePage'
import ResultsPage from './pages/ResultsPage'
import LeaderboardPage from './pages/LeaderboardPage'
import AdminDashboard from './pages/admin/AdminDashboard'
import AdminSeasons from './pages/admin/AdminSeasons'
import AdminPlayers from './pages/admin/AdminPlayers'
import AdminGames from './pages/admin/AdminGames'
import AdminReports from './pages/admin/AdminReports'
import { LoadingSpinner } from './components/UI'

function ProtectedAdmin({ children }) {
  const { isAdmin, loading } = useAuth()
  if (loading) return <div className="flex justify-center py-20"><LoadingSpinner size="lg" /></div>
  if (!isAdmin) return <Navigate to="/" replace />
  return children
}

function AppRoutes() {
  const { settingsExist, loading } = useAuth()

  if (loading) {
    return (
      <div className="min-h-screen bg-tiger-black flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="w-12 h-12 border-2 border-tiger-yellow/20 border-t-tiger-yellow rounded-full animate-spin mx-auto" />
          <p className="font-display text-tiger-yellow tracking-widest text-xl">LOADING...</p>
        </div>
      </div>
    )
  }

  if (settingsExist === false) {
    return <SetupPage />
  }

  return (
    <div className="min-h-screen bg-tiger-black text-white">
      {/* Tiger stripe background */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden opacity-[0.015] -z-0">
        {[...Array(10)].map((_, i) => (
          <div key={i} className="absolute bg-tiger-yellow transform -rotate-12"
            style={{ width: '60px', height: '100vh', left: `${i * 200 - 100}px`, top: 0 }} />
        ))}
      </div>

      <div className="relative z-10">
        <Header />
        <main className="min-h-[calc(100vh-56px)]">
          <Routes>
            <Route path="/" element={<VotePage />} />
            <Route path="/results" element={<ResultsPage />} />
            <Route path="/leaderboard" element={<LeaderboardPage />} />
            <Route path="/admin" element={<ProtectedAdmin><AdminDashboard /></ProtectedAdmin>} />
            <Route path="/admin/seasons" element={<ProtectedAdmin><AdminSeasons /></ProtectedAdmin>} />
            <Route path="/admin/players" element={<ProtectedAdmin><AdminPlayers /></ProtectedAdmin>} />
            <Route path="/admin/games" element={<ProtectedAdmin><AdminGames /></ProtectedAdmin>} />
            <Route path="/admin/reports" element={<ProtectedAdmin><AdminReports /></ProtectedAdmin>} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>

        {/* Footer */}
        <footer className="border-t border-tiger-yellow/10 py-4 text-center">
          <p className="font-body text-xs text-gray-700 tracking-wider">🐯 TIGER VOTES — Anonymous Team Voting System</p>
        </footer>
      </div>
    </div>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  )
}
