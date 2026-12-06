import type { Metadata } from "next";
import { articleMetadata } from "@/lib/articles";
import { ArticleShellEn, ArticleLead, ArticleH2, CheckList, ArticleCta } from "@/components/resources/ArticleParts";

export const metadata: Metadata = articleMetadata("optimiza-perfil-docente", "en");

export default function ArticleProfileEn() {
  return (
    <ArticleShellEn slug="optimiza-perfil-docente">
      <ArticleLead>
        Your FacultyMatch profile is your calling card for hundreds of universities around the world. A well-built profile can mean the difference between going unnoticed and receiving multiple collaboration requests. This guide explains how to get the most out of every section.
      </ArticleLead>

      <ArticleH2>1. Your academic headline: your first impression</ArticleH2>
      <p>
        The headline is the first thing institutions see. It should be specific, memorable and reflect your unique value proposition. Avoid generic headlines such as &ldquo;University professor&rdquo; or &ldquo;PhD in Economics&rdquo;. Instead, go for formulations like:
      </p>
      <CheckList
        italic
        items={[
          "PhD in Behavioral Finance | Expert in Neuroscience Applied to Investing",
          "AI and Machine Learning Instructor | 15 Years in the Tech Industry",
          "International Tax Law Specialist | ANECA-accredited",
        ]}
      />
      <p className="text-sm text-gray-500">
        ANECA is Spain's national agency that accredits university teaching staff. If you hold a comparable credential in your own country, mention it in the same way.
      </p>

      <ArticleH2>2. Your professional bio: your story, not your CV</ArticleH2>
      <p>
        Your bio is not a summary of your academic record; it is the account of why you are the right instructor. A good bio answers three questions: What do you know better than anyone? How did you learn it? What do you bring to students that others do not?
      </p>
      <p>
        Write enough to convey depth (at least 150 words), but avoid listing achievements without context. Institutions want to understand your academic perspective and your teaching philosophy, not just your credentials.
      </p>

      <ArticleH2>3. Areas of expertise: be specific</ArticleH2>
      <p>
        Many instructors make the mistake of ticking too many areas of expertise to widen their chances. The result is exactly the opposite: a blurry profile that does not stand out in any specific search. Choose 2 to 4 main areas where you truly have depth.
      </p>

      <ArticleH2>4. Teaching history: the evidence that convinces</ArticleH2>
      <p>
        List every institution where you have taught, with your role, the program and the dates. The more detailed and verifiable this history is, the more trust your profile builds. If you have international experience, make sure to include it: it is one of the factors institutions value most when looking for profiles for global programs.
      </p>

      <ArticleH2>5. Availability and languages: make yourself easy to find</ArticleH2>
      <p>
        State clearly which languages you can teach in and in which formats (on campus, online, hybrid). Be concrete about your availability too: &ldquo;Available for individual courses starting September 2026&rdquo; is far more useful than &ldquo;Flexible availability&rdquo;.
      </p>

      <ArticleCta
        title="Don't have your FacultyMatch profile yet?"
        text="Sign up in under 5 minutes and start receiving opportunities from verified institutions."
        href="/en/signup"
        label="Create my profile now"
      />
    </ArticleShellEn>
  );
}
