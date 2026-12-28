// "use client";
// import { AppShell } from "@/components/app-shell";
// import { useSession } from "@/lib/session";
// import { ShellProvider } from "@/lib/shell";
// import { ReactNode } from "react";

// export default function AppLayout({ children }: { children: ReactNode }) {
//   const { me, loading } = useSession();
//   // if (loading || !me) return <PageLoading />;
//   // // A one-time password must be changed first: the Access screen, without navigation.
//   // if (me.user.mustChangePassword)
//   //   return (
//   //     <AuthFrame>
//   //       <ChangePassword required />
//   //     </AuthFrame>
//   //   );

//   return (
//     <ShellProvider>
//       <AppShell>{children}</AppShell>
//     </ShellProvider>
//   );
// }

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
