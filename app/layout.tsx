import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Agent-NoteLM — AI Agentic Notebook",
  description:
    "Create notebooks, take structured notes, and collaborate with autonomous AI research agents.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-[#07090f] text-zinc-100 antialiased">
        {children}
      </body>
    </html>
  );
}
