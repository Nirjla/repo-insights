import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import {
      AlertTriangle,
      CheckCircle,
      Shield,
      AlertCircle,
      ArrowUpRight,
      ChevronDown,
      ChevronUp,
      ExternalLink,
      Clock,
      Package,
      Lock,
      Info,
      Download,
      X,
} from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { useGetAllVulnerability } from "@/hooks/api/useVulnerabilities"

interface Vulnerability {
      id: string
      createdAt: string
      updatedAt: string
      packageName: string
      packageVersion: string
      ecosystem: string
      vulnerabilityId: string
      description: string
      severity: "critical" | "high" | "medium" | "low"
      fixedVersion: string
      url: string
}

interface Dependency {
      name: string
      currentVersion: string
      latestVersion: string
      ecosystem: string
}


interface VulnerabilityModalProps {
      isOpen: boolean
      onClose: () => void
      repositoryName: string
      scanResult: {
            id: string
            scanDate: string
            dependenciesCount: number
            outdatedDependenciesCount: number
            outdatedPercentage: number
            outdatedDependencies: Dependency[]
            vulnerabilitiesCount: number,
            criticalVulnerabilities: number
            highVulnerabilities: number
            mediumVulnerabilities: number
            lowVulnerabilities: number,
            status: string
            errorMessage: null | string
            healthScore: number
      }
}

