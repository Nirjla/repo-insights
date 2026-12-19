import { useState, useEffect } from 'react';
import { Button } from "./ui/button";
import { Loader2, Shield } from "lucide-react";
import HealthService from "../lib/services/health.service";
import apiClient from "../lib/api";
import { toast } from "sonner";
import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router';
import { useAuth } from '@/lib/api/context/auth/AuthContext';

interface RepositoryScanButtonProps {
      repositoryId: string;
      onScanComplete?: () => void;
}

export function RepositoryScanButton({ repositoryId, onScanComplete }: RepositoryScanButtonProps) {
      const [isScanning, setIsScanning] = useState(false);
      const [hasGithubToken, setHasGithubToken] = useState(true);
      const queryClient = useQueryClient();
      const navigate = useNavigate();
      const { user } = useAuth()

      useEffect(() => {
            checkGithubToken();
      }, []);

      const checkGithubToken = async () => {
            try {
                  if (user?.githubAccessToken) {
                        setHasGithubToken(!!user?.githubAccessToken);
                  }
            } catch (error) {
                  setHasGithubToken(false);
            }
      };

      const handleScan = async () => {
            if (!hasGithubToken) {
                  toast.error("GitHub token required to scan repositories");
                  navigate("/dashboard/settings");
                  return;
            }

            try {
                  setIsScanning(true);
                  await HealthService.scanRepositoryDependencies(repositoryId);
                  toast.success("Repository scan completed successfully");

                  // Invalidate repository data queries to refresh the data
                  queryClient.invalidateQueries({ queryKey: ['repository', repositoryId] });
                  queryClient.invalidateQueries({ queryKey: ['vulnerabilities', repositoryId] });
                  queryClient.invalidateQueries({ queryKey: ['outdatedDependencies', repositoryId] });

                  if (onScanComplete) {
                        onScanComplete();
                  }
            } catch (error) {
                  toast.error("Failed to scan repository");
                  console.error(error);
            } finally {
                  setIsScanning(false);
            }
      };

      return (
            <Button
                  onClick={handleScan}
                  disabled={isScanning}
                  variant="outline"
                  title={!hasGithubToken ? "GitHub token required" : "Scan repository for dependencies and vulnerabilities"}
            >
                  {isScanning ? (
                        <>
                              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                              Scanning...
                        </>
                  ) : (
                        <>
                              <Shield className="mr-2 h-4 w-4" />
                              Scan Dependencies
                        </>
                  )}
            </Button>
      );
} 