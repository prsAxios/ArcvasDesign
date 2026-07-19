"use client";

import dynamic from "next/dynamic";

// Fabric.js and pdf.js both touch browser-only globals (DOMMatrix, canvas,
// etc.) at module-evaluation time, which crashes Next.js's server-side
// prerender. Loading the whole editor as an ssr:false dynamic import keeps
// those modules out of the server bundle entirely.
const HomeClient = dynamic(() => import("@/components/HomeClient"), {
  ssr: false,
});

export default function Page() {
  return <HomeClient />;
}
