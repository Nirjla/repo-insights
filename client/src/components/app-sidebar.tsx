
import { useState } from "react"
import { Github, Home, LogOut, Settings, User } from "lucide-react"
import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar"
import { Button } from "./ui/button"
import {
      DropdownMenu,
      DropdownMenuContent,
      DropdownMenuItem,
      DropdownMenuLabel,
      DropdownMenuSeparator,
      DropdownMenuTrigger,
} from "./ui/dropdown-menu"
import {
      Sidebar,
      SidebarContent,
      SidebarFooter,
      SidebarGroup,
      SidebarGroupContent,
      SidebarGroupLabel,
      SidebarHeader,
      SidebarMenu,
      SidebarMenuButton,
      SidebarMenuItem,
      SidebarRail,
      SidebarTrigger,
} from "./ui/sidebar"
import { Link, useLocation } from "react-router"
import { useAuth } from "@/lib/api/context/auth/AuthContext"
import { useGetAllRepository } from "@/hooks/api/useRepositories"
import { getInitials } from "@/lib/utils"

export function AppSidebar() {
      const location = useLocation()
      const { logout, user } = useAuth();
      console.log("user", user)
      // const handleLogout = () => {
      //       logout(); // Call the logout function
      // };
      // const [repositories, setRepositories] = useState([
      //       { id: "1", name: "next.js", owner: "vercel" },
      //       { id: "2", name: "react", owner: "facebook" },
      //       { id: "3", name: "tailwindcss", owner: "tailwindlabs" },
      // ])

      const isActive = (path: string) => {
            return location.pathname === path
      }

      const isActiveRepo = (repoId: string) => {
            return location.pathname.includes(`/repository/${repoId}`)
      }

      return (
            <Sidebar variant="inset" collapsible="icon">
                  <SidebarHeader className="border-b">
                        <div className="flex items-center gap-2 px-2 py-3">
                              <svg
                                    xmlns="http://www.w3.org/2000/svg"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    className="mr-2 h-6 w-6"
                              >
                                    <path d="M15 6v12a3 3 0 1 0 3-3H6a3 3 0 1 0 3 3V6a3 3 0 1 0-3 3h12a3 3 0 1 0-3-3" />
                              </svg>
                              <span className="font-semibold">RepoHealth</span>
                        </div>
                  </SidebarHeader>
                  <SidebarContent>
                        <SidebarGroup>
                              <SidebarGroupLabel>Navigation</SidebarGroupLabel>
                              <SidebarGroupContent>
                                    <SidebarMenu>
                                          <SidebarMenuItem>
                                                <SidebarMenuButton asChild isActive={isActive("/dashboard")} tooltip="Dashboard">
                                                      <Link to="/dashboard">
                                                            <Home className="h-4 w-4" />
                                                            <span>Dashboard</span>
                                                      </Link>
                                                </SidebarMenuButton>
                                          </SidebarMenuItem>
                                    </SidebarMenu>
                              </SidebarGroupContent>
                        </SidebarGroup>

                        {/* <SidebarGroup>
                              <SidebarGroupLabel>Scanned Repositories</SidebarGroupLabel>
                              <SidebarGroupContent>
                                    <SidebarMenu>
                                          {!isLoading && !isError && repositories?.
                                                filter((repo: any) => repo.isScanned).
                                                map((repo: any) => (
                                                      <SidebarMenuItem key={repo.id}>
                                                            <SidebarMenuButton asChild isActive={isActiveRepo(repo.id)} tooltip={`${repo.owner}/${repo.name}`}>
                                                                  <Link
                                                                        to={`repository/${repo.id}/details`}
                                                                        state={{
                                                                              repositoryName: repo.name,
                                                                              // scanResult: latestScan
                                                                        }}
                                                                  >
                                                                        <Github className="h-4 w-4" />
                                                                        <span>
                                                                              {repo.owner}/{repo.name}
                                                                        </span>
                                                                  </Link>
                                                            </SidebarMenuButton>
                                                      </SidebarMenuItem>
                                                ))}
                                    </SidebarMenu>
                              </SidebarGroupContent>
                        </SidebarGroup> */}

                        <SidebarGroup>
                              <SidebarGroupLabel>Settings</SidebarGroupLabel>
                              <SidebarGroupContent>
                                    <SidebarMenu>
                                          <SidebarMenuItem>
                                                <SidebarMenuButton asChild isActive={isActive("/dashboard/settings")} tooltip="Settings">
                                                      <Link to="/dashboard/settings">
                                                            <Settings className="h-4 w-4" />
                                                            <span>Settings</span>
                                                      </Link>
                                                </SidebarMenuButton>
                                          </SidebarMenuItem>
                                    </SidebarMenu>
                              </SidebarGroupContent>
                        </SidebarGroup>
                  </SidebarContent>
                  <SidebarFooter className="border-t p-2">
                        <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                    <Button variant="ghost" className="w-full justify-start gap-2">
                                          <Avatar className="h-6 w-6">
                                                <AvatarImage src="/placeholder.svg?height=32&width=32" alt="User" />
                                                <AvatarFallback>{getInitials(user!.name)}</AvatarFallback>
                                          </Avatar>
                                          <span>{user?.name}</span>
                                    </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end" className="w-56">
                                    <DropdownMenuLabel>My Account</DropdownMenuLabel>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem>
                                          <User className="mr-2 h-4 w-4" />
                                          <Link to={'/dashboard/settings'}>
                                                <span>Profile</span>
                                          </Link>
                                    </DropdownMenuItem>
                                    {/* <DropdownMenuItem>
                                          <Settings className="mr-2 h-4 w-4" />
                                          <span>Settings</span>
                                    </DropdownMenuItem> */}
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem>
                                          <LogOut className="mr-2 h-4 w-4" />
                                          <button onClick={() => logout()}>
                                                <span>Log out</span>
                                          </button>
                                    </DropdownMenuItem>
                              </DropdownMenuContent>
                        </DropdownMenu>
                  </SidebarFooter>
                  <SidebarRail />
                  <SidebarTrigger className="absolute left-4 top-4 md:hidden" />
            </Sidebar>
      )
}

