import { ReactNode, useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { useWallet } from "@/context/WalletContext";
import { UserRole } from "@/context/AuthContext";
import { Loader2, Lock } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

interface ProtectedRouteProps {
  children: ReactNode;
  requiredRoles?: UserRole[];
  requiredTier?: "free" | "basic" | "premium" | "professional";
  redirectPath?: string;
  allowWalletAuth?: boolean;
}

const ProtectedRoute = ({ 
  children, 
  requiredRoles,
  requiredTier,
  redirectPath = "/auth",
  allowWalletAuth = true
}: ProtectedRouteProps) => {
  const { user, isLoading, subscription } = useAuth();
  const { isConnected } = useWallet();
  const location = useLocation();
  const navigate = useNavigate();
  const [showUpgradeModal, setShowUpgradeModal] = useState(true);

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen">
        <Loader2 className="h-10 w-10 text-gold animate-spin mb-4" />
        <p className="text-muted-foreground">Verifying your credentials...</p>
      </div>
    );
  }

  // Check if user is authenticated via traditional auth OR wallet
  const isAuthenticated = user || (allowWalletAuth && isConnected);

  // 1. Authentication Check
  if (!isAuthenticated) {
    return <Navigate to={redirectPath} state={{ from: location }} replace />;
  }

  // 2. Role Check
  if (requiredRoles && user?.role && !requiredRoles.includes(user.role)) {
    return <Navigate to="/unauthorized" state={{ from: location, requiredRoles }} replace />;
  }

  // 3. Subscription Tier Check
  if (requiredTier && requiredTier !== "free") {
    const tierLevels = { free: 0, basic: 1, premium: 2, professional: 3 };
    const userTier = subscription?.tier || "free";
    const userLevel = tierLevels[userTier as keyof typeof tierLevels] || 0;
    const requiredLevel = tierLevels[requiredTier];

    if (userLevel < requiredLevel) {
      if (showUpgradeModal) {
        return (
          <Dialog open={showUpgradeModal} onOpenChange={(open) => !open && navigate(-1)}>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2 text-gold">
                  <Lock className="h-5 w-5" />
                  Premium Feature Locked
                </DialogTitle>
                <DialogDescription className="pt-2">
                  This feature requires a <strong>{requiredTier}</strong> subscription. 
                  Upgrade your plan to unlock full access to this and many other premium tools.
                </DialogDescription>
              </DialogHeader>
              <DialogFooter className="flex gap-2 sm:justify-between">
                <Button variant="ghost" onClick={() => navigate(-1)}>
                  Go Back
                </Button>
                <Button 
                  className="bg-gold hover:bg-gold/90 text-white"
                  onClick={() => navigate("/subscriptions")}
                >
                  Upgrade Access
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        );
      }
      return <Navigate to="/unauthorized" state={{ from: location, requiredTier }} replace />;
    }
  }

  return <>{children}</>;
};

export default ProtectedRoute;
