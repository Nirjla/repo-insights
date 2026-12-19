import { useAuth } from "@/lib/api/context/auth/AuthContext";
import { Navigate } from "react-router";

interface AuthGuardProps {
      children: React.ReactNode;
}

export default function AuthGuard({ children }: AuthGuardProps) {
      const { isAuthenticated, isLoading } = useAuth();

      if (isLoading) {
            return (
                  <div className="fixed inset-0 flex items-center justify-center bg-background">
                        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
                  </div>
            );
      }

      return isAuthenticated ? <>{children}</> : <Navigate to="/login" replace />;
}