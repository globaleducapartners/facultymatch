import type { Metadata } from "next";
import { articleMetadata } from "@/lib/articles";
import { ArticleShellEn, ArticleLead, ArticleH2, CheckList, ArticleCta } from "@/components/resources/ArticleParts";

export const metadata: Metadata = articleMetadata("docencia-online-microcredenciales", "en");

export default function ArticleOnlineEn() {
  return (
    <ArticleShellEn slug="docencia-online-microcredenciales">
      <ArticleLead>
        The 2020 pandemic accelerated a transformation that was already under way: the digitization of higher education. But beyond simply moving in-person classes onto video conferencing platforms, the real structural change redefining the sector is the rise of <strong>microcredentials</strong>: short, highly specialized training programs that can be verified digitally.
      </ArticleLead>

      <ArticleH2>What is a microcredential?</ArticleH2>
      <p>
        A microcredential is a certification of specific skills acquired through a short training program (generally between 15 and 150 hours). Unlike traditional university degrees, they are designed to be modular, flexible and directly tied to specific labor-market needs.
      </p>
      <p>
        The European Union has firmly backed microcredentials as a key tool for lifelong learning. The European framework for microcredentials, adopted in 2022, sets common standards that make cross-border recognition easier.
      </p>

      <ArticleH2>The instructor's role in the microcredential ecosystem</ArticleH2>
      <p>
        For academic professionals, the microcredential market is an extraordinary opportunity to extend their teaching beyond conventional university programs. Online learning platforms (Coursera, edX, LinkedIn Learning, Domestika) and universities themselves are looking for experts who can:
      </p>
      <CheckList
        items={[
          "Design short, self-paced learning paths",
          "Create audiovisual content of high pedagogical quality",
          "Assess skills objectively and at scale",
          "Certify knowledge using internationally recognized methods",
          "Keep content constantly up to date as knowledge evolves rapidly",
        ]}
      />

      <ArticleH2>Teaching methods for online environments</ArticleH2>
      <p>
        Effective online teaching calls for specific methods that go far beyond recording a class and uploading it to a platform. The most effective models combine:
      </p>
      <p>
        <strong>Project-based learning (PBL):</strong> Students work on a real project throughout the course, guided by the instructor. This model is especially effective in technical and business fields.
      </p>
      <p>
        <strong>Microlearning:</strong> Content broken into 5-10 minute lessons, designed to be consumed on the go and to maximize retention.
      </p>
      <p>
        <strong>Peer assessment:</strong> Students evaluate each other's work using rubrics designed by the instructor. It scales well and has high pedagogical value.
      </p>
      <p>
        <strong>Gamification:</strong> Adding game elements (points, badges, leaderboards) to increase engagement and persistence in learning.
      </p>

      <ArticleH2>Concrete opportunities for instructors in 2026-2027</ArticleH2>
      <p>
        The areas with the highest demand for instructors in microcredential programs right now are: applied artificial intelligence, cybersecurity, sustainability and ESG, digital transformation, leadership and team management, and financial regulation. Profiles that combine active professional experience with teaching ability are especially valued.
      </p>

      <ArticleCta
        title="Ready to take your teaching online?"
        text="FacultyMatch connects expert instructors with institutions looking for exactly your profile, in on-campus, online and hybrid formats."
        href="/en/signup"
        label="Create my profile"
      />
    </ArticleShellEn>
  );
}
