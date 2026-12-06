import type { Metadata } from "next";
import { articleMetadata } from "@/lib/articles";
import { ArticleShellEn, ArticleLead, ArticleH2, CheckList, ArticleCta } from "@/components/resources/ArticleParts";

export const metadata: Metadata = articleMetadata("estandares-verificacion", "en");

export default function ArticleVerificationEn() {
  return (
    <ArticleShellEn slug="estandares-verificacion">
      <ArticleLead>
        FacultyMatch's credibility depends on the quality and authenticity of the profiles it hosts. That is why a person on our team reviews every profile before it appears in the network. Here we explain what we ask for, what we check and what the <strong>Verified</strong> seal means, with no embellishment.
      </ArticleLead>

      <ArticleH2>Principles of our process</ArticleH2>
      <p>
        It rests on three ideas: <strong>human review</strong> (a person always decides, not an algorithm), <strong>traceability</strong> (every verification is recorded with its date and the person who carried it out) and <strong>transparency</strong> (if we reject a profile, we tell you why and you can correct it).
      </p>

      <ArticleH2>Step 1: An account with a confirmed email</ArticleH2>
      <p>
        When you sign up, we send you an activation link that is valid for 24 hours. Confirming it shows that you control the email address you registered with. We do not require an institutional email: you can use whichever one you prefer.
      </p>

      <ArticleH2>Step 2: A complete profile</ArticleH2>
      <p>
        To request verification, your profile must have the following:
      </p>
      <CheckList
        items={[
          "An academic headline",
          "A location",
          "Years of teaching experience",
          "Languages",
          "At least one area of expertise",
          "A document that supports your background (for example, your CV as a PDF or Word file)",
          "Your profile set to public",
        ]}
      />
      <p>
        Your professional links (LinkedIn, ORCID, Google Scholar) and, if you have one, your ANECA accreditation (from the Spanish agency that accredits university teaching staff) are optional, but they help the review.
      </p>

      <ArticleH2>Step 3: Manual review</ArticleH2>
      <p>
        A person on our team reviews the full profile: the data you have declared, the document you uploaded and the links you provided. They check that the information is <strong>consistent</strong> with itself (degrees, career, institutions, dates) and with your CV, ORCID and LinkedIn, and look for inconsistencies or warning signs.
      </p>
      <p>
        This is not the same as an external audit: <strong>the Verified seal does not guarantee</strong> the accuracy of every piece of data on the profile or the qualities of the instructor. It means that a person has reviewed the profile and found no inconsistencies.
      </p>

      <ArticleH2>Step 4: The outcome</ArticleH2>
      <CheckList
        items={[
          "If it is verified, the profile receives the Verified seal, you can download your PDF certificate and, if you have left it public, your page is published in the network. Only verified profiles appear in institutions' searches.",
          "If it is rejected, we tell you why, and you can correct the profile and submit it again.",
        ]}
      />
      <p>
        We let you know the outcome, usually within 48 to 72 hours.
      </p>

      <ArticleH2>If you change important information</ArticleH2>
      <p>
        If you edit a verified profile in any of these fields, it goes back to review and stops appearing in the network until it is verified again: name, academic level, degrees, ANECA accreditation, doctorate, institutions where you have taught, current institution, Google Scholar or ORCID. Changing your bio, photo, languages or your LinkedIn or website links does not affect the seal.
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
