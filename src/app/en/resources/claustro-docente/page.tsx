import type { Metadata } from "next";
import { articleMetadata } from "@/lib/articles";
import { ArticleShellEn, ArticleLead, ArticleH2, CheckList, ArticleCta } from "@/components/resources/ArticleParts";

export const metadata: Metadata = articleMetadata("claustro-docente", "en");

export default function ArticleFacultyEn() {
  return (
    <ArticleShellEn slug="claustro-docente">
      <ArticleLead>
        Faculty is the heart of any university. Building it is not just a matter of collecting academic degrees; it means creating a diverse, committed body of knowledge that fits the institution's educational mission. In a context of global education and growing internationalization, that takes a clear strategy and the right tools.
      </ArticleLead>

      <ArticleH2>1. Define the academic profile you need first</ArticleH2>
      <p>
        Before launching any search, the academic leadership team needs to define precisely what kind of profiles each program requires. That means identifying:
      </p>
      <CheckList
        items={[
          "The priority areas of expertise according to the curriculum",
          "The desired balance between research-oriented faculty and practicing professionals",
          "The languages of instruction needed for international programs",
          "The availability required (on campus, online, hybrid)",
          "The teaching level (undergraduate, master's, doctoral, executive education)",
        ]}
      />

      <ArticleH2>2. Diversify your sourcing channels</ArticleH2>
      <p>
        Many institutions make the mistake of always turning to the same channels: direct contacts, their own alumni or postings on generic job boards. Those methods have value, but they greatly limit the range of profiles available. A high-impact strategy combines:
      </p>
      <p>
        <strong>Platforms specialized in academic talent</strong>, such as FacultyMatch, let you search by area of expertise, language, availability and type of accreditation. This drastically cuts the time it takes to identify suitable candidates and ensures the profiles have been verified beforehand.
      </p>
      <p>
        <strong>International research networks</strong> such as ResearchGate, Academia.edu or the networks of research groups at leading universities are excellent sources of talent with a proven publication record.
      </p>
      <p>
        <strong>Exchange programs</strong> with other universities, especially under Erasmus+ (the European Union's exchange program) or Latin American university networks such as CINDA, make it easier to bring in international instructors on a temporary or permanent basis.
      </p>

      <ArticleH2>3. The selection process should value real teaching experience</ArticleH2>
      <p>
        A frequent mistake is to put too much weight on a research record over teaching ability. In programs oriented to professional practice (such as MBAs, executive master's programs or technical programs), industry experience combined with the ability to convey knowledge is far more valuable than a long list of publications in indexed journals.
      </p>
      <p>
        The selection process should always include a <strong>practical class or teaching demonstration</strong> in front of an evaluation committee. It lets you judge clarity of delivery, the ability to engage students and real command of the content.
      </p>

      <ArticleH2>4. Retention: beyond the contract</ArticleH2>
      <p>
        Landing the right talent is only the first step. Keeping it is just as hard, if not harder. Top instructors have many options and will choose to work with the institutions that offer them:
      </p>
      <CheckList
        items={[
          "Competitive, transparent compensation",
          "Academic freedom and room to develop their own methods",
          "A place in research or knowledge-transfer projects",
          "Public recognition of their work (ratings, institutional publications, references)",
          "Flexibility in teaching format and schedule",
        ]}
      />

      <ArticleH2>5. Ongoing evaluation of the faculty</ArticleH2>
      <p>
        A high-impact faculty is not a static structure. It should be reviewed regularly to keep pace with the changing needs of the job market and the student body. Put in place satisfaction surveys, two-way feedback sessions and continuous improvement processes that involve both instructors and the leadership team.
      </p>
      <p>
        Evaluation should not be only top-down (from leadership to instructor) but also bottom-up and among peers. The best faculties are active academic communities, not just lists of hired instructors.
      </p>

      <ArticleCta
        title="Want access to verified faculty profiles?"
        text="FacultyMatch gives you a structured repository of international academic talent, ready to join your institution."
        href="/en/signup?intent=institution"
        label="Register my institution"
      />
    </ArticleShellEn>
  );
}
