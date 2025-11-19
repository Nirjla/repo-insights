import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { toast } from "sonner"
import { AlertCircle, Eye, EyeOff, ClipboardCopy, Github } from "lucide-react"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { useAuth } from "@/lib/api/context/auth/AuthContext"
import { Profile, useUpdateSettings } from "@/hooks/api/useAuth"

export default function Settings() {
      const [showToken, setShowToken] = useState(false)
      const [githubToken, setGithubToken] = useState("")
      const [isSaving, setIsSaving] = useState(false)
      const [name, setName] = useState("")  // State for the user's name
      const [email, setEmail] = useState("")  // State for the user's email

      const { user } = useAuth()
      const { mutate: updateProfile, isSuccess } = useUpdateSettings()

      const fetchUserSettings = async () => {
            try {
                  if (user?.githubAccessToken) {
                        setGithubToken(user.githubAccessToken)
                  }
                  if (user?.name) {
                        setName(user.name)
                  }
                  if (user?.email) {
                        setEmail(user.email)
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
                  // Prepare the updated profile object to be sent to the API
                  const updatedProfile: Profile = {}

                  // Check for changes in the profile (name, email) or GitHub token
                  if (name !== user?.name) updatedProfile.name = name
                  if (email !== user?.email) updatedProfile.email = email
                  if (githubToken !== user?.githubAccessToken) updatedProfile.githubAccessToken = githubToken

                  // Call the updateProfile mutation function with the updated profile data
                  if (Object.keys(updatedProfile).length > 0) {
                        updateProfile(updatedProfile)
                        toast.success("Profile settings updated successfully")
                  } else {
                        toast.info("No changes detected.")
                  }
            } catch (error) {
                  console.error('Failed to update settings:', error)
                  toast.error("Failed to update settings")
            } finally {
                  setIsSaving(false)
            }
      }

      const handleToggleShowToken = () => {
            setShowToken(!showToken)
      }

      const handleCopyToken = () => {
            navigator.clipboard.writeText(githubToken)
            toast.success("GitHub token copied to clipboard")
      }

      return (
            <div className="flex flex-col gap-6 p-6">
                  <div className="flex flex-col gap-2">
                        <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
                        <p className="text-muted-foreground">Manage your account settings and preferences.</p>
                  </div>

                  <Tabs defaultValue="general" className="w-full">
                        <TabsList className="grid w-full grid-cols-2">
                              <TabsTrigger value="general">General</TabsTrigger>
                              {/* <TabsTrigger value="notifications">Notifications</TabsTrigger> */}
                              <TabsTrigger value="api">GitHub Integration</TabsTrigger>
                        </TabsList>

                        {/* General Tab: Name and Email */}
                        <TabsContent value="general" className="mt-4 space-y-4">
                              <Card>
                                    <CardHeader>
                                          <CardTitle>Profile</CardTitle>
                                          <CardDescription>Update your personal information.</CardDescription>
                                    </CardHeader>
                                    <CardContent className="space-y-4">
                                          <div className="space-y-2">
                                                <Label htmlFor="full-name">Full name</Label>
                                                <Input
                                                      id="full-name"
                                                      value={name}
                                                      onChange={(e) => setName(e.target.value)}
                                                />
                                          </div>
                                          <div className="space-y-2">
                                                <Label htmlFor="email">Email</Label>
                                                <Input
                                                      id="email"
                                                      value={email}
                                                      onChange={(e) => setEmail(e.target.value)}
                                                />
                                          </div>
                                    </CardContent>
                                    <CardFooter>
                                          <Button onClick={handleSaveSettings} disabled={isSaving}>
                                                {isSaving ? "Saving..." : "Save Changes"}
                                          </Button>
                                    </CardFooter>
                              </Card>
                        </TabsContent>

                        {/* GitHub Token Tab */}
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
                                          <div className="space-y-2">
                                                <Alert>
                                                      <div className="flex items-center gap-2 text-sm mb-2">
                                                            <AlertCircle className="h-4 w-4" />
                                                            <AlertTitle className="mb-0">Important</AlertTitle>
                                                      </div>
                                                      <AlertDescription>
                                                            A GitHub access token is required to scan repositories for dependencies,
                                                            vulnerabilities, and health metrics. The token needs permissions for
                                                            <code className="mx-1 px-1 py-0.5 bg-muted rounded text-xs">repo</code>
                                                            scope to access private repositories and
                                                            <code className="mx-1 px-1 py-0.5 bg-muted rounded text-xs">read:org</code>
                                                            for organization repositories.
                                                      </AlertDescription>
                                                </Alert>
                                          </div>

                                          <div className="space-y-2">
                                                <Label htmlFor="github-token">Personal Access Token</Label>
                                                <div className="flex gap-2">
                                                      <Input
                                                            id="github-token"
                                                            value={githubToken}
                                                            onChange={(e) => setGithubToken(e.target.value)}
                                                            type={showToken ? "text" : "password"}
                                                            placeholder="your_github_token"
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
                                    </CardContent>
                                    <CardFooter>
                                          <Button onClick={handleSaveSettings} disabled={isSaving}>
                                                {isSaving ? "Saving..." : "Save Token"}
                                          </Button>
                                    </CardFooter>
                              </Card>
                        </TabsContent>
                  </Tabs>
            </div>
      )
}
