import { PlusCircle, AlertTriangle } from "lucide-react"
import { Button } from "../components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card"
import { AddRepositoryDialog } from "../components/add-repository-dialog"
import { RepositoryCard } from "../components/repository-card"
import { useEffect, useState } from "react"
import { Alert, AlertDescription, AlertTitle } from "../components/ui/alert"
import { useNavigate } from "react-router"
import { useAuth } from "@/lib/api/context/auth/AuthContext"
import { useGetAllRepository } from "@/hooks/api/useRepositories"

export default function Dashboard() {
      const [repositories, setRepositories] = useState<[]>([])
      const [hasGithubToken, setHasGithubToken] = useState(true)
      const navigate = useNavigate()
      const { user } = useAuth()
      console.log("user", user)
      console.log("repositoriessssssss", repositories)
      const { data: repos, isLoading, refetch } = useGetAllRepository()
      useEffect(() => {
            checkGithubToken();
            if (repos) {
                  setRepositories(repos); // Update repositories when data is available
            }
      }, [repos, refetch]); // Re-run the effect when repos change

      const checkGithubToken = async () => {
            try {
                  // Check if the user has a GitHub token
                  if (user?.githubAccessToken) {
                        setHasGithubToken(true);
                  }
            } catch (error) {
                  setHasGithubToken(false);
                  console.error('Failed to check GitHub token:', error);
            }
      };
      return (
            <div className="flex flex-col gap-6 p-6">
                  <div className="flex justify-between items-center">
                        <div className="flex flex-col gap-2">
                              <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
                              <p className="text-muted-foreground">Monitor and manage your repositories.</p>
                        </div>
                        <AddRepositoryDialog>
                              <Button>
                                    <PlusCircle className="mr-2 h-4 w-4" />
                                    Add Repository
                              </Button>
                        </AddRepositoryDialog>
                  </div>

                  {!hasGithubToken && (
                        <Alert variant="warning">
                              <AlertTriangle className="h-4 w-4" />
                              <AlertTitle>GitHub Token Required</AlertTitle>
                              <AlertDescription className="flex justify-between items-center">
                                    <span>
                                          To add and scan repositories, you need to provide a GitHub access token.
                                          This is required for accessing repository data.
                                    </span>
                                    <Button
                                          variant="outline"
                                          size="sm"
                                          onClick={() => navigate("/dashboard/settings")}
                                          className="ml-2"
                                    >
                                          Add Token
                                    </Button>
                              </AlertDescription>
                        </Alert>
                  )}

                  <div className="flex items-center justify-between">
                        <h2 className="text-xl font-semibold">Your Repositories</h2>
                        {/* <AddRepositoryDialog>
                              <Button>
                                    <PlusCircle className="mr-2 h-4 w-4" />
                                    Add Repository
                              </Button>
                        </AddRepositoryDialog> */}
                  </div>

                  {/* {isLoading && !isError ? (
                        <div className="flex items-center justify-center h-40">
                              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
                        </div>*/}
                  {!isLoading && repositories.length > 0 ? (
                        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                              {repositories.map((repo: any) => (
                                    <RepositoryCard key={repo.id} repository={repo} />
                              ))}
                        </div>
                  ) : (
                        <Card className="flex flex-col items-center justify-center p-8 text-center">
                              <div className="rounded-full bg-muted p-3">
                                    <PlusCircle className="h-8 w-8 text-muted-foreground" />
                              </div>
                              <h3 className="mt-4 text-lg font-medium">No repositories added</h3>
                              <p className="mt-2 text-sm text-muted-foreground">
                                    Add a GitHub repository to start monitoring its health and sentiment.
                              </p>
                              <AddRepositoryDialog>
                                    <Button className="mt-4">
                                          <PlusCircle className="mr-2 h-4 w-4" />
                                          Add Repository
                                    </Button>
                              </AddRepositoryDialog>
                        </Card>
                  )}

                  {/* <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                        <Card>
                              <CardHeader>
                                    <CardTitle>Repository Health</CardTitle>
                                    <CardDescription>Average health score across all repositories</CardDescription>
                              </CardHeader>
                              <CardContent> */}
                  {/* <div className="text-4xl font-bold">{healthScore.toFixed(1)}%</div> */}
                  {/* <p className="text-sm text-muted-foreground">+2.5% from last month</p> */}
                  {/* </CardContent>
                        </Card>
                        <Card>
                              <CardHeader>
                                    <CardTitle>Sentiment Analysis</CardTitle>
                                    <CardDescription>Overall sentiment across all repositories</CardDescription>
                              </CardHeader>
                              <CardContent>
                                    <div className="text-4xl font-bold">Positive</div>
                                    {/* <p className="text-sm text-muted-foreground">{sentiment.positive}% positive, {sentiment.neutral}% neutral, {sentiment.negative}% negative</p> */}
                  {/* </CardContent> */}
                  {/* // </Card> */}
                  {/* // <Card>
                        //       <CardHeader>
                        //             <CardTitle>Activity</CardTitle>
                        //             <CardDescription>Recent activity across all repositories</CardDescription>
                        //       </CardHeader>
                        //       <CardContent>
                        //             <div className="text-4xl font-bold">High</div>
                        //             {/* <p className="text-sm text-muted-foreground">{activity} commits in the last 7 days</p> */}
                  {/* //       </CardContent> */}
                  {/* // </Card> */}
                  {/* </div> */}
            </div >
      )
}

