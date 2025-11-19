import { BrowserRouter, Navigate, Route, Routes } from "react-router"
import LoginPage from "./pages/login"
import DashboardLayout from "./layout/dashboard-layout"
import Dashboard from "./pages/dashboard"
import RepositoryHealth from "./pages/repository-health"
import Settings from "./pages/settings"
import RepositorySentiment from "./pages/repository-sentiment"
// import { AuthProvider } from "./lib/contexts/AuthContext"
import RepositoryDetails from "./pages/repository-details"
import { AuthProvider } from "./lib/api/context/auth/AuthContext"
import AuthGuard from "./lib/api/context/auth/AuthGuard"
import { ReactQueryDevtools } from "@tanstack/react-query-devtools"

function App() {
  return (
    <>
      <ReactQueryDevtools initialIsOpen={false} />
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Navigate to="/login" replace />} />
            <Route path="/login" element={<LoginPage />} />
            <Route
              path="/dashboard"
              element={
                <AuthGuard>
                  <DashboardLayout />
                </AuthGuard>
              }
            >
              <Route index element={<Dashboard />} />
              <Route path="repository/:id/details" element={<RepositoryDetails />} />
              <Route path="settings" element={<Settings />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </>
  )
}

export default App

