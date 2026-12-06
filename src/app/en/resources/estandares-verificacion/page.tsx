import type { Metadata } from "next";
import { articleMetadata } from "@/lib/articles";
import { ArticleShellEn, ArticleLead, ArticleH2, CheckList, ArticleCta } from "@/components/resources/ArticleParts";

export const metadata: Metadata = articleMetadata("estandares-verificacion", "en");

export default function ArticleVerificationEn() {
  return (
    <ArticleShellEn slug="estandares-verificacion">
      <ArticleLead>
        FacultyMatch's credibility depends directly on the quality and authenticity of the profiles it hosts. That is why we have developed a rigorous, transparent and ongoing verification process that assures institutions that every instructor they find on our platform has been through a real quality filter.
      </ArticleLead>

      <ArticleH2>Principles of our verification process</ArticleH2>
      <p>
        Our verification system rests on four core principles: <strong>authenticity</strong> (the data declared is real), <strong>traceability</strong> (every verification is recorded with its date and source), <strong>proportionality</strong> (the level of verification is adapted to the type of credential) and <strong>confidentiality</strong> (the documents provided are handled with the utmost privacy).
      </p>

      <ArticleH2>Phase 1: Identity verification</ArticleH2>
      <p>
        The first step is to confirm that the person creating the profile is who they say they are. For that we ask for:
      </p>
      <CheckList
        items={[
          "An official identity document (national ID card, passport or equivalent)",
          "An active institutional email address (university or research center)",
          "An active LinkedIn or ORCID profile consistent with the CV declared",
        ]}
      />

      <ArticleH2>Phase 2: Degree verification</ArticleH2>
      <p>
        We validate each degree declared by checking official registries where available (such as the Spanish Ministry of Education's degree registry) and/or asking for a copy of the official diploma. For international doctorates, we check the databases of the issuing universities.
      </p>
      <p>
        For ANECA accreditation (the Spanish National Agency for Quality Assessment and Accreditation, which accredits university teaching staff in Spain), we check the accreditation file number directly, and it is shown prominently on the profile.
      </p>

      <ArticleH2>Phase 3: Verification of teaching experience</ArticleH2>
      <p>
        We contact the institutions listed in the teaching history to confirm the professional relationship. We accept as valid evidence: institutional reference letters, certificates of services rendered, anonymized contracts and direct references from program directors.
      </p>

      <ArticleH2>Phase 4: Editorial review</ArticleH2>
      <p>
        Before publishing any profile, our editorial team carries out a full review of all the information declared, looking for inconsistencies, conflicting data or warning signs. This step ensures that the picture the profile gives is consistent with the documented evidence.
      </p>

      <ArticleH2>Verification badges</ArticleH2>
      <p>
        Verified profiles receive specific badges showing the level of validation completed. Institutions can filter their searches by verification level, so they only reach the profiles that meet their quality standards.
      </p>

      <ArticleCta
        title="Are you an instructor and want your profile verified?"
        text="Creating your profile is free. You complete it, publish it, and our team reviews it by hand before it appears in the network."
        href="/en/signup"
        label="Create my profile"
      />
    </ArticleShellEn>
  );
}
