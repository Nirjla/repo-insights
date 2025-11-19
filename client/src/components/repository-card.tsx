import { Link } from "react-router"
import { AlertTriangle, Shield, Package, GitFork, ChevronRight, Loader2, RefreshCw, XCircle, Calendar } from "lucide-react"
import { Badge } from "./ui/badge"
import { Button } from "./ui/button"
import { Card, CardContent, CardFooter, CardHeader } from "./ui/card"
import { useScanRepository } from "@/hooks/api/useRepositories"
import { useState, useCallback } from "react"

interface RepositoryCardProps {
      repository: {
            id: string;
            name: string;
            description?: string;
            isScanned: boolean;
            scanResults: Array<ScanResult>;
      };
}

interface ScanResult {
      id: string;
      healthScore: number;
      outdatedDependenciesCount: number;
      vulnerabilitiesCount: number;
      status: 'pending' | 'scanning' | 'completed' | 'failed';
      errorMessage?: string;
      scanDate: string;
      dependenciesCount?: number;
}

export function RepositoryCard({ repository }: any) {
      const [shouldScan, setShouldScan] = useState(false);
      const [hasTriggeredScan, setHasTriggeredScan] = useState(false);

      const {
            data: scanResponse,
            isLoading: isScanning,
            refetch: triggerScan
      } = useScanRepository(repository?.id, shouldScan && hasTriggeredScan);

      console.log('scanResponse', scanResponse)

      // Use existing scan results if available, otherwise use new scan response
      const latestScan = repository?.isScanned && repository?.scanResults?.length > 0
            ? repository.scanResults
            : scanResponse?.scanResults;
      console.log('latestScan', latestScan)

      const isScanCompleted = latestScan?.status === 'completed' || repository?.scanResults?.status === 'completed';
      const isScanFailed = latestScan?.status === 'failed' || repository?.scanResults?.status === 'failed';
      const hasExistingScan = repository?.isScanned;
      const healthScore = latestScan?.healthScore ?? repository?.scanResults?.healthScore ?? 0;
      const outdated = (latestScan?.outdatedDependenciesCount ?? repository?.scanResults?.outdatedDependenciesCount ?? 0) > 0;
      const vulnerable = (latestScan?.vulnerabilitiesCount ?? repository?.scanResults?.vulnerabilitiesCount ?? 0) > 0;

      const getHealthScoreColor = (score: number) => {
            if (score >= 80) return "text-green-400";
            if (score >= 60) return "text-yellow-400";
            return "text-red-400";
      };

      const getHealthScoreStatus = (score: number) => {
            if (score >= 80) return "Healthy";
            if (score >= 60) return "Needs Attention";
            return "Critical";
      };

      const handleScanClick = useCallback(async () => {
            try {
                  setHasTriggeredScan(true);
                  setShouldScan(true);
                  await triggerScan();
                  setShouldScan(false);
                  setHasTriggeredScan(false);
            } catch (err) {
                  console.error("Scan failed", err);
                  setShouldScan(false);
                  setHasTriggeredScan(false);
            }
      }, [triggerScan]);

      return (
            <Card className="overflow-hidden shadow-md hover:shadow-lg transition-all duration-300 ease-in-out">
                  <CardHeader className="pb-2">
                        <div className="flex items-start justify-between">
                              <div className="flex items-center">
                                    <GitFork className="h-5 w-5 text-gray-400 mr-2" />
                                    <h3 className="text-gray-200 font-medium">{repository?.name}</h3>
                              </div>
                              <div className="flex items-center space-x-2">
                                    {isScanCompleted && vulnerable && (
                                          <Badge variant="outline" className="bg-red-900/30 text-red-400 border-red-800">
                                                <Shield className="h-3 w-3 mr-1" /> Vulnerable
                                          </Badge>
                                    )}
                                    {isScanCompleted && outdated && (
                                          <Badge variant="outline" className="bg-yellow-900/30 text-yellow-400 border-yellow-800">
                                                <AlertTriangle className="h-3 w-3 mr-1" /> Outdated
                                          </Badge>
                                    )}
                                    {isScanFailed && (
                                          <Badge variant="outline" className="bg-red-900/30 text-red-400 border-red-800">
                                                <XCircle className="h-3 w-3 mr-1" /> Scan Failed
                                          </Badge>
                                    )}
                              </div>
                        </div>
                        {repository?.description && (
                              <p className="text-sm text-gray-400 mt-1">{repository?.description}</p>
                        )}
                  </CardHeader>

                  <CardContent>
                        <div className="flex items-center justify-between">
                              {(hasExistingScan || scanResponse) && (
                                    <div className="w-full">
                                          <div className="text-sm text-gray-400 mb-1">Health Score</div>
                                          {isScanning || hasTriggeredScan || shouldScan ? (
                                                <div className="flex items-center">
                                                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                                      <span className="text-gray-400 text-sm">Scanning dependencies...</span>
                                                </div>
                                          ) : isScanFailed ? (
                                                <div className="text-red-400 text-sm">
                                                      {latestScan?.errorMessage || "Scan failed. Please try again."}
                                                </div>
                                          ) : (
                                                <div className="flex items-center">
                                                      <span className={`text-2xl font-bold ${getHealthScoreColor(healthScore)}`}>
                                                            {healthScore}
                                                      </span>
                                                      <Badge
                                                            variant="outline"
                                                            className={`ml-2 ${healthScore >= 80
                                                                  ? "bg-green-900/30 text-green-400 border-green-800"
                                                                  : healthScore >= 60
                                                                        ? "bg-yellow-900/30 text-yellow-400 border-yellow-800"
                                                                        : "bg-red-900/30 text-red-400 border-red-800"
                                                                  }`}
                                                      >
                                                            {getHealthScoreStatus(healthScore)}
                                                      </Badge>
                                                </div>
                                          )}

                                          {(isScanCompleted && latestScan?.dependenciesCount || hasExistingScan && repository?.scanResults?.dependenciesCount) && (
                                                <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
                                                      <div className="flex items-center">
                                                            <Package className="h-3 w-3 mr-1 text-gray-400" />
                                                            <span className="text-gray-400">
                                                                  {latestScan?.dependenciesCount || repository?.scanResults?.dependenciesCount} dependencies
                                                            </span>
                                                      </div>
                                                      <div className="flex items-center">
                                                            <AlertTriangle className="h-3 w-3 mr-1 text-yellow-400" />
                                                            <span className="text-yellow-400">
                                                                  {latestScan?.outdatedDependenciesCount || repository?.scanResults?.outdatedDependenciesCount} outdated
                                                            </span>
                                                      </div>
                                                      <div className="flex items-center">
                                                            <Shield className="h-3 w-3 mr-1 text-red-400" />
                                                            <span className="text-red-400">
                                                                  {latestScan?.vulnerabilitiesCount || repository?.scanResults?.vulnerabilitiesCount} vulnerabilities
                                                            </span>
                                                      </div>
                                                      <div className="flex items-center">
                                                            <Calendar className="h-3 w-3 mr-1 text-gray-400" />
                                                            <span className="text-gray-400">
                                                                  {new Date(latestScan?.scanDate || repository?.scanResults?.scanDate).toLocaleDateString()}
                                                            </span>
                                                      </div>
                                                </div>
                                          )}
                                    </div>
                              )}
                        </div>
                  </CardContent>

                  <CardFooter className="flex justify-between pt-2">
                        {!hasExistingScan && !latestScan ? (
                              <>
                                    {isScanning || hasTriggeredScan || shouldScan ? (
                                          <Button
                                                onClick={handleScanClick}
                                                variant="outline"
                                                size="sm"
                                                disabled={isScanning}
                                                className="text-blue-400 border-blue-800 bg-blue-900/30 hover:bg-blue-900/40"
                                          >
                                                <div className="flex items-center">
                                                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                                      Scanning...
                                                </div>
                                          </Button>
                                    ) : (
                                          <Button onClick={handleScanClick} variant="outline" size="sm" disabled={isScanning} className="text-blue-400 border-blue-800 bg-blue-900/30 hover:bg-blue-900/40">
                                                Scan
                                          </Button>
                                    )}
                              </>
                        ) : isScanFailed ? (
                              <Button
                                    onClick={handleScanClick}
                                    variant="outline"
                                    size="sm"
                                    className="text-red-400 border-red-800 bg-red-900/30 hover:bg-red-900/40"
                                    disabled={isScanning}
                              >
                                    <RefreshCw className="mr-2 h-4 w-4" />
                                    Retry Scan
                              </Button>
                        ) : (
                              <div className="flex gap-2">
                                    <Button asChild variant="outline" size="sm">
                                          <Link
                                                to={`repository/${repository?.id}/details`}
                                                state={{
                                                      repositoryName: repository?.name,
                                                      scanResult: latestScan || repository?.scanResults
                                                }}
                                          >
                                                View Results <ChevronRight className="ml-2 h-4 w-4" />
                                          </Link>
                                    </Button>
                                    <Button
                                          onClick={handleScanClick}
                                          variant="outline"
                                          size="sm"
                                          disabled={isScanning}
                                          className="text-blue-400 border-blue-800 bg-blue-900/30 hover:bg-blue-900/40"
                                    >
                                          {isScanning || hasTriggeredScan || shouldScan ? (
                                                <Loader2 className="h-4 w-4 animate-spin" />
                                          ) : (
                                                <>
                                                      <RefreshCw className="mr-2 h-4 w-4" />
                                                      Rescan
                                                </>
                                          )}
                                    </Button>
                              </div>
                        )}
                  </CardFooter>
            </Card>
      );
}