import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"
import {
      AlertTriangle,
      CheckCircle,
      Clock,
      Download,
      ExternalLink,
      FileText,
      Package,
      RefreshCw,
      Shield,
      AlertCircle,
      ArrowUpRight,
} from "lucide-react"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { useLocation, useParams } from "react-router"
import VulnerabilityModal from "@/components/vulnerabilities-modal"

interface Dependency {
      name: string
      currentVersion: string
      latestVersion: string
      ecosystem: string
}

interface ScanResult {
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

// interface RepositoryDetailsViewProps {
//       repositoryName: string
//       scanResult: ScanResult
//       onClose: () => void
// }

export default function RepositoryDetails() {
      const { id } = useParams();
      const { state } = useLocation();
      const [isModalOpen, setIsModalOpen] = useState(false)
      const { repositoryName, scanResult } = state || {};
      console.log("repositoryName", repositoryName)
      console.log('scanResult', scanResult)
      // const [activeTab, setActiveTab] = useState("overview")
      let outdatedDeps = [];
      try {
            if (scanResult?.outdatedDependencies) {
                  outdatedDeps = JSON.parse(scanResult?.outdatedDependencies);
            }
      } catch (e) {
            console.error("Error parsing JSON", e);
      }
      // Format the scan date
      const formattedDate = new Date(scanResult?.scanDate).toLocaleString("en-US", {
            year: "numeric",
            month: "short",
            day: "numeric",
            hour: "2-digit",
            minute: "2-digit",
      })

      // Determine health score color
      const getHealthScoreColor = (score: number) => {
            if (score >= 80) return "text-green-400"
            if (score >= 60) return "text-yellow-400"
            return "text-red-400"
      }

      // Determine badge color for vulnerabilities
      const getVulnerabilityBadgeColor = (type: string) => {
            switch (type) {
                  case "critical":
                        return "bg-red-900 text-red-200 hover:bg-red-900"
                  case "high":
                        return "bg-orange-900 text-orange-200 hover:bg-orange-900"
                  case "medium":
                        return "bg-yellow-900 text-yellow-200 hover:bg-yellow-900"
                  case "low":
                        return "bg-blue-900 text-blue-200 hover:bg-blue-900"
                  default:
                        return "bg-slate-800"
            }
      }

      // Calculate version difference severity
      const getVersionDifferenceSeverity = (current: string, latest: string) => {
            const currentParts = current.replace(/[^\d.]/g, "").split(".")
            const latestParts = latest.replace(/[^\d.]/g, "").split(".")

            if (currentParts[0] !== latestParts[0]) {
                  return "high" // Major version difference
            } else if (currentParts[1] !== latestParts[1]) {
                  return "medium" // Minor version difference
            } else {
                  return "low" // Patch version difference
            }
      }

      return (
            <div className="">
                  <div className="p-6 border-b border-gray-800">
                        <div className="flex items-center justify-between">
                              <div>
                                    <h2 className="text-xl font-bold text-white flex items-center">
                                          {repositoryName}
                                          <Badge variant="outline" className="ml-3 bg-gray-800 text-gray-300 border-gray-700">
                                                Scan ID: {scanResult?.id.substring(0, 8)}
                                          </Badge>
                                    </h2>
                                    <p className="text-gray-400 mt-1">Scan completed on {formattedDate}</p>
                              </div>
                              <div className="flex items-center space-x-3">
                                    <Button variant="outline" size="sm" className="border-gray-700 text-gray-300 hover:bg-gray-800">
                                          <RefreshCw className="mr-2 h-4 w-4" /> Rescan
                                    </Button>
                                    {/* <Button variant="outline" size="sm" className="border-gray-700 text-gray-300 hover:bg-gray-800">
                                          <Download className="mr-2 h-4 w-4" /> Export
                                    </Button> */}
                                    {/* <Button variant="default" size="sm" onClick={onClose}>
                                          Close
                                    </Button> */}
                              </div>
                        </div>
                  </div>

                  <div className="p-6">
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
                              {/* Health Score Card */}
                              <Card className="col-span-1 border-gray-800 bg-gray-900/50">
                                    <CardHeader className="pb-2">
                                          <CardTitle className="text-lg font-medium text-gray-200">Health Score</CardTitle>
                                    </CardHeader>
                                    <CardContent>
                                          <div className="flex flex-col items-center justify-center py-2">
                                                <div className="relative w-28 h-28 flex items-center justify-center">
                                                      <svg className="w-full h-full" viewBox="0 0 100 100">
                                                            <circle
                                                                  className="text-gray-800"
                                                                  strokeWidth="10"
                                                                  stroke="currentColor"
                                                                  fill="transparent"
                                                                  r="40"
                                                                  cx="50"
                                                                  cy="50"
                                                            />
                                                            <circle
                                                                  className={getHealthScoreColor(scanResult?.healthScore)}
                                                                  strokeWidth="10"
                                                                  strokeDasharray={251.2}
                                                                  strokeDashoffset={251.2 - (251.2 * scanResult?.healthScore) / 100}
                                                                  strokeLinecap="round"
                                                                  stroke="currentColor"
                                                                  fill="transparent"
                                                                  r="40"
                                                                  cx="50"
                                                                  cy="50"
                                                            />
                                                      </svg>
                                                      <div className="absolute flex flex-col items-center justify-center">
                                                            <span className={`text-3xl font-bold ${getHealthScoreColor(scanResult?.healthScore)}`}>
                                                                  {scanResult?.healthScore}
                                                            </span>
                                                            <span className="text-gray-400 text-xs">out of 100</span>
                                                      </div>
                                                </div>
                                                <div className="mt-2 text-center">
                                                      <Badge
                                                            variant="outline"
                                                            className={`${scanResult?.healthScore >= 80
                                                                  ? "bg-green-900/30 text-green-400 border-green-800"
                                                                  : scanResult?.healthScore >= 60
                                                                        ? "bg-yellow-900/30 text-yellow-400 border-yellow-800"
                                                                        : "bg-red-900/30 text-red-400 border-red-800"
                                                                  }`}
                                                      >
                                                            {scanResult?.healthScore >= 80
                                                                  ? "Healthy"
                                                                  : scanResult?.healthScore >= 60
                                                                        ? "Needs Attention"
                                                                        : "Critical"}
                                                      </Badge>
                                                </div>
                                          </div>
                                    </CardContent>
                              </Card>

                              {/* Dependencies Card */}
                              <Card className="col-span-1 border-gray-800 bg-gray-900/50">
                                    <CardHeader className="pb-2">
                                          <CardTitle className="text-lg font-medium text-gray-200">Dependencies</CardTitle>
                                    </CardHeader>
                                    <CardContent>
                                          <div className="flex flex-col items-center justify-center py-2">
                                                <div className="flex items-center justify-center space-x-2">
                                                      <Package className="h-6 w-6 text-blue-400" />
                                                      <span className="text-3xl font-bold text-gray-200">{scanResult?.dependenciesCount}</span>
                                                </div>
                                                <div className="mt-3 w-full">
                                                      <div className="flex justify-between text-xs mb-1">
                                                            <span className="text-gray-400">Up to date</span>
                                                            <span className="text-gray-400">Outdated</span>
                                                      </div>
                                                      <div className="flex w-full h-2 bg-gray-800 rounded-full overflow-hidden">
                                                            <div className="bg-green-500" style={{ width: `${100 - scanResult?.outdatedPercentage}%` }}></div>
                                                            <div className="bg-yellow-500" style={{ width: `${scanResult?.outdatedPercentage}%` }}></div>
                                                      </div>
                                                      <div className="mt-2 text-center">
                                                            <Badge variant="outline" className="bg-yellow-900/30 text-yellow-400 border-yellow-800">
                                                                  {scanResult?.outdatedDependenciesCount} Outdated ({scanResult?.outdatedPercentage}%)
                                                            </Badge>
                                                      </div>
                                                </div>
                                          </div>
                                    </CardContent>
                              </Card>

                              {/* Vulnerabilities Card */}
                              <Card className="col-span-1 border-gray-800 bg-gray-900/50">
                                    <CardHeader className="pb-2">
                                          <CardTitle className="text-lg font-medium text-gray-200">Vulnerabilities</CardTitle>
                                    </CardHeader>
                                    <CardContent>
                                          <div className="flex flex-col items-center justify-center py-2">
                                                <div className="flex items-center justify-center space-x-2">
                                                      <Shield className="h-6 w-6 text-red-400" />
                                                      <span className="text-3xl font-bold text-gray-200">{scanResult?.vulnerabilitiesCount}</span>
                                                </div>
                                                <div className="mt-3 grid grid-cols-4 gap-1 w-full">
                                                      <div className="flex flex-col items-center">
                                                            <div className="text-xs text-gray-400 mb-1">Critical</div>
                                                            <div
                                                                  className={`text-lg font-semibold ${scanResult?.criticalVulnerabilities > 0 ? "text-red-400" : "text-gray-600"}`}
                                                            >
                                                                  {scanResult?.criticalVulnerabilities}
                                                            </div>
                                                      </div>
                                                      <div className="flex flex-col items-center">
                                                            <div className="text-xs text-gray-400 mb-1">High</div>
                                                            <div
                                                                  className={`text-lg font-semibold ${scanResult?.highVulnerabilities > 0 ? "text-orange-400" : "text-gray-600"}`}
                                                            >
                                                                  {scanResult?.highVulnerabilities}
                                                            </div>
                                                      </div>
                                                      <div className="flex flex-col items-center">
                                                            <div className="text-xs text-gray-400 mb-1">Medium</div>
                                                            <div
                                                                  className={`text-lg font-semibold ${scanResult?.mediumVulnerabilities > 0 ? "text-yellow-400" : "text-gray-600"}`}
                                                            >
                                                                  {scanResult?.mediumVulnerabilities}
                                                            </div>
                                                      </div>
                                                      <div className="flex flex-col items-center">
                                                            <div className="text-xs text-gray-400 mb-1">Low</div>
                                                            <div
                                                                  className={`text-lg font-semibold ${scanResult?.lowVulnerabilities > 0 ? "text-blue-400" : "text-gray-600"}`}
                                                            >
                                                                  {scanResult?.lowVulnerabilities}
                                                            </div>
                                                      </div>
                                                </div>
                                          </div>
                                    </CardContent>
                              </Card>

                              {/* Last Scan Card */}
                              <Card className="col-span-1 border-gray-800 bg-gray-900/50">
                                    <CardHeader className="pb-2">
                                          <CardTitle className="text-lg font-medium text-gray-200">Last Scan</CardTitle>
                                    </CardHeader>
                                    <CardContent>
                                          <div className="flex flex-col items-center justify-center py-2">
                                                <div className="flex items-center justify-center space-x-2">
                                                      <Clock className="h-6 w-6 text-purple-400" />
                                                      <span className="text-xl font-bold text-gray-200">{formattedDate}</span>
                                                </div>
                                                <div className="mt-3 text-center">
                                                      <Badge
                                                            variant="outline"
                                                            className={`${scanResult?.status === "completed"
                                                                  ? "bg-green-900/30 text-green-400 border-green-800"
                                                                  : "bg-yellow-900/30 text-yellow-400 border-yellow-800"
                                                                  }`}
                                                      >
                                                            {scanResult?.status === "completed" ? (
                                                                  <>
                                                                        <CheckCircle className="h-3 w-3 mr-1" /> Completed
                                                                  </>
                                                            ) : (
                                                                  <>
                                                                        <AlertTriangle className="h-3 w-3 mr-1" /> In Progress
                                                                  </>
                                                            )}
                                                      </Badge>
                                                </div>
                                          </div>
                                    </CardContent>
                              </Card>
                        </div>

                        {/* Detailed Tabs */}
                        <Tabs defaultValue="overview" className="w-full" >
                              <TabsList className="bg-gray-800 text-gray-400 w-full justify-start">
                                    <TabsTrigger value="overview" className="data-[state=active]:bg-gray-700 data-[state=active]:text-white">
                                          Overview
                                    </TabsTrigger>
                                    <TabsTrigger
                                          value="dependencies"
                                          className="data-[state=active]:bg-gray-700 data-[state=active]:text-white"
                                    >
                                          Dependencies
                                    </TabsTrigger>
                                    <TabsTrigger
                                          value="vulnerabilities"
                                          className="data-[state=active]:bg-gray-700 data-[state=active]:text-white"
                                    >
                                          Vulnerabilities
                                    </TabsTrigger>
                                    {/* <TabsTrigger
                                          value="recommendations"
                                          className="data-[state=active]:bg-gray-700 data-[state=active]:text-white"
                                    >
                                          Recommendations
                                    </TabsTrigger> */}
                              </TabsList>

                              <div className="mt-6">
                                    <TabsContent value="overview" className="mt-0">
                                          <div className="space-y-6">
                                                <Card className="border-gray-800 bg-gray-900/50">
                                                      <CardHeader>
                                                            <CardTitle className="text-lg font-medium text-gray-200">Repository Health Summary</CardTitle>
                                                            <CardDescription className="text-gray-400">
                                                                  Overall health assessment based on dependencies and security
                                                            </CardDescription>
                                                      </CardHeader>
                                                      <CardContent>
                                                            <div className="space-y-4">
                                                                  {/* <div>
                                                                        <div className="flex justify-between mb-1">
                                                                              <span className="text-sm text-gray-400">Dependencies Status</span>
                                                                              <span className="text-sm text-gray-300">{100 - scanResult?.outdatedPercentage}%</span>
                                                                        </div>
                                                                        <Progress
                                                                              value={100 - scanResult?.outdatedPercentage}
                                                                              className="h-2 bg-gray-700"
                                                                        // indicatorClassName="bg-blue-500"
                                                                        />
                                                                        <p className="text-xs text-gray-400 mt-1">
                                                                              {scanResult?.outdatedDependenciesCount} out of {scanResult?.dependenciesCount} dependencies need
                                                                              updates
                                                                        </p>
                                                                  </div> */}
                                                                  <div>
                                                                        <div className="flex justify-between mb-1">
                                                                              <span className="text-sm text-gray-400">Security Status</span>
                                                                              <span className="text-sm text-gray-300">
                                                                                    {scanResult?.vulnerabilitiesCount === 0
                                                                                          ? "100%"
                                                                                          : `${Math.max(
                                                                                                0,
                                                                                                Math.round(100 * (1 - Math.sqrt(scanResult?.vulnerabilitiesCount / scanResult?.dependenciesCount))))}%`}
                                                                              </span>
                                                                        </div>
                                                                        {/* security status is calcualted based on total dependencies, calculated using gradual scaling formula  */}
                                                                        <Progress
                                                                              value={
                                                                                    scanResult?.vulnerabilitiesCount === 0
                                                                                          ? 100
                                                                                          : Math.max(0, 100 * (1 - Math.sqrt(scanResult?.vulnerabilitiesCount / scanResult?.dependenciesCount)))
                                                                              }
                                                                              className="h-2 bg-gray-700"
                                                                        />

                                                                        <p className="text-xs text-gray-400 mt-1">
                                                                              {scanResult?.vulnerabilitiesCount} vulnerabilities detected
                                                                        </p>
                                                                  </div>
                                                            </div>
                                                            {/* <div className="mt-6 bg-gray-800/50 rounded-lg p-4">
                                                                  <h3 className="text-gray-200 font-medium mb-2 flex items-center">
                                                                        <FileText className="h-4 w-4 mr-2" /> Health Assessment
                                                                  </h3>
                                                                  <p className="text-gray-400 text-sm">
                                                                        {scanResult?.healthScore >= 80
                                                                              ? "This repository is in good health with minimal issues. Regular maintenance is recommended to keep it in optimal condition."
                                                                              : scanResult?.healthScore >= 60
                                                                                    ? "This repository needs attention. Consider updating outdated dependencies and addressing security vulnerabilities to improve its health."
                                                                                    : "This repository is in critical condition. Immediate action is required to update dependencies and fix security vulnerabilities."}
                                                                  </p>

                                                                  <div className="mt-4 pt-4 border-t border-gray-700">
                                                                        <h4 className="text-gray-300 text-sm mb-2">Key Findings:</h4>
                                                                        <ul className="space-y-2 text-sm text-gray-400">
                                                                              <li className="flex items-start">
                                                                                    <AlertTriangle className="h-4 w-4 text-yellow-400 mr-2 mt-0.5 flex-shrink-0" />
                                                                                    <span>
                                                                                          {scanResult?.outdatedPercentage}% of dependencies are outdated, including major version
                                                                                          updates for React and Vite
                                                                                    </span>
                                                                              </li>
                                                                              {scanResult?.vulnerabilitiesCount > 0 && (
                                                                                    <li className="flex items-start">
                                                                                          <Shield className="h-4 w-4 text-red-400 mr-2 mt-0.5 flex-shrink-0" />
                                                                                          <span>
                                                                                                {scanResult?.vulnerabilitiesCount} security vulnerabilities detected (
                                                                                                {scanResult?.mediumVulnerabilities} medium,{" "}
                                                                                                {scanResult?.lowVulnerabilities} low)
                                                                                          </span>
                                                                                    </li>
                                                                              )}
                                                                        </ul>
                                                                  </div>
                                                            </div> */}
                                                      </CardContent>
                                                </Card>
                                          </div>
                                    </TabsContent>

                                    <TabsContent value="dependencies" className="mt-0">
                                          <div className="space-y-6">
                                                <Card className="border-gray-800 bg-gray-900/50">
                                                      <CardHeader>
                                                            <CardTitle className="text-lg font-medium text-gray-200">Dependencies Analysis</CardTitle>
                                                            <CardDescription className="text-gray-400">
                                                                  {scanResult?.outdatedDependenciesCount} out of {scanResult?.dependenciesCount} dependencies need
                                                                  updates
                                                            </CardDescription>
                                                      </CardHeader>
                                                      <CardContent>
                                                            <div className="bg-gray-800/30 rounded-lg overflow-hidden">
                                                                  <div className="overflow-x-auto">
                                                                        <table className="w-full">
                                                                              <thead>
                                                                                    <tr className="bg-gray-800">
                                                                                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                                                                                                Package
                                                                                          </th>
                                                                                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                                                                                                Current
                                                                                          </th>
                                                                                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                                                                                                Latest
                                                                                          </th>
                                                                                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                                                                                                Status
                                                                                          </th>
                                                                                          {/* <th className="px-4 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                                                                                                Action
                                                                                          </th> */}
                                                                                    </tr>
                                                                              </thead>
                                                                              <tbody className="divide-y divide-gray-800">
                                                                                    {outdatedDeps?.map((dep: any, index: any) => {
                                                                                          const severity = getVersionDifferenceSeverity(dep.currentVersion, dep.latestVersion)
                                                                                          return (
                                                                                                <tr key={index} className="hover:bg-gray-800/50">
                                                                                                      <td className="px-4 py-3 whitespace-nowrap text-sm font-medium text-gray-200">
                                                                                                            {dep.name}
                                                                                                      </td>
                                                                                                      <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-400">
                                                                                                            {dep.currentVersion}
                                                                                                      </td>
                                                                                                      <td className="px-4 py-3 whitespace-nowrap text-sm text-green-400">
                                                                                                            {dep.latestVersion}
                                                                                                      </td>
                                                                                                      <td className="px-4 py-3 whitespace-nowrap text-sm">
                                                                                                            <Badge
                                                                                                                  variant="outline"
                                                                                                                  className={
                                                                                                                        severity === "high"
                                                                                                                              ? "bg-red-900/30 text-red-400 border-red-800"
                                                                                                                              : severity === "medium"
                                                                                                                                    ? "bg-yellow-900/30 text-yellow-400 border-yellow-800"
                                                                                                                                    : "bg-blue-900/30 text-blue-400 border-blue-800"
                                                                                                                  }
                                                                                                            >
                                                                                                                  {severity === "high"
                                                                                                                        ? "Major Update"
                                                                                                                        : severity === "medium"
                                                                                                                              ? "Minor Update"
                                                                                                                              : "Patch Update"}
                                                                                                            </Badge>
                                                                                                      </td>
                                                                                                      {/* <td className="px-4 py-3 whitespace-nowrap text-sm">
                                                                                                            <Button
                                                                                                                  variant="ghost"
                                                                                                                  size="sm"
                                                                                                                  className="h-8 px-2 text-gray-400 hover:text-white"
                                                                                                            >
                                                                                                                  <ExternalLink className="h-4 w-4" />
                                                                                                                  <span className="sr-only">View Package</span>
                                                                                                            </Button>
                                                                                                      </td> */}
                                                                                                </tr>
                                                                                          )
                                                                                    })}
                                                                              </tbody>
                                                                        </table>
                                                                  </div>
                                                            </div>

                                                            {/* <div className="mt-6 bg-gray-800/50 rounded-lg p-4">
                                                                  <h3 className="text-gray-200 font-medium mb-2">Update Impact Analysis</h3>
                                                                  <p className="text-gray-400 text-sm mb-4">
                                                                        Updating these dependencies may have significant impact on your project. Major version updates
                                                                        often include breaking changes that require code modifications.
                                                                  </p>

                                                                  <div className="space-y-3">
                                                                        <div className="flex items-start">
                                                                              <Badge variant="outline" className="bg-red-900/30 text-red-400 border-red-800 mr-2 mt-0.5">
                                                                                    High
                                                                              </Badge>
                                                                              <div>
                                                                                    <h4 className="text-gray-300 text-sm">Major Version Updates</h4>
                                                                                    <p className="text-gray-400 text-xs">
                                                                                          React 18 → 19, Vite 5 → 6, ESLint 8 → 9, React Router 6 → 7
                                                                                    </p>
                                                                              </div>
                                                                        </div>
                                                                        <div className="flex items-start">
                                                                              <Badge
                                                                                    variant="outline"
                                                                                    className="bg-yellow-900/30 text-yellow-400 border-yellow-800 mr-2 mt-0.5"
                                                                              >
                                                                                    Medium
                                                                              </Badge>
                                                                              <div>
                                                                                    <h4 className="text-gray-300 text-sm">Minor Version Updates</h4>
                                                                                    <p className="text-gray-400 text-xs">
                                                                                          Several dependencies have minor version updates that may include new features
                                                                                    </p>
                                                                              </div>
                                                                        </div>
                                                                  </div>
                                                            </div> */}
                                                      </CardContent>
                                                      <CardFooter className="border-t border-gray-800 pt-4">
                                                            {/* <Button variant="outline" className="border-gray-700 text-gray-300 hover:bg-gray-800 mr-2">
                                                                  <Download className="mr-2 h-4 w-4" /> Export Dependency Report
                                                            </Button>
                                                            <Button>
                                                                  <RefreshCw className="mr-2 h-4 w-4" /> Update All Dependencies
                                                            </Button> */}
                                                      </CardFooter>
                                                </Card>
                                          </div>
                                    </TabsContent>

                                    <TabsContent value="vulnerabilities" className="mt-0">
                                          <div className="space-y-6">
                                                <Card className="border-gray-800 bg-gray-900/50">
                                                      <CardHeader>
                                                            <CardTitle className="text-lg font-medium text-gray-200">Security Vulnerabilities</CardTitle>
                                                            <CardDescription className="text-gray-400">
                                                                  {scanResult?.vulnerabilitiesCount} vulnerabilities detected in your dependencies
                                                            </CardDescription>
                                                      </CardHeader>
                                                      <CardContent>
                                                            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
                                                                  <div className="bg-gray-800/50 p-4 rounded-lg">
                                                                        <div className="flex justify-between items-center mb-2">
                                                                              <h4 className="text-gray-300 text-sm">Critical</h4>
                                                                              <span
                                                                                    className={`text-lg font-semibold ${scanResult?.criticalVulnerabilities > 0 ? "text-red-400" : "text-gray-600"}`}
                                                                              >
                                                                                    {scanResult?.criticalVulnerabilities}
                                                                              </span>
                                                                        </div>
                                                                        {scanResult?.criticalVulnerabilities > 0 ? (
                                                                              <AlertCircle className="h-8 w-8 text-red-400" />
                                                                        ) : (
                                                                              <CheckCircle className="h-8 w-8 text-gray-600" />
                                                                        )}
                                                                  </div>

                                                                  <div className="bg-gray-800/50 p-4 rounded-lg">
                                                                        <div className="flex justify-between items-center mb-2">
                                                                              <h4 className="text-gray-300 text-sm">High</h4>
                                                                              <span
                                                                                    className={`text-lg font-semibold ${scanResult?.highVulnerabilities > 0 ? "text-orange-400" : "text-gray-600"}`}
                                                                              >
                                                                                    {scanResult?.highVulnerabilities}
                                                                              </span>
                                                                        </div>
                                                                        {scanResult?.highVulnerabilities > 0 ? (
                                                                              <AlertCircle className="h-8 w-8 text-orange-400" />
                                                                        ) : (
                                                                              <CheckCircle className="h-8 w-8 text-gray-600" />
                                                                        )}
                                                                  </div>

                                                                  <div className="bg-gray-800/50 p-4 rounded-lg">
                                                                        <div className="flex justify-between items-center mb-2">
                                                                              <h4 className="text-gray-300 text-sm">Medium</h4>
                                                                              <span
                                                                                    className={`text-lg font-semibold ${scanResult?.mediumVulnerabilities > 0 ? "text-yellow-400" : "text-gray-600"}`}
                                                                              >
                                                                                    {scanResult?.mediumVulnerabilities}
                                                                              </span>
                                                                        </div>
                                                                        {scanResult?.mediumVulnerabilities > 0 ? (
                                                                              <AlertTriangle className="h-8 w-8 text-yellow-400" />
                                                                        ) : (
                                                                              <CheckCircle className="h-8 w-8 text-gray-600" />
                                                                        )}
                                                                  </div>

                                                                  <div className="bg-gray-800/50 p-4 rounded-lg">
                                                                        <div className="flex justify-between items-center mb-2">
                                                                              <h4 className="text-gray-300 text-sm">Low</h4>
                                                                              <span
                                                                                    className={`text-lg font-semibold ${scanResult?.lowVulnerabilities > 0 ? "text-blue-400" : "text-gray-600"}`}
                                                                              >
                                                                                    {scanResult?.lowVulnerabilities}
                                                                              </span>
                                                                        </div>
                                                                        {scanResult?.lowVulnerabilities > 0 ? (
                                                                              <AlertTriangle className="h-8 w-8 text-blue-400" />
                                                                        ) : (
                                                                              <CheckCircle className="h-8 w-8 text-gray-600" />
                                                                        )}
                                                                  </div>
                                                            </div>

                                                            {/* Sample vulnerability details */}
                                                            <div className="space-y-4">
                                                                  {scanResult?.vulnerabilitiesCount > 0 && <>
                                                                        <div className="mt-6 bg-gray-800/50 rounded-lg p-4">
                                                                              <h3 className="text-gray-200 font-medium mb-2">Vulnerabilities Detected</h3>
                                                                              <p className="text-gray-400 text-xs mt-1">Click the button below to view a detailed breakdown of vulnerabilities in your repository.</p>
                                                                              <div className="mt-2">
                                                                                    <Button
                                                                                          variant="outline"
                                                                                          size="sm"
                                                                                          className="h-7 text-xs border-gray-700 text-gray-300 hover:bg-gray-800"
                                                                                          onClick={() => setIsModalOpen(true)}
                                                                                    >
                                                                                          View Details <ArrowUpRight className="ml-1 h-3 w-3" />
                                                                                    </Button>
                                                                                    <VulnerabilityModal
                                                                                          isOpen={isModalOpen}
                                                                                          onClose={() => setIsModalOpen(false)}
                                                                                          repositoryName={repositoryName}
                                                                                          scanResult={scanResult}
                                                                                    />
                                                                              </div>
                                                                        </div>
                                                                  </>}

                                                                  {/* <div className="bg-yellow-900/20 border border-yellow-800/50 rounded-lg p-4">
                                                                        <div className="flex items-start">
                                                                              <AlertTriangle className="h-5 w-5 text-yellow-400 mr-2 mt-0.5 flex-shrink-0" />
                                                                              <div>
                                                                                    <h4 className="text-gray-300 text-sm font-medium">Medium Severity Vulnerability</h4>
                                                                                    <p className="text-gray-400 text-xs mt-1">
                                                                                          Detected in one of your dependencies. This vulnerability could potentially allow attackers
                                                                                          to compromise your application's security.
                                                                                    </p>
                                                                                    <div className="mt-2">
                                                                                          <Button
                                                                                                variant="outline"
                                                                                                size="sm"
                                                                                                className="h-7 text-xs border-gray-700 text-gray-300 hover:bg-gray-800"
                                                                                          >
                                                                                                View Details <ArrowUpRight className="ml-1 h-3 w-3" />
                                                                                          </Button>
                                                                                    </div>
                                                                              </div>
                                                                        </div>
                                                                  </div> */}

                                                                  {/* <div className="bg-blue-900/20 border border-blue-800/50 rounded-lg p-4">
                                                                        <div className="flex items-start">
                                                                              <AlertTriangle className="h-5 w-5 text-blue-400 mr-2 mt-0.5 flex-shrink-0" />
                                                                              <div>
                                                                                    <h4 className="text-gray-300 text-sm font-medium">Low Severity Vulnerabilities (7)</h4>
                                                                                    <p className="text-gray-400 text-xs mt-1">
                                                                                          Multiple low severity issues detected across your dependencies. While not critical,
                                                                                          addressing these can improve your application's security posture.
                                                                                    </p>
                                                                                    <div className="mt-2">
                                                                                          <Button
                                                                                                variant="outline"
                                                                                                size="sm"
                                                                                                className="h-7 text-xs border-gray-700 text-gray-300 hover:bg-gray-800"
                                                                                          >
                                                                                                View All <ArrowUpRight className="ml-1 h-3 w-3" />
                                                                                          </Button>
                                                                                    </div>
                                                                              </div>
                                                                        </div>
                                                                  </div> */}
                                                            </div>

                                                            {/* <div className="mt-6 bg-gray-800/50 rounded-lg p-4">
                                                                  <h3 className="text-gray-200 font-medium mb-2">Security Recommendations</h3>
                                                                  <ul className="space-y-2 text-sm text-gray-400">
                                                                        <li className="flex items-start">
                                                                              <CheckCircle className="h-4 w-4 text-green-400 mr-2 mt-0.5 flex-shrink-0" />
                                                                              <span>Update dependencies to their latest versions to resolve known vulnerabilities</span>
                                                                        </li>
                                                                        <li className="flex items-start">
                                                                              <CheckCircle className="h-4 w-4 text-green-400 mr-2 mt-0.5 flex-shrink-0" />
                                                                              <span>Implement regular security scanning as part of your CI/CD pipeline</span>
                                                                        </li>
                                                                        <li className="flex items-start">
                                                                              <CheckCircle className="h-4 w-4 text-green-400 mr-2 mt-0.5 flex-shrink-0" />
                                                                              <span>Review and update your dependency management policies</span>
                                                                        </li>
                                                                  </ul>
                                                            </div> */}
                                                      </CardContent>
                                                      <CardFooter className="border-t border-gray-800 pt-4">
                                                            {/* <Button variant="outline" className="border-gray-700 text-gray-300 hover:bg-gray-800 mr-2">
                                                                  <Download className="mr-2 h-4 w-4" /> Export Security Report
                                                            </Button> */}
                                                            {/* <Button>
                                                                  <Shield className="mr-2 h-4 w-4" /> Fix Vulnerabilities
                                                            </Button> */}
                                                      </CardFooter>
                                                </Card>
                                          </div>
                                    </TabsContent>

                                    {/* <TabsContent value="recommendations" className="mt-0">
                                          <div className="space-y-6">
                                                <Card className="border-gray-800 bg-gray-900/50">
                                                      <CardHeader>
                                                            <CardTitle className="text-lg font-medium text-gray-200">Recommended Actions</CardTitle>
                                                            <CardDescription className="text-gray-400">
                                                                  Prioritized steps to improve your repository health
                                                            </CardDescription>
                                                      </CardHeader>
                                                      <CardContent>
                                                            <div className="space-y-4">
                                                                  <div className="bg-yellow-900/20 border border-yellow-800/50 rounded-lg p-4">
                                                                        <h3 className="text-yellow-400 font-medium mb-2 flex items-center">
                                                                              <AlertTriangle className="h-5 w-5 mr-2" /> High Priority
                                                                        </h3>
                                                                        <ul className="space-y-3">
                                                                              <li className="flex items-start">
                                                                                    <div className="bg-gray-800 rounded-full h-6 w-6 flex items-center justify-center text-xs font-medium text-gray-300 mr-3 mt-0.5 flex-shrink-0">
                                                                                          1
                                                                                    </div>
                                                                                    <div>
                                                                                          <h4 className="text-gray-200 text-sm font-medium">Update React and React DOM</h4>
                                                                                          <p className="text-gray-400 text-xs mt-1">
                                                                                                Major version update from 18.2.0 to 19.1.0 may require code changes to handle breaking
                                                                                                changes
                                                                                          </p>
                                                                                          <Button
                                                                                                variant="outline"
                                                                                                size="sm"
                                                                                                className="mt-2 h-7 text-xs border-gray-700 text-gray-300 hover:bg-gray-800"
                                                                                          >
                                                                                                View Migration Guide
                                                                                          </Button>
                                                                                    </div>
                                                                              </li>
                                                                              <li className="flex items-start">
                                                                                    <div className="bg-gray-800 rounded-full h-6 w-6 flex items-center justify-center text-xs font-medium text-gray-300 mr-3 mt-0.5 flex-shrink-0">
                                                                                          2
                                                                                    </div>
                                                                                    <div>
                                                                                          <h4 className="text-gray-200 text-sm font-medium">
                                                                                                Address Medium Severity Vulnerability
                                                                                          </h4>
                                                                                          <p className="text-gray-400 text-xs mt-1">
                                                                                                Fix the medium severity vulnerability by updating the affected dependency
                                                                                          </p>
                                                                                          <Button
                                                                                                variant="outline"
                                                                                                size="sm"
                                                                                                className="mt-2 h-7 text-xs border-gray-700 text-gray-300 hover:bg-gray-800"
                                                                                          >
                                                                                                View Details
                                                                                          </Button>
                                                                                    </div>
                                                                              </li>
                                                                        </ul>
                                                                  </div>

                                                                  <div className="bg-blue-900/20 border border-blue-800/50 rounded-lg p-4">
                                                                        <h3 className="text-blue-400 font-medium mb-2 flex items-center">
                                                                              <AlertCircle className="h-5 w-5 mr-2" /> Medium Priority
                                                                        </h3>
                                                                        <ul className="space-y-3">
                                                                              <li className="flex items-start">
                                                                                    <div className="bg-gray-800 rounded-full h-6 w-6 flex items-center justify-center text-xs font-medium text-gray-300 mr-3 mt-0.5 flex-shrink-0">
                                                                                          3
                                                                                    </div>
                                                                                    <div>
                                                                                          <h4 className="text-gray-200 text-sm font-medium">Update Vite and ESLint</h4>
                                                                                          <p className="text-gray-400 text-xs mt-1">
                                                                                                Major version updates for build tools may improve performance and security
                                                                                          </p>
                                                                                    </div>
                                                                              </li>
                                                                              <li className="flex items-start">
                                                                                    <div className="bg-gray-800 rounded-full h-6 w-6 flex items-center justify-center text-xs font-medium text-gray-300 mr-3 mt-0.5 flex-shrink-0">
                                                                                          4
                                                                                    </div>
                                                                                    <div>
                                                                                          <h4 className="text-gray-200 text-sm font-medium">
                                                                                                Address Low Severity Vulnerabilities
                                                                                          </h4>
                                                                                          <p className="text-gray-400 text-xs mt-1">
                                                                                                Fix 7 low severity vulnerabilities by updating the affected dependencies
                                                                                          </p>
                                                                                    </div>
                                                                              </li>
                                                                        </ul>
                                                                  </div>

                                                                  <div className="bg-green-900/20 border border-green-800/50 rounded-lg p-4">
                                                                        <h3 className="text-green-400 font-medium mb-2 flex items-center">
                                                                              <CheckCircle className="h-5 w-5 mr-2" /> Best Practices
                                                                        </h3>
                                                                        <ul className="space-y-3">
                                                                              <li className="flex items-start">
                                                                                    <div className="bg-gray-800 rounded-full h-6 w-6 flex items-center justify-center text-xs font-medium text-gray-300 mr-3 mt-0.5 flex-shrink-0">
                                                                                          5
                                                                                    </div>
                                                                                    <div>
                                                                                          <h4 className="text-gray-200 text-sm font-medium">Set Up Automated Dependency Updates</h4>
                                                                                          <p className="text-gray-400 text-xs mt-1">
                                                                                                Configure Dependabot or Renovate to automatically create PRs for dependency updates
                                                                                          </p>
                                                                                    </div>
                                                                              </li>
                                                                              <li className="flex items-start">
                                                                                    <div className="bg-gray-800 rounded-full h-6 w-6 flex items-center justify-center text-xs font-medium text-gray-300 mr-3 mt-0.5 flex-shrink-0">
                                                                                          6
                                                                                    </div>
                                                                                    <div>
                                                                                          <h4 className="text-gray-200 text-sm font-medium">Implement Regular Security Scanning</h4>
                                                                                          <p className="text-gray-400 text-xs mt-1">
                                                                                                Add security scanning to your CI/CD pipeline to catch vulnerabilities early
                                                                                          </p>
                                                                                    </div>
                                                                              </li>
                                                                        </ul>
                                                                  </div>
                                                            </div>
                                                      </CardContent>
                                                      <CardFooter className="border-t border-gray-800 pt-4">
                                                            <Button variant="outline" className="border-gray-700 text-gray-300 hover:bg-gray-800 mr-2">
                                                                  <Download className="mr-2 h-4 w-4" /> Export Action Plan
                                                            </Button>
                                                            <Button>
                                                                  <RefreshCw className="mr-2 h-4 w-4" /> Apply Recommendations
                                                            </Button>
                                                      </CardFooter>
                                                </Card>
                                          </div>
                                    </TabsContent> */}
                              </div>
                        </Tabs>
                  </div >
            </div >
      )
}
