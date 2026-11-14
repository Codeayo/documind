"use client";

import React, { useRef } from "react";
import { Navbar } from "@/components/Navbar";
import { Hero } from "@/components/Hero";
import { About } from "@/components/About";
import { Projects } from "@/components/Projects";
import { Skills } from "@/components/Skills";
import { Experience } from "@/components/Experience";
import { Contact } from "@/components/Contact";
import { Footer } from "@/components/Footer";
import { ResumeModal } from "@/components/ResumeModal";

export default function PortfolioPage() {
  const resumeDialogRef = useRef<HTMLDialogElement | null>(null);

  const handleOpenResume = () => {
    const dialog = resumeDialogRef.current;
    if (dialog && typeof dialog.showModal === "function") {
      dialog.showModal();
    } else {
      window.open("/resume.html", "_blank", "noopener,noreferrer");
    }
  };

  return (
    <>
      <Navbar onOpenResume={handleOpenResume} />
      <main id="content">
        <Hero onOpenResume={handleOpenResume} />
        <About />
        <Projects />
        <Skills />
        <Experience />
        <Contact />
      </main>
      <Footer />
      <ResumeModal dialogRef={resumeDialogRef} />
    </>
  );
}
