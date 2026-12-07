import type { Metadata } from "next";
import "../globals.css";

const description =
  "TaskFlow is a project & team management platform with interactive Gantt charts, Kanban boards, automated timesheets, an AI assistant, team collaboration, and role-based workflows.";

export const metadata: Metadata = {
  title: "TaskFlow - Project Management Software",
  description,
  openGraph: {
    title: "TaskFlow - Project Management Software",
    description,
    type: "website",
  },
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Caveat:wght@600;700&family=Bricolage+Grotesque:opsz,wght@12..96,600;12..96,700&family=Instrument+Sans:wght@400;500;600&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="bg-white text-slate-900 font-sans antialiased selection:bg-[#E42525] selection:text-white">
        {children}
      </body>
    </html>
  );
}
