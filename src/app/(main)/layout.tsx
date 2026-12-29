import { Sidebar } from "@/components/sidebar/sidebar";
import { MobileSidebar } from "@/components/sidebar/sidebar-wrapper";
import { TopBar } from "@/components/topbar/topbar";
import { AuthProvider } from "@/context/auth-context";
import SidebarProvider from "@/context/sidebar-context";
import { getSessionUser } from "@/services/session";

export default async function MainLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSessionUser();
  // const user = await getAuthenticatedUserApi();

  return (
    <AuthProvider currentUser={session}>
      <SidebarProvider>
        <div className="flex justify-between h-screen">
          <MobileSidebar />
          <Sidebar className="hidden lg:flex" />
          <div className="flex flex-col gap-1 w-full lg:w-[82%]">
            <TopBar />

            <main className="p-4 custom-scrollbar overflow-y-auto">
              {children}
            </main>
          </div>
        </div>
      </SidebarProvider>
    </AuthProvider>
  );
}
