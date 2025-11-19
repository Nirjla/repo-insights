import { useParams } from "react-router"
import {
      Activity,
      AlertTriangle,
      CheckCircle,
      Clock,
      GitBranch,
      GitCommit,
      GitPullRequest,
      Package,
      Shield,
} from "lucide-react"
import { Badge } from "../components/ui/badge"
import { Button } from "../components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card"
import { Progress } from "../components/ui/progress"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../components/ui/tabs"
import { HealthScoreChart } from "../components/health-score-chart"
import { useEffect, useState } from "react"
import HealthService, { HealthMetrics, HealthTrend } from "../lib/services/health.service"
import RepositoryService from "../lib/services/repository.service"
import { toast } from "sonner"
import { VulnerabilitiesTab } from "../components/vulnerabilities-tab"
import { OutdatedDependenciesTab } from "../components/outdated-dependencies-tab"
import { RepositoryScanButton } from "../components/repository-scan-button"
import { useQuery, useQueryClient } from "@tanstack/react-query"

export default function RepositoryHealth() {
      const { id } = useParams<{ id: string }>()
      const queryClient = useQueryClient()
      const [activeTab, setActiveTab] = useState("overview")

      const {
            data: repository,
            isLoading: repoLoading
      } = useQuery({
            queryKey: ['repository', id],
            queryFn: () => id ? RepositoryService.getRepositoryById(id) : null,
            enabled: !!id
      })

      const {
            data: healthMetrics,
            isLoading: healthLoading
      } = useQuery({
            queryKey: ['health', id],
            queryFn: () => id ? HealthService.getRepositoryHealth(id) : null,
            enabled: !!id
      })

      const {
            data: healthTrend,
            isLoading: trendLoading
      } = useQuery({
            queryKey: ['healthTrend', id],
            queryFn: () => id ? HealthService.getHealthTrend(id) : [],
            enabled: !!id
      })

      const isLoading = repoLoading || healthLoading || trendLoading

      const getHealthColor = (score: number) => {
            if (score >= 80) return "text-green-500"
            if (score >= 60) return "text-yellow-500"
            return "text-red-500"
      }

      const getHealthBadge = (score: number) => {
            if (score >= 80) return <Badge className="bg-green-500">Healthy</Badge>
            if (score >= 60) return <Badge className="bg-yellow-500">Moderate</Badge>
            return <Badge className="bg-red-500">Critical</Badge>
      }

      const handleScanComplete = () => {
            // Invalidate queries to refresh data
            if (id) {
                  queryClient.invalidateQueries({ queryKey: ['repository', id] })
                  queryClient.invalidateQueries({ queryKey: ['health', id] })
                  queryClient.invalidateQueries({ queryKey: ['healthTrend', id] })
            }
      }

      if (isLoading) {
            return <div className="flex justify-center items-center h-[80vh]">Loading repository health data...</div>
      }

      if (!repository) {
            return <div className="flex justify-center items-center h-[80vh]">Repository not found</div>
      }

      return (
            <div className="flex flex-col gap-6 p-6">
                  <div className="flex justify-between items-start">
                        <div className="flex flex-col gap-2">
                              <div className="flex items-center gap-2">
                                    <h1 className="text-3xl font-bold tracking-tight">
                                          {repository?.owner}/{repository?.name}
                                    </h1>
                                    {getHealthBadge(repository?.healthScore || 0)}
                              </div>
                              <p className="text-muted-foreground">{repository?.description}</p>
                        </div>
                        <RepositoryScanButton
                              repositoryId={id || ''}
                              onScanComplete={handleScanComplete}
                        />
                  </div>

                  <div className="grid gap-4 md:grid-cols-4">
                        <Card>
                              <CardHeader className="pb-2">
                                    <CardTitle className="text-sm font-medium">Health Score</CardTitle>
                              </CardHeader>
                              <CardContent>
                                    <div className="flex items-center justify-between">
                                          <div className={`text-3xl font-bold ${getHealthColor(repository?.healthScore || 0)}`}>
                                                {repository?.healthScore}%
                                          </div>
                                          {repository?.healthScore >= 80 ? (
                                                <CheckCircle className="h-5 w-5 text-green-500" />
                                          ) : repository?.healthScore >= 60 ? (
                                                <AlertTriangle className="h-5 w-5 text-yellow-500" />
                                          ) : (
                                                <AlertTriangle className="h-5 w-5 text-red-500" />
                                          )}
                                    </div>
                              </CardContent>
                        </Card>
                        <Card>
                              <CardHeader className="pb-2">
                                    <CardTitle className="text-sm font-medium">Activity Level</CardTitle>
                              </CardHeader>
                              <CardContent>
                                    <div className="flex items-center justify-between">
                                          <div className={`text-3xl font-bold ${getHealthColor(repository?.activityLevel || 0)}`}>
                                                {repository?.activityLevel}%
                                          </div>
                                          <Activity className="h-5 w-5 text-muted-foreground" />
                                    </div>
                              </CardContent>
                        </Card>
                        <Card>
                              <CardHeader className="pb-2">
                                    <CardTitle className="text-sm font-medium">Dependencies</CardTitle>
                              </CardHeader>
                              <CardContent>
                                    <div className="flex items-center justify-between">
                                          <div className={`text-3xl font-bold ${getHealthColor(repository?.dependenciesHealth || 0)}`}>
                                                {repository?.dependenciesHealth}%
                                          </div>
                                          <Package className="h-5 w-5 text-muted-foreground" />
                                    </div>
                              </CardContent>
                        </Card>
                        <Card>
                              <CardHeader className="pb-2">
                                    <CardTitle className="text-sm font-medium">Security</CardTitle>
                              </CardHeader>
                              <CardContent>
                                    <div className="flex items-center justify-between">
                                          <div className={`text-3xl font-bold ${getHealthColor(repository?.securityHealth || 0)}`}>{repository?.securityHealth}%</div>
                                          <Shield className="h-5 w-5 text-muted-foreground" />
                                    </div>
                              </CardContent>
                        </Card>
                  </div>

                  <Card>
                        <CardHeader>
                              <CardTitle>Health Score Trend</CardTitle>
                              <CardDescription>Repository health score over the last 30 days</CardDescription>
                        </CardHeader>
                        <CardContent>
                              <HealthScoreChart data={healthTrend || []} />
                        </CardContent>
                  </Card>

                  <Tabs value={activeTab} onValueChange={setActiveTab}>
                        <TabsList className="grid w-full grid-cols-3">
                              <TabsTrigger value="overview">Overview</TabsTrigger>
                              <TabsTrigger value="vulnerabilities">Vulnerabilities</TabsTrigger>
                              <TabsTrigger value="dependencies">Dependencies</TabsTrigger>
                        </TabsList>

                        <TabsContent value="overview" className="mt-4">
                              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                                    <Card>
                                          <CardHeader>
                                                <CardTitle className="flex items-center gap-2">
                                                      <GitCommit className="h-5 w-5" />
                                                      Commits
                                                </CardTitle>
                                          </CardHeader>
                                          <CardContent>
                                                <div className="text-3xl font-bold">{repository?.commits.total.toLocaleString()}</div>
                                                <p className="text-sm text-muted-foreground">{repository?.commits.lastWeek} commits in the last week</p>
                                          </CardContent>
                                    </Card>
                                    <Card>
                                          <CardHeader>
                                                <CardTitle className="flex items-center gap-2">
                                                      <GitPullRequest className="h-5 w-5" />
                                                      Pull Requests
                                                </CardTitle>
                                          </CardHeader>
                                          <CardContent>
                                                <div className="flex items-center justify-between">
                                                      <div>
                                                            <div className="text-3xl font-bold">{repository?.pullRequests.open}</div>
                                                            <p className="text-sm text-muted-foreground">Open pull requests</p>
                                                      </div>
                                                      <div className="text-right">
                                                            <div className="text-3xl font-bold">{repository?.pullRequests.merged.toLocaleString()}</div>
                                                            <p className="text-sm text-muted-foreground">Merged pull requests</p>
                                                      </div>
                                                </div>
                                                <div className="mt-4 flex items-center gap-2">
                                                      <Clock className="h-4 w-4 text-muted-foreground" />
                                                      <span className="text-sm text-muted-foreground">
                                                            Average merge time: {repository?.pullRequests.averageMergeTime}
                                                      </span>
                                                </div>
                                          </CardContent>
                                    </Card>
                                    <Card>
                                          <CardHeader>
                                                <CardTitle className="flex items-center gap-2">
                                                      <GitBranch className="h-5 w-5" />
                                                      Branches
                                                </CardTitle>
                                          </CardHeader>
                                          <CardContent>
                                                <div className="text-3xl font-bold">24</div>
                                                <p className="text-sm text-muted-foreground">5 active branches in the last week</p>
                                          </CardContent>
                                    </Card>
                              </div>
                        </TabsContent>

                        <TabsContent value="vulnerabilities" className="mt-4">
                              <VulnerabilitiesTab repositoryId={id || ''} />
                        </TabsContent>

                        <TabsContent value="dependencies" className="mt-4">
                              <OutdatedDependenciesTab repositoryId={id || ''} />
                        </TabsContent>
                  </Tabs>
            </div>
      )
}

