import { AlertTriangle, Clock, Package } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/card";
import { Badge } from "./ui/badge";
import HealthService, { OutdatedDependency } from "../lib/services/health.service";
import { useQuery } from "@tanstack/react-query";
import { RepositoryScanButton } from "./repository-scan-button";

interface OutdatedDependenciesTabProps {
      repositoryId: string;
}

export function OutdatedDependenciesTab({ repositoryId }: OutdatedDependenciesTabProps) {
      const { data, isLoading, error, refetch } = useQuery({
            queryKey: ['outdatedDependencies', repositoryId],
            queryFn: () => HealthService.getOutdatedDependencies(repositoryId),
            retry: 1,
      });

      if (isLoading) {
            return <div className="flex justify-center p-8">Loading dependencies...</div>;
      }

      if (error) {
            return (
                  <Card>
                        <CardContent className="pt-6">
                              <div className="flex flex-col items-center justify-center text-center p-6">
                                    <AlertTriangle className="h-10 w-10 text-yellow-500 mb-4" />
                                    <h3 className="text-lg font-medium">Failed to load dependencies</h3>
                                    <p className="text-sm text-muted-foreground mt-2">
                                          No dependency scan results available. Try scanning the repository first.
                                    </p>
                                    <div className="mt-4">
                                          <RepositoryScanButton
                                                repositoryId={repositoryId}
                                                onScanComplete={() => refetch()}
                                          />
                                    </div>
                              </div>
                        </CardContent>
                  </Card>
            );
      }

      return (
            <Card>
                  <CardHeader>
                        <div className="flex items-center justify-between">
                              <CardTitle>Outdated Dependencies</CardTitle>
                              <RepositoryScanButton
                                    repositoryId={repositoryId}
                                    onScanComplete={() => refetch()}
                              />
                        </div>
                        <CardDescription>
                              {data?.length
                                    ? `Found ${data.length} outdated dependencies that should be updated`
                                    : "All dependencies are up to date"}
                        </CardDescription>
                  </CardHeader>
                  <CardContent>
                        {!data?.length ? (
                              <div className="flex flex-col items-center justify-center text-center p-6">
                                    <Package className="h-10 w-10 text-green-500 mb-4" />
                                    <h3 className="text-lg font-medium">All dependencies are up to date</h3>
                                    <p className="text-sm text-muted-foreground mt-2">
                                          Your repository dependencies are using the latest versions.
                                    </p>
                              </div>
                        ) : (
                              <div className="grid gap-4 md:grid-cols-2">
                                    {data.map((dependency) => (
                                          <div
                                                key={dependency.name}
                                                className="border rounded-lg p-4 hover:bg-muted/50 transition-colors"
                                          >
                                                <div className="flex items-start justify-between">
                                                      <div>
                                                            <div className="flex items-center gap-2">
                                                                  <Clock className="h-4 w-4 text-yellow-500" />
                                                                  <span className="font-medium">{dependency.name}</span>
                                                                  <Badge variant="outline">{dependency.type}</Badge>
                                                            </div>
                                                            <div className="mt-2 text-sm">
                                                                  <span className="text-muted-foreground">Current: </span>
                                                                  <span className="text-yellow-500 font-medium">{dependency.currentVersion}</span>
                                                            </div>
                                                            <div className="mt-1 text-sm">
                                                                  <span className="text-muted-foreground">Latest: </span>
                                                                  <span className="text-green-500 font-medium">{dependency.latestVersion}</span>
                                                            </div>
                                                      </div>
                                                </div>
                                          </div>
                                    ))}
                              </div>
                        )}
                  </CardContent>
            </Card>
      );
} 