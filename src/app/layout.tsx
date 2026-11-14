import type { Metadata } from "next";
import "./globals.css";
import { PERSONAL_INFO } from "@/data/portfolio";

export const metadata: Metadata = {
  title: `${PERSONAL_INFO.fullName} (${PERSONAL_INFO.preferredName}) | Software Engineer & CS Graduate`,
  description:
    "Personal developer portfolio of Ayomide (Ayo) Onafowokan — Computer Science graduate from Georgia State University (B.S. CS, 3.49 GPA) building hybrid retrieval engines, full-stack web apps, and reliable REST APIs.",
  keywords: [
    "Ayomide Onafowokan",
    "Ayo Onafowokan",
    "Software Engineer",
    "Georgia State University",
    "Computer Science",
    "Exhibit RAG",
    "DineQueue",
    "Python",
    "JavaScript",
    "Node.js",
    "SQL",
  ],
  authors: [{ name: PERSONAL_INFO.fullName, url: PERSONAL_INFO.github }],
  openGraph: {
    title: `${PERSONAL_INFO.fullName} — Software Engineer Portfolio`,
    description: PERSONAL_INFO.heroHeadline,
    type: "website",
    locale: "en_US",
  },
};

const FOUC_SCRIPT = `try{var m=document.querySelector('meta[name="color-scheme"]');if(m){m.content=localStorage.getItem("color-scheme")??"light dark";}}catch(e){}`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <meta name="color-scheme" content="light dark" />
        <script dangerouslySetInnerHTML={{ __html: FOUC_SCRIPT }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
