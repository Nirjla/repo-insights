import { useEffect, useState } from "react";
import { AlertTriangle, AlertCircle, Info, CheckCircle2 } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/card";
import { Badge } from "./ui/badge";
import HealthService, { Vulnerability } from "../lib/services/health.service";
import { toast } from "sonner";
import { useQuery } from "@tanstack/react-query";

interface VulnerabilitiesTabProps {
      repositoryId: string;
}

export function VulnerabilitiesTab({ repositoryId }: VulnerabilitiesTabProps) {
      const { data, isLoading, error } = useQuery({
            queryKey: ['vulnerabilities', repositoryId],
            queryFn: () => HealthService.getVulnerabilities(repositoryId),
            retry: 1,
      });

      if (isLoading) {
            return <div className="flex justify-center p-8">Loading vulnerabilities...</div>;
      }

      if (error) {
            return (
                  <Card>
                        <CardContent className="pt-6">
                              <div className="flex flex-col items-center justify-center text-center p-6">
                                    <AlertTriangle className="h-10 w-10 text-yellow-500 mb-4" />
                                    <h3 className="text-lg font-medium">Failed to load vulnerabilities</h3>
                                    <p className="text-sm text-muted-foreground mt-2">
                                          No vulnerability scan results available. Try scanning the repository first.
                                    </p>
                              </div>
                        </CardContent>
                  </Card>
            );
      }

      const getSeverityIcon = (severity: string) => {
            switch (severity.toLowerCase()) {
                  case 'critical':
                        return <AlertCircle className="h-5 w-5 text-red-600" />;
                  case 'high':
                        return <AlertTriangle className="h-5 w-5 text-red-500" />;
                  case 'medium':
                        return <AlertTriangle className="h-5 w-5 text-yellow-500" />;
                  case 'low':
                        return <Info className="h-5 w-5 text-blue-500" />;
                  default:
                        return <Info className="h-5 w-5 text-gray-500" />;
            }
      };

      const getSeverityBadge = (severity: string) => {
            switch (severity.toLowerCase()) {
                  case 'critical':
                        return <Badge className="bg-red-600">Critical</Badge>;
                  case 'high':
                        return <Badge className="bg-red-500">High</Badge>;
                  case 'medium':
                        return <Badge className="bg-yellow-500">Medium</Badge>;
                  case 'low':
                        return <Badge className="bg-blue-500">Low</Badge>;
                  default:
                        return <Badge className="bg-gray-500">Unknown</Badge>;
            }
      };

      const formatDate = (dateString: string) => {
            return new Date(dateString).toLocaleString();
      };

      return (
            <Card>
                  <CardHeader>
                        <CardTitle className="flex items-center justify-between">
                              <span>Security Vulnerabilities</span>
                              <Badge variant="outline">
                                    Scanned: {formatDate(data?.scanDate || '')}
                              </Badge>
                        </CardTitle>
                        <CardDescription>
                              {data?.vulnerabilities.length
                                    ? `Found ${data.vulnerabilities.length} vulnerabilities in your dependencies`
                                    : "No vulnerabilities detected"}
                        </CardDescription>
                  </CardHeader>
                  <CardContent>
                        {data?.vulnerabilities.length === 0 ? (
                              <div className="flex flex-col items-center justify-center text-center p-6">
                                    <CheckCircle2 className="h-10 w-10 text-green-500 mb-4" />
                                    <h3 className="text-lg font-medium">No vulnerabilities detected</h3>
                                    <p className="text-sm text-muted-foreground mt-2">
                                          Your repository dependencies appear to be secure.
                                    </p>
                              </div>
                        ) : (
                              <div className="space-y-4">
                                    {data?.vulnerabilities.map((vulnerability) => (
                                          <div
                                                key={vulnerability.id}
                                                className="border rounded-lg p-4 hover:bg-muted/50 transition-colors"
                                          >
                                                <div className="flex items-start justify-between">
                                                      <div className="flex items-center gap-2">
                                                            {getSeverityIcon(vulnerability.severity)}
                                                            <span className="font-medium">{vulnerability.packageName}@{vulnerability.packageVersion}</span>
                                                            {getSeverityBadge(vulnerability.severity)}
                                                      </div>
                                                      <a
                                                            href={vulnerability.url}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            className="text-sm text-blue-500 hover:underline"
                                                      >
                                                            Details
                                                      </a>
                                                </div>
                                                <p className="mt-2 text-sm text-muted-foreground">
                                                      {vulnerability.description}
                                                </p>
                                                <div className="mt-3 text-sm">
                                                      <span className="font-medium">Fix: </span>
                                                      {vulnerability.fixedVersion
                                                            ? `Update to version ${vulnerability.fixedVersion} or later`
                                                            : "No fix version available yet"}
                                                </div>
                                          </div>
                                    ))}
                              </div>
                        )}
                  </CardContent>
            </Card>
      );
} 