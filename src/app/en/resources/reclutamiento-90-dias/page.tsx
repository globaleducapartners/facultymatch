import type { Metadata } from "next";
import { articleMetadata } from "@/lib/articles";
import { ArticleShellEn, ArticleLead, ArticleH2, CheckList, ArticleCta } from "@/components/resources/ArticleParts";

export const metadata: Metadata = articleMetadata("reclutamiento-90-dias", "en");

export default function ArticleRecruitmentEn() {
  return (
    <ArticleShellEn slug="reclutamiento-90-dias">
      <ArticleLead>
        Faculty recruiting at universities is, all too often, slow, unsystematic and reactive. An instructor is sought when there is an emergency, not when there is an opportunity. This guide proposes a 90-day plan to turn that process into a proactive, scalable system aligned with the institution's academic strategy.
      </ArticleLead>

      <ArticleH2>Phase 1 (Days 1-30): Assessment and planning</ArticleH2>
      <p><strong>Weeks 1-2: Audit of your current faculty</strong></p>
      <p>
        Before looking for new profiles, you need to understand what you already have. Map your current faculty, identifying: areas covered and their quality level, people at risk of leaving, specialization gaps and internationalization opportunities.
      </p>
      <p><strong>Weeks 3-4: Defining the staffing plan</strong></p>
      <p>
        Based on the assessment, draw up a staffing plan for the next 12-18 months. This plan should be aligned with the academic strategic plan and have leadership's backing. Set priorities: what is urgent versus what is important.
      </p>
      <CheckList
        items={[
          "Map each course to its ideal instructor profile",
          "Identify which profiles are hard to replace (dependency risk)",
          "Set the available budget for each profile",
          "Establish the non-negotiable selection criteria",
        ]}
      />

      <ArticleH2>Phase 2 (Days 31-60): Search and outreach</ArticleH2>
      <p><strong>Weeks 5-6: Activating search channels</strong></p>
      <p>
        With the staffing plan defined, activate several channels at once: specialized platforms (such as FacultyMatch), your current faculty's network of contacts, collaboration programs with other universities and industry professional networks.
      </p>
      <p><strong>Weeks 7-8: First contact and initial evaluation</strong></p>
      <p>
        Set up a professional first-contact protocol and an initial evaluation template that lets you compare candidates objectively. At this stage, the goal is to build a longlist of at least 3-5 candidates per position.
      </p>

      <ArticleH2>Phase 3 (Days 61-90): Selection and onboarding</ArticleH2>
      <p><strong>Weeks 9-10: Selection process</strong></p>
      <p>
        Narrow the longlist to a shortlist of 2-3 candidates through structured interviews and the teaching demonstration mentioned earlier. Involve the program coordinator and, if possible, student representatives in the evaluation.
      </p>
      <p><strong>Weeks 11-12: Closing and onboarding</strong></p>
      <p>
        Once the candidate is selected, set up a structured onboarding process that includes: an introduction to the teaching team, access to institutional materials and platforms, a pedagogical alignment session with the program coordinator, and a definition of mutual expectations.
      </p>

      <ArticleH2>Success metrics for the process</ArticleH2>
      <p>
        Measure the performance of your recruiting process with these metrics: average time from identifying the need to the instructor joining, 12-month retention rate, student satisfaction with new instructors and the number of profiles in the pipeline to cover emergencies.
      </p>

      <ArticleCta
        title="Speed up your recruiting with FacultyMatch"
        text="Access verified profiles, filter by area, language and availability, and contact the instructors you need directly."
        href="/en/signup?intent=institution"
        label="Register my institution"
      />
    </ArticleShellEn>
  );
}
