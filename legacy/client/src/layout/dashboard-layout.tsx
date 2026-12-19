import { Outlet } from "react-router"
import { AppSidebar } from "../components/app-sidebar"
import { SidebarInset } from "../components/ui/sidebar"

export default function DashboardLayout() {
      return (
            // w-[calc(100%-var(--sidebar-width))]
            <div className="flex min-h-screen">
                  <AppSidebar />
                  <SidebarInset>
                        <Outlet />
                  </SidebarInset>
            </div>
      )
}

