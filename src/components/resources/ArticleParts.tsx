import Link from "next/link";
import { ArrowLeft, CheckCircle2 } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { ArticleHeader } from "@/components/resources/ArticleHeader";

/** Marco de un artículo en inglés: barra de navegación, cabecera común y cuerpo con estilo prose. */
export function ArticleShellEn({ slug, children }: { slug: string; children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      <Navbar />
      <main className="max-w-3xl mx-auto px-6 py-16">
        <ArticleHeader slug={slug} locale="en" />
        <div className="prose prose-lg max-w-none space-y-8 text-gray-700">{children}</div>
      </main>
    </div>
  );
}

export function ArticleLead({ children }: { children: React.ReactNode }) {
  return <p className="text-lg font-medium leading-relaxed">{children}</p>;
}

export function ArticleH2({ children }: { children: React.ReactNode }) {
  return <h2 className="text-2xl font-extrabold text-fm-ink mt-10">{children}</h2>;
}

export function CheckList({ items, italic }: { items: string[]; italic?: boolean }) {
  return (
    <ul className="space-y-2">
      {items.map((item, i) => (
        <li key={i} className="flex items-start gap-2">
          <CheckCircle2 size={18} className="text-fm-blue flex-shrink-0 mt-0.5" />
          <span className={italic ? "italic" : undefined}>{item}</span>
        </li>
      ))}
    </ul>
  );
}

export function ArticleCta({ title, text, href, label }: { title: string; text: string; href: string; label: string }) {
  return (
    <div className="bg-blue-50 border border-blue-100 rounded-2xl p-6 mt-10">
      <p className="font-bold text-fm-ink text-lg mb-2">{title}</p>
      <p className="text-gray-600 mb-4">{text}</p>
      <Link href={href} className="inline-flex items-center gap-2 bg-fm-blue text-white font-bold px-6 py-3 rounded-xl hover:bg-blue-700 transition-colors">
        {label} <ArrowLeft size={16} className="rotate-180" />
      </Link>
    </div>
  );
}
