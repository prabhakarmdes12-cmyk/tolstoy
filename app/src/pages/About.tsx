export function About() {
  return (
    <section className="section">
      <div className="shell prose">
        <span className="eyebrow">About the project</span>
        <h1 style={{fontSize:"clamp(1.8rem,4vw,2.8rem)"}}>A careful digital library</h1>
        <p>Story Garden is a children’s reading project based on a collection of Leo Tolstoy tales. The goal is a beautiful, honest, accessible library: stories are prepared for children with editorial care, and the site is transparent about what is ready and what is not.</p>

        <h2>What is in this build</h2>
        <ul>
          <li><strong>104 cataloged entries</strong> imported from the supplied manuscript/catalog sources (103 Hindi Tolstoy-collection tales, 1 English Averenkov story clearly labeled).</li>
          <li><strong>Searchable library</strong> by title, language, and theme.</li>
          <li><strong>3 demo experiences</strong> (TOL-027, TOL-034, TOL-076) using supplied editorial demo scripts with scene reading, a question, and a small activity.</li>
          <li><strong>Per-story status</strong> for editorial review, rights, audio, and illustrations.</li>
        </ul>

        <h2>Content integrity</h2>
        <p>Raw OCR text is <strong>not</strong> treated as approved publication content. OCR drafts may contain substitutions, punctuation errors, line-break artifacts, or missing text. Approved/published states are only used when editorial and rights checks are complete.</p>

        <h2>Rights and attribution (human review required)</h2>
        <div className="notice notice-warn">
          <p><strong>Not legal advice.</strong> Leo Tolstoy died in 1910; original texts are generally public domain. However, this project does <em>not</em> establish rights for this Hindi translation, the 2010 edition, illustrations, or the English translation with a 1973 copyright notice. Do not publish scans/OCR/illustrations until rights and jurisdiction are reviewed, or replace with independently created/cleared materials.</p>
        </div>

        <h2>Sensitive content</h2>
        <p>Some tales may depict cruelty, animal deaths, or despair. Parent/teacher review is recommended for younger children. Age guidance is a starting point, not a final suitability rating.</p>

        <h2>Privacy and accessibility</h2>
        <p>No accounts or personal data are required in this version. The interface uses large text, keyboard-focus styles, semantic labels, and works on mobile screens. Audio and illustrations are shown as unavailable until real, cleared media exists.</p>
      </div>
    </section>
  );
}
