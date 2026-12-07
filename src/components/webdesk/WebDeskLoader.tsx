"use client";

import dynamic from "next/dynamic";

// The desk reads localStorage on first render, so it must only run in the browser.
const WebDesk = dynamic(() => import("./WebDesk"), {
  ssr: false,
  loading: () => <div className="min-h-svh bg-dark" />,
});

export default function WebDeskLoader() {
  return <WebDesk />;
}
