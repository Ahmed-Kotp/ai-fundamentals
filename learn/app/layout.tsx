import type { Metadata } from "next";
import { ProgressProvider } from "@/components/ProgressProvider";
import { Sidebar } from "@/components/Sidebar";
import { getCurriculum } from "@/lib/lessons";
import "./globals.css";

export const metadata: Metadata = { title: "Route-AI Learn", description: "Learn Python, ML and neural networks by doing" };
export const dynamic = "force-dynamic";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const curriculum = getCurriculum();
  return (
    <html lang="en">
      <body>
        <ProgressProvider>
          <div className="shell">
            <Sidebar curriculum={curriculum} />
            <main className="main">{children}</main>
          </div>
        </ProgressProvider>
      </body>
    </html>
  );
}
