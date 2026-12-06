import type { Metadata } from "next";
import { articleMetadata } from "@/lib/articles";
import { ArticleShellEn, ArticleLead, ArticleH2, ArticleCta } from "@/components/resources/ArticleParts";

export const metadata: Metadata = articleMetadata("taxonomia-academica", "en");

const AREAS = [
  { area: "Education", subs: "Teacher training, Higher education, Pedagogy and teaching methods, Educational technology" },
  { area: "Arts and Humanities", subs: "Languages and linguistics, History, Philosophy and ethics, Fine arts, Literature" },
  { area: "Social Sciences, Journalism and Information", subs: "Psychology, Economics, Political science, Sociology, Journalism and communication" },
  { area: "Business, Administration and Law", subs: "Business management, Marketing and sales, Finance and accounting, Human resources, Commercial and international law" },
  { area: "Natural Sciences, Mathematics and Statistics", subs: "Mathematics, Statistics, Physics, Chemistry, Biology" },
  { area: "Information and Communication Technologies", subs: "Software development, Data science and AI, Cybersecurity, Networks and telecommunications" },
  { area: "Engineering, Manufacturing and Construction", subs: "Civil, mechanical and electrical engineering, Architecture and urban planning, Renewable energy" },
  { area: "Agriculture, Veterinary and Environment", subs: "Agronomy, Veterinary science, Ecology, Environmental management and sustainability, Food" },
  { area: "Health and Social Services", subs: "Medicine, Nursing, Pharmacy, Clinical psychology, Public health and epidemiology" },
  { area: "Services", subs: "Tourism and hospitality, Sports, Security, Transport and logistics" },
];

export default function ArticleTaxonomyEn() {
  return (
    <ArticleShellEn slug="taxonomia-academica">
      <ArticleLead>
        One of the biggest challenges in matching academic talent is the lack of a common language. An instructor may describe themselves as an &ldquo;expert in finance&rdquo;, but that term covers very different realities: corporate finance, behavioral finance, capital markets, sustainable finance, and so on. Without a precise taxonomy, matching is imprecise and frustrates instructors and institutions alike.
      </ArticleLead>

      <ArticleH2>Our reference: the UNESCO ISCED classification</ArticleH2>
      <p>
        FacultyMatch uses as its base the <strong>International Standard Classification of Education (ISCED)</strong> developed by UNESCO, complemented by the accreditations of university quality agencies (ANECA and the regional agencies in Spain, and equivalent bodies in other countries).
      </p>
      <p>
        This classification organizes knowledge into broad fields, subfields and topics, allowing searches that are both wide and very specific.
      </p>

      <ArticleH2>The 10 broad fields</ArticleH2>
      <ul className="space-y-3">
        {AREAS.map((item) => (
          <li key={item.area} className="flex flex-col gap-1 bg-white rounded-xl p-4 border border-gray-100">
            <span className="font-bold text-fm-ink">{item.area}</span>
            <span className="text-sm text-gray-500">{item.subs}</span>
          </li>
        ))}
      </ul>

      <ArticleH2>The impact on matching</ArticleH2>
      <p>
        Thanks to this structured taxonomy, when an institution searches for &ldquo;a Finance instructor for the startup valuation module of the MBA program&rdquo;, the system can identify instructors who have declared a specialization in &ldquo;Corporate Finance&rdquo; + &ldquo;Entrepreneurship&rdquo; + &ldquo;Business Valuation&rdquo;, filtering the results far more precisely than a generic keyword search.
      </p>

      <ArticleCta
        title="Want your profile to appear in the right searches?"
        text="When you create your FacultyMatch profile, we help you classify your experience in our taxonomy so the right institutions find you."
        href="/en/signup"
        label="Create my profile"
      />
    </ArticleShellEn>
  );
}
