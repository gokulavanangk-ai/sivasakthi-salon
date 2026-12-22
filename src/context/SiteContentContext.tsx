"use client";
import { createContext, useContext, type ReactNode } from "react";
import { defaultContent, type SiteContent } from "@/data/content";
const SiteContentContext = createContext<SiteContent>(defaultContent);
export function SiteContentProvider({
  children,
  initialContent = defaultContent,
}: {
  children: ReactNode;
  initialContent?: SiteContent;
}) {
  return (
    <SiteContentContext.Provider value={initialContent}>
      {children}
    </SiteContentContext.Provider>
  );
}
export function useSiteContent() {
  return useContext(SiteContentContext);
}
