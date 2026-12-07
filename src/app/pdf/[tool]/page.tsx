import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import PdfHome from "@/components/pdf/PdfHome";
import { getTool, TOOLS } from "@/lib/pdf/tools";

type Props = { params: Promise<{ tool: string }> };

export function generateStaticParams() {
  return TOOLS.map((tool) => ({ tool: tool.id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { tool: id } = await params;
  const tool = getTool(id);
  if (!tool) return {};
  return {
    title: `${tool.title} – Free Online | LitePDF`,
    description: tool.description,
  };
}

async function ToolRouteReady() {
  await connection();
  return null;
}

export default function PdfToolPage() {
  return (
    <>
      <Suspense fallback={null}>
        <ToolRouteReady />
      </Suspense>
      <PdfHome />
    </>
  );
}