export default function VulnerabilityModal({
      isOpen,
      onClose,
      scanResult,
}: VulnerabilityModalProps) {
      const [activeTab, setActiveTab] = useState<string>("all")
      const [expandedVulnerability, setExpandedVulnerability] = useState<string | null>(null)
      const [loading, setLoading] = useState(false)
      const shouldFetchSeverity = activeTab !== "all";
      // Use the query hook with proper enabled condition
      const { data: vulnerabilities = [] as Vulnerability[], isLoading } = useGetAllVulnerability(
            scanResult.id,
            shouldFetchSeverity ? activeTab : ''
      );
      // Count vulnerabilities by severity
      const vulnerabilityCounts = {
            critical: scanResult.criticalVulnerabilities,
            high: scanResult.highVulnerabilities,
            medium: scanResult.mediumVulnerabilities,
            low: scanResult.lowVulnerabilities,
      }

      // const totalVulnerabilities =
      //       scanResult.criticalVulnerabilities +
      //       scanResult.highVulnerabilities +
      //       scanResult.mediumVulnerabilities +
      //       scanResult.lowVulnerabilities

      // Filter vulnerabilities by severity
      const getFilteredVulnerabilities = () => {
            if (activeTab === "all") {
                  return vulnerabilities
            }
            return vulnerabilities.filter((v: Vulnerability) => v.severity === activeTab)
      }

      // Format date
      const formatDate = (dateString: string) => {
            return new Date(dateString).toLocaleDateString("en-US", {
                  year: "numeric",
                  month: "short",
                  day: "numeric",
            })
      }

      const vulnerabilitiesByPackage: Record<string, Vulnerability[]> = vulnerabilities.reduce(
            (acc: any, vuln: any) => {
                  if (!acc[vuln.packageName]) {
                        acc[vuln.packageName] = [];
                  }
                  acc[vuln.packageName].push(vuln);
                  return acc;
            },
            {},
      );

      return (
            <Dialog open={isOpen} onOpenChange={onClose}>
                  <DialogContent className="max-w-4xl bg-gray-900 border-gray-800 text-gray-200 p-0 max-h-[90vh] overflow-hidden flex flex-col">
                        {/* <DialogHeader className="p-6 border-b border-gray-800 sticky top-0 bg-gray-900 z-10">
                              <div className="flex items-center justify-between">
                                    <DialogTitle className="text-xl text-white flex items-center">
                                          <Shield className="mr-2 h-5 w-5 text-red-400" />
                                          Security Vulnerabilities
                                    </DialogTitle>
                                    <Button variant="ghost" size="icon" onClick={onClose} className="h-8 w-8">
                                          <X className="h-4 w-4" />
                                    </Button>
                              </div>
                              <div className="text-gray-400 mt-1">
                                    {totalVulnerabilities} vulnerabilities detected in {repositoryName}
                              </div>
                        </DialogHeader> */}

                        <div className="overflow-y-auto p-6 flex-1">
                              {/* <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
                                    <Card
                                          className={`border-gray-800 bg-gray-900/50 ${vulnerabilityCounts.critical > 0 ? "border-l-4 border-l-red-700" : ""
                                                }`}
                                    >
                                          <CardContent className="p-4">
                                                <div className="flex items-center justify-between">
                                                      <div className="flex items-center">
                                                            {vulnerabilityCounts.critical > 0 ? (
                                                                  <AlertCircle className="h-5 w-5 text-red-400 mr-2" />
                                                            ) : (
                                                                  <CheckCircle className="h-5 w-5 text-gray-600 mr-2" />
                                                            )}
                                                            <span className="text-gray-300">Critical</span>
                                                      </div>
                                                      <Badge
                                                            variant="outline"
                                                            className={
                                                                  vulnerabilityCounts.critical > 0
                                                                        ? "bg-red-950/30 text-red-400 border-red-900"
                                                                        : "bg-gray-800 text-gray-500"
                                                            }
                                                      >
                                                            {vulnerabilityCounts.critical}
                                                      </Badge>
                                                </div>
                                                {vulnerabilityCounts.critical > 0 && (
                                                      <Button
                                                            variant="ghost"
                                                            size="sm"
                                                            className="w-full mt-2 text-red-400 hover:text-red-300 hover:bg-red-950/30"
                                                            onClick={() => setActiveTab("critical")}
                                                      >
                                                            View Details
                                                      </Button>
                                                )}
                                          </CardContent>
                                    </Card>

                                    <Card
                                          className={`border-gray-800 bg-gray-900/50 ${vulnerabilityCounts.high > 0 ? "border-l-4 border-l-orange-700" : ""
                                                }`}
                                    >
                                          <CardContent className="p-4">
                                                <div className="flex items-center justify-between">
                                                      <div className="flex items-center">
                                                            {vulnerabilityCounts.high > 0 ? (
                                                                  <AlertCircle className="h-5 w-5 text-orange-400 mr-2" />
                                                            ) : (
                                                                  <CheckCircle className="h-5 w-5 text-gray-600 mr-2" />
                                                            )}
                                                            <span className="text-gray-300">High</span>
                                                      </div>
                                                      <Badge
                                                            variant="outline"
                                                            className={
                                                                  vulnerabilityCounts.high > 0
                                                                        ? "bg-orange-950/30 text-orange-400 border-orange-900"
                                                                        : "bg-gray-800 text-gray-500"
                                                            }
                                                      >
                                                            {vulnerabilityCounts.high}
                                                      </Badge>
                                                </div>
                                                {vulnerabilityCounts.high > 0 && (
                                                      <Button
                                                            variant="ghost"
                                                            size="sm"
                                                            className="w-full mt-2 text-orange-400 hover:text-orange-300 hover:bg-orange-950/30"
                                                            onClick={() => setActiveTab("high")}
                                                      >
                                                            View Details
                                                      </Button>
                                                )}
                                          </CardContent>
                                    </Card>

                                    <Card
                                          className={`border-gray-800 bg-gray-900/50 ${vulnerabilityCounts.medium > 0 ? "border-l-4 border-l-yellow-700" : ""
                                                }`}
                                    >
                                          <CardContent className="p-4">
                                                <div className="flex items-center justify-between">
                                                      <div className="flex items-center">
                                                            {vulnerabilityCounts.medium > 0 ? (
                                                                  <AlertTriangle className="h-5 w-5 text-yellow-400 mr-2" />
                                                            ) : (
                                                                  <CheckCircle className="h-5 w-5 text-gray-600 mr-2" />
                                                            )}
                                                            <span className="text-gray-300">Medium</span>
                                                      </div>
                                                      <Badge
                                                            variant="outline"
                                                            className={
                                                                  vulnerabilityCounts.medium > 0
                                                                        ? "bg-yellow-950/30 text-yellow-400 border-yellow-900"
                                                                        : "bg-gray-800 text-gray-500"
                                                            }
                                                      >
                                                            {vulnerabilityCounts.medium}
                                                      </Badge>
                                                </div>
                                                {vulnerabilityCounts.medium > 0 && (
                                                      <Button
                                                            variant="ghost"
                                                            size="sm"
                                                            className="w-full mt-2 text-yellow-400 hover:text-yellow-300 hover:bg-yellow-950/30"
                                                            onClick={() => setActiveTab("medium")}
                                                      >
                                                            View Details
                                                      </Button>
                                                )}
                                          </CardContent>
                                    </Card>

                                    <Card
                                          className={`border-gray-800 bg-gray-900/50 ${vulnerabilityCounts.low > 0 ? "border-l-4 border-l-blue-700" : ""
                                                }`}
                                    >
                                          <CardContent className="p-4">
                                                <div className="flex items-center justify-between">
                                                      <div className="flex items-center">
                                                            {vulnerabilityCounts.low > 0 ? (
                                                                  <Info className="h-5 w-5 text-blue-400 mr-2" />
                                                            ) : (
                                                                  <CheckCircle className="h-5 w-5 text-gray-600 mr-2" />
                                                            )}
                                                            <span className="text-gray-300">Low</span>
                                                      </div>
                                                      <Badge
                                                            variant="outline"
                                                            className={
                                                                  vulnerabilityCounts.low > 0
                                                                        ? "bg-blue-950/30 text-blue-400 border-blue-900"
                                                                        : "bg-gray-800 text-gray-500"
                                                            }
                                                      >
                                                            {vulnerabilityCounts.low}
                                                      </Badge>
                                                </div>
                                                {vulnerabilityCounts.low > 0 && (
                                                      <Button
                                                            variant="ghost"
                                                            size="sm"
                                                            className="w-full mt-2 text-blue-400 hover:text-blue-300 hover:bg-blue-950/30"
                                                            onClick={() => setActiveTab("low")}
                                                      >
                                                            View Details
                                                      </Button>
                                                )}
                                          </CardContent>
                                    </Card>
                              </div> */}

                              <Tabs defaultValue={activeTab} value={activeTab} onValueChange={setActiveTab} className="w-full">
                                    <TabsList className="bg-gray-800 text-gray-400 mb-6">
                                          <TabsTrigger value="all" className="data-[state=active]:bg-gray-700 data-[state=active]:text-white">
                                                All ({scanResult?.vulnerabilitiesCount})
                                          </TabsTrigger>
                                          {vulnerabilityCounts.critical > 0 && (
                                                <TabsTrigger
                                                      value="critical"
                                                      className="data-[state=active]:bg-gray-700 data-[state=active]:text-white"
                                                >
                                                      Critical ({vulnerabilityCounts.critical})
                                                </TabsTrigger>
                                          )}
                                          {vulnerabilityCounts.high > 0 && (
                                                <TabsTrigger value="high" className="data-[state=active]:bg-gray-700 data-[state=active]:text-white">
                                                      High ({vulnerabilityCounts.high})
                                                </TabsTrigger>
                                          )}
                                          {vulnerabilityCounts.medium > 0 && (
                                                <TabsTrigger value="medium" className="data-[state=active]:bg-gray-700 data-[state=active]:text-white">
                                                      Medium ({vulnerabilityCounts.medium})
                                                </TabsTrigger>
                                          )}
                                          {vulnerabilityCounts.low > 0 && (
                                                <TabsTrigger value="low" className="data-[state=active]:bg-gray-700 data-[state=active]:text-white">
                                                      Low ({vulnerabilityCounts.low})
                                                </TabsTrigger>
                                          )}
                                          <TabsTrigger
                                                value="by-package"
                                                className="data-[state=active]:bg-gray-700 data-[state=active]:text-white"
                                          >
                                                By Package
                                          </TabsTrigger>
                                    </TabsList>

                                    {loading ? (
                                          <div className="flex items-center justify-center p-8">
                                                <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-500"></div>
                                                <span className="ml-3 text-gray-400">Loading vulnerabilities...</span>
                                          </div>
                                    ) : (
                                          <>
                                                <TabsContent value="all" className="mt-0 space-y-4 overflow-y-auto">
                                                      {getFilteredVulnerabilities().length > 0 ? (
                                                            <div className="divide-y divide-gray-800">
                                                                  {getFilteredVulnerabilities().map((vulnerability: Vulnerability) => (
                                                                        <VulnerabilityItem
                                                                              key={vulnerability.id}
                                                                              vulnerability={vulnerability}
                                                                              isExpanded={expandedVulnerability === vulnerability.id}
                                                                              onToggleExpand={() => {
                                                                                    setExpandedVulnerability(
                                                                                          expandedVulnerability === vulnerability.id ? null : vulnerability.id,
                                                                                    )
                                                                              }}
                                                                        />
                                                                  ))}
                                                            </div>
                                                      ) : (
                                                            <div className="text-center py-8">
                                                                  <CheckCircle className="h-12 w-12 text-green-400 mx-auto mb-3" />
                                                                  <h3 className="text-gray-200 font-medium text-lg">No Vulnerabilities Found</h3>
                                                                  <p className="text-gray-400 mt-1">Your repository has no vulnerabilities. Great job!</p>
                                                            </div>
                                                      )}
                                                </TabsContent>

                                                <TabsContent value="critical" className="mt-0 space-y-4 overflow-y-auto">
                                                      {vulnerabilityCounts.critical > 0 ? (
                                                            <div className="divide-y divide-gray-800">
                                                                  {getFilteredVulnerabilities().map((vulnerability: Vulnerability) => (
                                                                        <VulnerabilityItem
                                                                              key={vulnerability.id}
                                                                              vulnerability={vulnerability}
                                                                              isExpanded={expandedVulnerability === vulnerability.id}
                                                                              onToggleExpand={() => {
                                                                                    setExpandedVulnerability(
                                                                                          expandedVulnerability === vulnerability.id ? null : vulnerability.id,
                                                                                    )
                                                                              }}
                                                                        />
                                                                  ))}
                                                            </div>
                                                      ) : (
                                                            <div className="text-center py-8">
                                                                  <CheckCircle className="h-12 w-12 text-green-400 mx-auto mb-3" />
                                                                  <h3 className="text-gray-200 font-medium text-lg">No Critical Vulnerabilities</h3>
                                                                  <p className="text-gray-400 mt-1">Your repository has no critical vulnerabilities. Great job!</p>
                                                            </div>
                                                      )}
                                                </TabsContent>

                                                <TabsContent value="high" className="mt-0 space-y-4 overflow-y-auto">
                                                      {vulnerabilityCounts.high > 0 ? (
                                                            <div className="divide-y divide-gray-800">
                                                                  {getFilteredVulnerabilities().map((vulnerability: Vulnerability) => (
                                                                        <VulnerabilityItem
                                                                              key={vulnerability.id}
                                                                              vulnerability={vulnerability}
                                                                              isExpanded={expandedVulnerability === vulnerability.id}
                                                                              onToggleExpand={() => {
                                                                                    setExpandedVulnerability(
                                                                                          expandedVulnerability === vulnerability.id ? null : vulnerability.id,
                                                                                    )
                                                                              }}
                                                                        />
                                                                  ))}
                                                            </div>
                                                      ) : (
                                                            <div className="text-center py-8">
                                                                  <CheckCircle className="h-12 w-12 text-green-400 mx-auto mb-3" />
                                                                  <h3 className="text-gray-200 font-medium text-lg">No High Vulnerabilities</h3>
                                                                  <p className="text-gray-400 mt-1">Your repository has no high vulnerabilities. Great job!</p>
                                                            </div>
                                                      )}
                                                </TabsContent>

                                                <TabsContent value="medium" className="mt-0 space-y-4 overflow-y-auto">
                                                      {vulnerabilityCounts.medium > 0 ? (
                                                            <div className="divide-y divide-gray-800">
                                                                  {getFilteredVulnerabilities().map((vulnerability: Vulnerability) => (
                                                                        <VulnerabilityItem
                                                                              key={vulnerability.id}
                                                                              vulnerability={vulnerability}
                                                                              isExpanded={expandedVulnerability === vulnerability.id}
                                                                              onToggleExpand={() => {
                                                                                    setExpandedVulnerability(
                                                                                          expandedVulnerability === vulnerability.id ? null : vulnerability.id,
                                                                                    )
                                                                              }}
                                                                        />
                                                                  ))}
                                                            </div>
                                                      ) : (
                                                            <div className="text-center py-8">
                                                                  <CheckCircle className="h-12 w-12 text-green-400 mx-auto mb-3" />
                                                                  <h3 className="text-gray-200 font-medium text-lg">No Medium Vulnerabilities</h3>
                                                                  <p className="text-gray-400 mt-1">Your repository has no medium vulnerabilities. Great job!</p>
                                                            </div>
                                                      )}
                                                </TabsContent>

                                                <TabsContent value="low" className="mt-0 space-y-4 overflow-y-auto">
                                                      {vulnerabilityCounts.low > 0 ? (
                                                            <div className="divide-y divide-gray-800">
                                                                  {getFilteredVulnerabilities().map((vulnerability: Vulnerability) => (
                                                                        <VulnerabilityItem
                                                                              key={vulnerability.id}
                                                                              vulnerability={vulnerability}
                                                                              isExpanded={expandedVulnerability === vulnerability.id}
                                                                              onToggleExpand={() => {
                                                                                    setExpandedVulnerability(
                                                                                          expandedVulnerability === vulnerability.id ? null : vulnerability.id,
                                                                                    )
                                                                              }}
                                                                        />
                                                                  ))}
                                                            </div>
                                                      ) : (
                                                            <div className="text-center py-8">
                                                                  <CheckCircle className="h-12 w-12 text-green-400 mx-auto mb-3" />
                                                                  <h3 className="text-gray-200 font-medium text-lg">No Low Vulnerabilities</h3>
                                                                  <p className="text-gray-400 mt-1">Your repository has no low vulnerabilities. Great job!</p>
                                                            </div>
                                                      )}
                                                </TabsContent>

                                                <TabsContent value="by-package" className="mt-0 space-y-6 overflow-y-auto">
                                                      {Object.keys(vulnerabilitiesByPackage).length > 0 ? (
                                                            Object.entries(vulnerabilitiesByPackage).map(([packageName, packageVulns]) => (
                                                                  <Card key={packageName} className="border-gray-800 bg-gray-800/30">
                                                                        <CardHeader className="pb-2">
                                                                              <CardTitle className="text-lg font-medium text-gray-200 flex items-center">
                                                                                    <Package className="mr-2 h-5 w-5 text-blue-400" />
                                                                                    {packageName}
                                                                                    <Badge className="ml-2 bg-gray-700 text-gray-300">{packageVulns[0].packageVersion}</Badge>
                                                                                    <Badge className="ml-2" variant="outline">
                                                                                          {packageVulns.length} {packageVulns.length === 1 ? "issue" : "issues"}
                                                                                    </Badge>
                                                                              </CardTitle>
                                                                        </CardHeader>
                                                                        <CardContent>
                                                                              <div className="divide-y divide-gray-800">
                                                                                    {packageVulns.map((vulnerability) => (
                                                                                          <VulnerabilityItem
                                                                                                key={vulnerability.id}
                                                                                                vulnerability={vulnerability}
                                                                                                isExpanded={expandedVulnerability === vulnerability.id}
                                                                                                onToggleExpand={() => {
                                                                                                      setExpandedVulnerability(
                                                                                                            expandedVulnerability === vulnerability.id ? null : vulnerability.id,
                                                                                                      )
                                                                                                }}
                                                                                          />
                                                                                    ))}
                                                                              </div>
                                                                        </CardContent>
                                                                  </Card>
                                                            ))
                                                      ) : (
                                                            <div className="text-center py-8">
                                                                  <CheckCircle className="h-12 w-12 text-green-400 mx-auto mb-3" />
                                                                  <h3 className="text-gray-200 font-medium text-lg">No Vulnerabilities Found</h3>
                                                                  <p className="text-gray-400 mt-1">Your repository has no vulnerabilities. Great job!</p>
                                                            </div>
                                                      )}
                                                </TabsContent>
                                          </>
                                    )}
                              </Tabs>

                              {/* <div className="mt-6 flex flex-col sm:flex-row gap-3 justify-end">
                                    <Button variant="outline" className="border-gray-700 text-gray-300 hover:bg-gray-800 sm:mr-2">
                                          <Download className="mr-2 h-4 w-4" /> Export Report
                                    </Button>
                                    <Button>
                                          <Shield className="mr-2 h-4 w-4" /> Fix All Vulnerabilities
                                    </Button>
                              </div> */}
                        </div>
                  </DialogContent>
            </Dialog>
      )
}

