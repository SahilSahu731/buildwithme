import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { toolBySlug, tools } from "@/components/tools/registry";
import { ToolPage } from "@/components/tools/tool-page";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return tools.map((t) => ({ slug: t.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const tool = toolBySlug((await params).slug);
  return tool
    ? { title: tool.name, description: `${tool.job} ${tool.blurb}` }
    : {};
}

export default async function Page({ params }: Props) {
  const { slug } = await params;
  if (!toolBySlug(slug)) notFound();
  return <ToolPage slug={slug} />;
}
