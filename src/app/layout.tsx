import type { Metadata } from "next";
import { JetBrains_Mono } from "next/font/google";
import "@fontsource-variable/geist";
import { ThemeProvider } from "@/components/shared/theme-provider";
import { Tracking } from "@/components/shared/tracking";
import { TAG_LOADER } from "@/lib/tag-loader";
import { cn } from "@/lib/utils";
import "./globals.css";


const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains",
  subsets: ["latin"],
  weight: ["400", "500"],
  display: "swap",
});

function resolveSiteUrl() {
  const envUrl =
    process.env.NEXT_PUBLIC_SITE_URL ??
    process.env.VERCEL_PROJECT_PRODUCTION_URL ??
    process.env.VERCEL_URL;

  if (!envUrl) {
    return "https://meetbrains.ai";
  }

  return envUrl.startsWith("http") ? envUrl : `https://${envUrl}`;
}

const siteUrl = resolveSiteUrl();
const siteTitle = "MeetBrains - Your AI Agent That Actually Speaks in Meetings";
const siteDescription =
  "MeetBrains sends a custom AI agent to your Zoom and Google Meet calls, and to Microsoft Teams on Pro. It greets participants, answers questions using your documents, and delivers a full report after.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: siteTitle,
  description: siteDescription,
  keywords: [
    "AI meeting assistant",
    "AI notetaker",
    "meeting bot",
    "AI agent",
    "meeting notes",
    "action items",
    "Zoom AI",
    "Google Meet AI",
    "Microsoft Teams AI",
  ],
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: siteTitle,
    description:
      "Send a custom AI agent to your Zoom and Google Meet calls, and to Microsoft Teams on Pro. It greets participants, answers questions using your documents, and delivers a full report after.",
    type: "website",
    url: "/",
    siteName: "MeetBrains",
  },
  twitter: {
    card: "summary_large_image",
    title: siteTitle,
    description:
      "Send a custom AI agent to your Zoom and Google Meet calls, and to Microsoft Teams on Pro. It greets participants, answers questions using your documents, and delivers a full report after.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={cn(jetbrainsMono.variable)}
      suppressHydrationWarning
    >
      <head>
        {/* Decides whether Google Tag Manager runs, and starts it once the page is on screen. */}
        <script dangerouslySetInnerHTML={{ __html: TAG_LOADER }} />
      </head>
      <body
        className="min-h-screen bg-background text-foreground font-sans antialiased"
        suppressHydrationWarning
      >
        <ThemeProvider>
          {children}
          {/* The cookie banner where one is needed, and the Cookie settings panel. */}
          <Tracking />
        </ThemeProvider>
      </body>
    </html>
  );
}