// Vulnerability Item Component
function VulnerabilityItem({
      vulnerability,
      isExpanded,
      onToggleExpand,
}: {
      vulnerability: Vulnerability
      isExpanded: boolean
      onToggleExpand: () => void
}) {
      // Format date
      const formatDate = (dateString: string) => {
            return new Date(dateString).toLocaleDateString("en-US", {
                  year: "numeric",
                  month: "short",
                  day: "numeric",
            })
      }

      // Get severity color
      const getSeverityColor = (severity: string) => {
            switch (severity) {
                  case "critical":
                        return "text-red-400 bg-red-950/30 border-red-900"
                  case "high":
                        return "text-orange-400 bg-orange-950/30 border-orange-900"
                  case "medium":
                        return "text-yellow-400 bg-yellow-950/30 border-yellow-900"
                  case "low":
                        return "text-blue-400 bg-blue-950/30 border-blue-900"
                  default:
                        return "text-gray-400 bg-gray-800 border-gray-700"
            }
      }

      // Get severity icon
      const getSeverityIcon = (severity: string) => {
            switch (severity) {
                  case "critical":
                        return <AlertCircle className="h-5 w-5 text-red-400" />
                  case "high":
                        return <AlertCircle className="h-5 w-5 text-orange-400" />
                  case "medium":
                        return <AlertTriangle className="h-5 w-5 text-yellow-400" />
                  case "low":
                        return <Info className="h-5 w-5 text-blue-400" />
                  default:
                        return <Shield className="h-5 w-5 text-gray-400" />
            }
      }

      return (
            <Collapsible open={isExpanded} onOpenChange={onToggleExpand} className="w-full">
                  <div className={`p-4 hover:bg-gray-800/50 transition-colors ${isExpanded ? "bg-gray-800/50" : ""}`}>
                        <CollapsibleTrigger className="w-full">
                              <div className="flex items-start justify-between w-full cursor-pointer">
                                    <div className="flex items-start">
                                          <div className="mt-0.5 mr-3 flex-shrink-0">{getSeverityIcon(vulnerability.severity)}</div>

                                          <div className="text-left">
                                                <div className="flex items-center flex-wrap gap-2">
                                                      <h4 className="text-gray-200 font-medium">{vulnerability.vulnerabilityId}</h4>
                                                      <Badge variant="outline" className={`${getSeverityColor(vulnerability.severity)}`}>
                                                            {vulnerability.severity.charAt(0).toUpperCase() + vulnerability.severity.slice(1)}
                                                      </Badge>
                                                </div>
                                                <div className="text-sm text-gray-400 mt-1">
                                                      <span className="inline-flex items-center">
                                                            <Package className="h-3.5 w-3.5 mr-1" /> {vulnerability.packageName} {vulnerability.packageVersion}
                                                      </span>
                                                </div>
                                          </div>
                                    </div>
                                    <div className="flex items-center">
                                          <span className="text-xs text-gray-500 mr-3">
                                                <Clock className="h-3.5 w-3.5 inline mr-1" />
                                                {formatDate(vulnerability.createdAt)}
                                          </span>
                                          {isExpanded ? (
                                                <ChevronUp className="h-5 w-5 text-gray-400" />
                                          ) : (
                                                <ChevronDown className="h-5 w-5 text-gray-400" />
                                          )}
                                    </div>
                              </div>
                        </CollapsibleTrigger>

                        <CollapsibleContent>
                              <div className="mt-4 pl-8 border-l-2 border-gray-700">
                                    <div className="text-gray-300 text-sm mb-3">{vulnerability.description}</div>

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                                          <div className="bg-gray-800/50 rounded-lg p-3">
                                                <h5 className="text-gray-300 text-sm font-medium mb-2 flex items-center">
                                                      <Package className="h-4 w-4 mr-2 text-blue-400" /> Affected Package
                                                </h5>
                                                <div className="flex items-center justify-between">
                                                      <span className="text-gray-400">
                                                            {vulnerability.packageName} {vulnerability.packageVersion}
                                                      </span>
                                                      <Button
                                                            variant="ghost"
                                                            size="sm"
                                                            className="h-7 px-2 text-xs text-gray-400 hover:text-white"
                                                            onClick={(e) => {
                                                                  e.stopPropagation()
                                                                  window.open(`https://www.npmjs.com/package/${vulnerability.packageName}`, "_blank")
                                                            }}
                                                      >
                                                            <ExternalLink className="h-3.5 w-3.5" />
                                                            <span className="sr-only">View Package</span>
                                                      </Button>
                                                </div>
                                          </div>

                                          {vulnerability.fixedVersion && (
                                                <div className="bg-gray-800/50 rounded-lg p-3">
                                                      <h5 className="text-gray-300 text-sm font-medium mb-2 flex items-center">
                                                            <Lock className="h-4 w-4 mr-2 text-green-400" /> Fixed In Version
                                                      </h5>
                                                      <div className="flex items-center justify-between">
                                                            <span className="text-gray-400">{vulnerability.fixedVersion}</span>
                                                            <Badge variant="outline" className="bg-green-900/30 text-green-400 border-green-800">
                                                                  Available
                                                            </Badge>
                                                      </div>
                                                </div>
                                          )}
                                    </div>

                                    <div className="flex items-center justify-between mt-4">
                                          <div className="flex space-x-2">
                                                {/* <Button
                                                      variant="outline"
                                                      size="sm"
                                                      className="h-8 text-xs border-gray-700 text-gray-300 hover:bg-gray-800"
                                                >
                                                      <Shield className="mr-1.5 h-3.5 w-3.5" /> Fix Now
                                                </Button>
                                                <Button
                                                      variant="ghost"
                                                      size="sm"
                                                      className="h-8 text-xs text-gray-400 hover:text-white"
                                                      onClick={(e) => {
                                                            e.stopPropagation()
                                                            window.open(vulnerability.url, "_blank")
                                                      }}
                                                >
                                                      <ArrowUpRight className="mr-1.5 h-3.5 w-3.5" /> View Advisory
                                                </Button> */}
                                          </div>
                                    </div>
                              </div>
                        </CollapsibleContent>
                  </div>
            </Collapsible>
      )
}
