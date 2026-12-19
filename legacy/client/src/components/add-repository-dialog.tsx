"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Loader2, PlusCircle, AlertTriangle } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
      Dialog,
      DialogContent,
      DialogDescription,
      DialogFooter,
      DialogHeader,
      DialogTitle,
      DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { toast } from "sonner"
import RepositoryService from "@/lib/services/repository.service"
import { useNavigate } from "react-router"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import apiClient from "@/lib/api"
import { useAuth } from "@/lib/api/context/auth/AuthContext"
import { useAddRepository } from "@/hooks/api/useRepositories"

interface AddRepositoryDialogProps {
      children: React.ReactNode;
      onRepositoryAdded?: () => void;
}

export function AddRepositoryDialog({ children, onRepositoryAdded }: AddRepositoryDialogProps) {
      const addRepositoryMutation = useAddRepository()
      const [open, setOpen] = useState(false)
      const [isLoading, setIsLoading] = useState(false)
      const [repoUrl, setRepoUrl] = useState("")
      const [hasGithubToken, setHasGithubToken] = useState(false)
      const navigate = useNavigate()
      const { user } = useAuth()
      useEffect(() => {
            if (open) {
                  checkGithubToken()
            }
      }, [open])

      const checkGithubToken = async () => {
            try {

                  setHasGithubToken(!!user?.githubAccessToken)
            } catch (error) {
                  setHasGithubToken(false)
                  console.error('Failed to check GitHub token:', error)
            }
      }

      const handleSubmit = async (e: React.FormEvent) => {
            e.preventDefault()
            if (!hasGithubToken) {
                  toast.error("Please add your GitHub token in settings first")
                  setOpen(false)
                  navigate("/dashboard/settings")
                  return
            }

            if (!repoUrl) {
                  toast.error("Please enter a repository URL")
                  return
            }

            setIsLoading(true)
            try {
                  await addRepositoryMutation.mutateAsync(repoUrl)
                  setOpen(false)
                  setRepoUrl("")
                  // navigate(`/repository/${repository.id}/health`)
                  if (onRepositoryAdded) {
                        onRepositoryAdded()
                  }
            } catch (error) {
                  toast.error("Failed to add repository")
                  console.error(error)
            } finally {
                  setIsLoading(false)
            }
      }

      return (
            <Dialog open={open} onOpenChange={setOpen}>
                  <DialogTrigger asChild>{children}</DialogTrigger>
                  <DialogContent className="sm:max-w-[425px]">
                        <DialogHeader>
                              <DialogTitle>Add Repository</DialogTitle>
                              <DialogDescription>
                                    Enter a GitHub repository URL to start monitoring its health and sentiment.
                              </DialogDescription>
                        </DialogHeader>
                        {!hasGithubToken && (
                              <Alert variant="warning">
                                    <div className="flex items-center gap-2 text-sm mb-2">
                                          <AlertTriangle className="h-4 w-4" />
                                          <AlertTitle className="mb-0">GitHub Token Required</AlertTitle>
                                    </div>
                                    <AlertDescription className="text-sm">
                                          A GitHub access token is required to scan repositories. Please add your token in the settings page first.
                                    </AlertDescription>
                              </Alert>
                        )}
                        <form onSubmit={handleSubmit}>
                              <div className="grid gap-4 py-4">
                                    <div className="grid gap-2">
                                          <Label htmlFor="repo-url">Repository URL</Label>
                                          <Input
                                                id="repo-url"
                                                placeholder="https://github.com/owner/repo"
                                                value={repoUrl}
                                                onChange={(e) => setRepoUrl(e.target.value)}
                                                required
                                          />
                                    </div>
                              </div>
                              <DialogFooter>
                                    {!hasGithubToken ? (
                                          <Button onClick={() => {
                                                setOpen(false)
                                                navigate("/dashboard/settings")
                                          }}>
                                                Go to Settings
                                          </Button>
                                    ) : (
                                          <Button type="submit" disabled={isLoading || !repoUrl}>
                                                {isLoading ? (
                                                      <>
                                                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                                            Adding...
                                                      </>
                                                ) : (
                                                      <>
                                                            <PlusCircle className="mr-2 h-4 w-4" />
                                                            Add Repository
                                                      </>
                                                )}
                                          </Button>
                                    )}
                              </DialogFooter>
                        </form>
                  </DialogContent>
            </Dialog>
      )
}

