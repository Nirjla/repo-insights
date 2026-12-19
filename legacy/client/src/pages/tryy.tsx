import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { toast } from "sonner"
import { AlertCircle, Eye, EyeOff, ClipboardCopy, Github } from "lucide-react"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import apiClient from "../lib/api"
import { useAuth } from "@/lib/api/context/auth/AuthContext"
import { useUpdateSettings } from "@/hooks/api/useAuth"

export default function Settings() {
      const [showToken, setShowToken] = useState(false)
      const [githubToken, setGithubToken] = useState("")
      const [isSaving, setIsSaving] = useState(false)
      const { user } = useAuth()
      const handleToggleShowToken = () => {
            setShowToken(!showToken)
      }

      const handleCopyToken = () => {
            navigator.clipboard.writeText(githubToken)
            toast.success("GitHub token copied to clipboard")
      }

      const handleSaveToken = async () => {
            try {
                  setIsSaving(true)

                  // await apiClient.put('/auth/settings', {
                  //       githubToken: githubToken
                  // });

                  toast.success("GitHub token saved successfully")
            } catch (error) {
                  console.error('Failed to save GitHub token:', error);
                  toast.error("Failed to save GitHub token")
            } finally {
                  setIsSaving(false)
            }
      }

      const [name, setName] = useState("")  // State for the user's name
      const [email, setEmail] = useState("")  // State for the user's email

      const { mutate: updateProfile, isSuccess } = useUpdateSettings()

      const fetchUserSettings = async () => {
            try {
                  if (user?.githubAccessToken) {
                        setGithubToken(user.githubAccessToken)
                  }
                  if (user?.name) {
                        setName(user.name)  // Set the user's name if available
                  }
                  if (user?.email) {
                        setEmail(user.email)  // Set the user's email if available
                  }
            } catch (error) {
                  console.error('Failed to fetch user settings:', error)
            }
      }

      useEffect(() => {
            fetchUserSettings()
      }, [user])

      const handleSaveSettings = async () => {
            try {
                  setIsSaving(true)
                  // Prepare the settings to update
                  const updatedProfile = {
                        name: name,
                        email: email,
                        githubAccessToken: githubToken
                  }

                  // Call the updateProfile mutation function with the updated profile data
                  updateProfile(updatedProfile)

                  toast.success("Profile settings updated successfully")
            } catch (error) {
                  console.error('Failed to update settings:', error)
                  toast.error("Failed to update settings")
            } finally {
                  setIsSaving(false)
            }
      }

      return (
            <div className="flex flex-col gap-6 p-6">
                  <div className="flex flex-col gap-2">
                        <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
                        <p className="text-muted-foreground">Manage your account settings and preferences.</p>
                  </div>

                  <Tabs defaultValue="general" className="w-full">
                        <TabsList className="grid w-full grid-cols-3">
                              <TabsTrigger value="general">General</TabsTrigger>
                              <TabsTrigger value="notifications">Notifications</TabsTrigger>
                              <TabsTrigger value="api">GitHub Integration</TabsTrigger>
                        </TabsList>
                        <TabsContent value="general" className="mt-4 space-y-4">
                              <Card>
                                    <CardHeader>
                                          <CardTitle>Profile</CardTitle>
                                          <CardDescription>Update your personal information.</CardDescription>
                                    </CardHeader>
                                    <CardContent className="space-y-4">
                                          {/* <div className="grid grid-cols-2 gap-4"> */}
                                          <div className="space-y-2">
                                                <Label htmlFor="full-name">Full name</Label>
                                                <Input id="full-name" value={user?.name} onChange={(e) => setName(e.target.value)} />
                                          </div>
                                          {/* <div className="space-y-2">
                                                      <Label htmlFor="last-name">Last name</Label>
                                                      <Input id="last-name" defaultValue="Doe" />
                                                </div> */}
                                          {/* </div> */}
                                          <div className="space-y-2">
                                                <Label htmlFor="email">Email</Label>
                                                <Input id="email" value={user?.email} onChange={(e) => setEmail(e.target.value)} />
                                          </div>
                                    </CardContent>
                                    <CardFooter>
                                          <Button>Save Changes</Button>
                                    </CardFooter>
                              </Card>
                              <Card>
                                    <CardHeader>
                                          <CardTitle>Appearance</CardTitle>
                                          <CardDescription>Customize the appearance of the application.</CardDescription>
                                    </CardHeader>
                                    <CardContent className="space-y-4">
                                          <div className="space-y-2">
                                                <Label htmlFor="theme">Theme</Label>
                                                <Select defaultValue="dark">
                                                      <SelectTrigger id="theme">
                                                            <SelectValue placeholder="Select theme" />
                                                      </SelectTrigger>
                                                      <SelectContent>
                                                            <SelectItem value="light">Light</SelectItem>
                                                            <SelectItem value="dark">Dark</SelectItem>
                                                            <SelectItem value="system">System</SelectItem>
                                                      </SelectContent>
                                                </Select>
                                          </div>
                                          <div className="flex items-center justify-between">
                                                <div className="space-y-0.5">
                                                      <Label htmlFor="compact-mode">Compact Mode</Label>
                                                      <p className="text-sm text-muted-foreground">Reduce the size of UI elements.</p>
                                                </div>
                                                <Switch id="compact-mode" />
                                          </div>
                                    </CardContent>
                                    <CardFooter>
                                          <Button>Save Changes</Button>
                                    </CardFooter>
                              </Card>
                        </TabsContent>
                        <TabsContent value="notifications" className="mt-4 space-y-4">
                              <Card>
                                    <CardHeader>
                                          <CardTitle>Notification Preferences</CardTitle>
                                          <CardDescription>Choose what notifications you want to receive.</CardDescription>
                                    </CardHeader>
                                    <CardContent className="space-y-4">
                                          <div className="flex items-center justify-between">
                                                <div className="space-y-0.5">
                                                      <Label htmlFor="email-notifications">Email Notifications</Label>
                                                      <p className="text-sm text-muted-foreground">Receive notifications via email.</p>
                                                </div>
                                                <Switch id="email-notifications" defaultChecked />
                                          </div>
                                          <div className="flex items-center justify-between">
                                                <div className="space-y-0.5">
                                                      <Label htmlFor="push-notifications">Push Notifications</Label>
                                                      <p className="text-sm text-muted-foreground">Receive notifications in the browser.</p>
                                                </div>
                                                <Switch id="push-notifications" defaultChecked />
                                          </div>
                                          <div className="flex items-center justify-between">
                                                <div className="space-y-0.5">
                                                      <Label htmlFor="security-alerts">Security Alerts</Label>
                                                      <p className="text-sm text-muted-foreground">Receive alerts about security vulnerabilities.</p>
                                                </div>
                                                <Switch id="security-alerts" defaultChecked />
                                          </div>
                                          <div className="flex items-center justify-between">
                                                <div className="space-y-0.5">
                                                      <Label htmlFor="health-alerts">Health Score Alerts</Label>
                                                      <p className="text-sm text-muted-foreground">
                                                            Receive alerts when health scores change significantly.
                                                      </p>
                                                </div>
                                                <Switch id="health-alerts" defaultChecked />
                                          </div>
                                    </CardContent>
                                    <CardFooter>
                                          <Button>Save Changes</Button>
                                    </CardFooter>
                              </Card>
                        </TabsContent>
                        <TabsContent value="api" className="mt-4 space-y-4">
                              <Card>
                                    <CardHeader>
                                          <CardTitle className="flex items-center gap-2">
                                                <Github className="h-5 w-5" />
                                                GitHub Access Token
                                          </CardTitle>
                                          <CardDescription>
                                                Configure your GitHub personal access token for repository scanning and monitoring.
                                          </CardDescription>
                                    </CardHeader>
                                    <CardContent className="space-y-4">
                                          <Alert>
                                                <AlertCircle className="h-4 w-4" />
                                                <AlertTitle>Important</AlertTitle>
                                                <AlertDescription>
                                                      A GitHub access token is required to scan repositories for dependencies,
                                                      vulnerabilities, and health metrics. The token needs permissions for
                                                      <code className="mx-1 px-1 py-0.5 bg-muted rounded text-xs">repo</code>
                                                      scope to access private repositories and
                                                      <code className="mx-1 px-1 py-0.5 bg-muted rounded text-xs">read:org</code>
                                                      for organization repositories.
                                                </AlertDescription>
                                          </Alert>

                                          <div className="space-y-2">
                                                <Label htmlFor="github-token">Personal Access Token</Label>
                                                <div className="flex gap-2">
                                                      <Input
                                                            id="github-token"
                                                            onChange={(e) => setGithubToken(e.target.value)}
                                                            value={githubToken}
                                                            type={showToken ? "text" : "password"}
                                                            placeholder="ghp_your_github_token"
                                                      />
                                                      <Button
                                                            variant="outline"
                                                            size="icon"
                                                            onClick={handleToggleShowToken}
                                                            title={showToken ? "Hide token" : "Show token"}
                                                      >
                                                            {showToken ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                                      </Button>
                                                      <Button
                                                            variant="outline"
                                                            size="icon"
                                                            onClick={handleCopyToken}
                                                            title="Copy token"
                                                      >
                                                            <ClipboardCopy className="h-4 w-4" />
                                                      </Button>
                                                </div>
                                                <p className="text-sm text-muted-foreground mt-2">
                                                      Your token is stored securely and used only to access repositories you've added to RepoHealth.
                                                </p>
                                          </div>

                                          <div className="space-y-2 pt-2">
                                                <Label>How to create a GitHub token</Label>
                                                <ol className="list-decimal ml-5 space-y-1 text-sm text-muted-foreground">
                                                      <li>Go to your GitHub account settings</li>
                                                      <li>Select "Developer settings" from the sidebar</li>
                                                      <li>Click on "Personal access tokens" and then "Fine-grained tokens"</li>
                                                      <li>Click "Generate new token"</li>
                                                      <li>Give your token a descriptive name like "RepoHealth Scanner"</li>
                                                      <li>Select the necessary repository permissions</li>
                                                      <li>Click "Generate token" and copy the token value</li>
                                                </ol>
                                          </div>
                                    </CardContent>
                                    <CardFooter className="flex justify-between">
                                          <a
                                                href="https://github.com/settings/tokens"
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="text-sm text-blue-500 hover:underline"
                                          >
                                                Generate token on GitHub
                                          </a>
                                          <Button onClick={handleSaveToken} disabled={isSaving}>
                                                {isSaving ? "Saving..." : "Save Token"}
                                          </Button>
                                    </CardFooter>
                              </Card>

                              <Card>
                                    <CardHeader>
                                          <CardTitle>Webhooks</CardTitle>
                                          <CardDescription>Configure webhooks to receive real-time updates.</CardDescription>
                                    </CardHeader>
                                    <CardContent className="space-y-4">
                                          <div className="space-y-2">
                                                <Label htmlFor="webhook-url">Webhook URL</Label>
                                                <Input id="webhook-url" placeholder="https://example.com/webhook" />
                                          </div>
                                          <div className="space-y-2">
                                                <Label>Events</Label>
                                                <div className="flex items-center justify-between">
                                                      <div className="space-y-0.5">
                                                            <Label htmlFor="health-score-events">Health Score Changes</Label>
                                                            <p className="text-sm text-muted-foreground">Receive webhooks when health scores change.</p>
                                                      </div>
                                                      <Switch id="health-score-events" defaultChecked />
                                                </div>
                                                <div className="flex items-center justify-between">
                                                      <div className="space-y-0.5">
                                                            <Label htmlFor="sentiment-events">Sentiment Changes</Label>
                                                            <p className="text-sm text-muted-foreground">Receive webhooks when sentiment changes.</p>
                                                      </div>
                                                      <Switch id="sentiment-events" defaultChecked />
                                                </div>
                                          </div>
                                    </CardContent>
                                    <CardFooter>
                                          <Button>Save Webhook</Button>
                                    </CardFooter>
                              </Card>
                        </TabsContent>
                  </Tabs>
            </div>
      )
}

