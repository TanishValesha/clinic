"use client";

import {
  CalendarDays,
  ChartNoAxesCombined,
  ClipboardList,
  HeartPulse,
  LayoutDashboard,
  Receipt,
  Settings,
  Stethoscope,
  Users,
  UsersRound,
} from "lucide-react";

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
} from "@/components/ui/sidebar";

const mainNavigation = [
  {
    title: "Dashboard",
    url: "/dashboard",
    icon: LayoutDashboard,
  },
];

const managementNavigation = [
  { title: "Patients", url: "/dashboard/patients", icon: Users },
  {
    title: "Appointments",
    url: "/dashboard/appointments",
    icon: CalendarDays,
  },
  {
    title: "Treatments",
    url: "/dashboard/treatments",
    icon: Stethoscope,
  },
  { title: "Staff", url: "/dashboard/staff", icon: UsersRound },
  {
    title: "Treatment Records",
    url: "/dashboard/records",
    icon: ClipboardList,
  },
  {
    title: "Billing & Payments",
    url: "/dashboard/billing",
    icon: Receipt,
  },
];

const systemNavigation = [
  {
    title: "Reports & Analytics",
    url: "/dashboard/reports",
    icon: ChartNoAxesCombined,
  },
  { title: "Settings", url: "/dashboard/settings", icon: Settings },
];

export function AppSidebar() {
  return (
    <Sidebar collapsible="icon" variant="sidebar">
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Overview</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {mainNavigation.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton
                    tooltip={item.title}
                    onClick={() => (window.location.href = item.url)}
                  >
                    <item.icon />
                    <span>{item.title}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel>Management</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {managementNavigation.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton
                    tooltip={item.title}
                    onClick={() => (window.location.href = item.url)}
                  >
                    <item.icon />
                    <span>{item.title}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel>System</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {systemNavigation.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton
                    tooltip={item.title}
                    onClick={() => (window.location.href = item.url)}
                  >
                    <item.icon />
                    <span>{item.title}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter>
        {/* Add user profile and logout menu here */}
      </SidebarFooter>
    </Sidebar>
  );
}
