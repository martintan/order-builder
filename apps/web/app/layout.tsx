import type { Metadata } from "next";
import { Suspense } from "react";
import { ManagementProvider } from "@/components/management-context";
import "./globals.css";

export const metadata: Metadata = {
  title: "Order Builder",
  description: "Build and manage orders",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-background font-sans antialiased">
        <Suspense>
          <ManagementProvider>{children}</ManagementProvider>
        </Suspense>
      </body>
    </html>
  );
}
