import type { Metadata } from "next";
import WebDeskLoader from "@/components/webdesk/WebDeskLoader";

export const metadata: Metadata = {
  title: "WebDesk – Your personal web desktop",
  description:
    "A simple desktop in your browser: pin your favourite sites as icons, keep a todo list and notes. Everything is saved locally on your device.",
};

export default function WebDeskPage() {
  return <WebDeskLoader />;
}
