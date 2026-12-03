import type { Metadata } from "next";
import AdminLogin from "@/components/admin/AdminLogin";
import AdminShell from "@/components/admin/AdminShell";
import { getSessionAdmin } from "@/lib/auth";
import { ensureSeeded } from "@/lib/seed";

export const metadata: Metadata = {
  title: "Painel Administrativo",
  robots: { index: false, follow: false },
};

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await ensureSeeded();
  const admin = await getSessionAdmin();

  if (!admin) {
    return <AdminLogin />;
  }

  return <AdminShell adminName={admin.name}>{children}</AdminShell>;
}

