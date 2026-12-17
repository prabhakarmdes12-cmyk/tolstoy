# Story Garden content package

- `catalog.csv`: all 104 entries (103 Tolstoy-collection tales; one separate Averenkov story), source pages, suggested themes, editorial and rights status.
- `stories.json`: full page-level raw OCR, lightly cleaned draft, author, title, references, and suggested themes. IDs distinguish repeated titles. The PDF page number is the viewer's 1-based page number; the printed pages refer to the book pages, including illustrations within a story's range.
- `all-stories.md` and `stories/`: readable draft transcripts. The Hindi OCR has word substitutions, punctuation mistakes, line-break artifacts and possible missing text. No claim of verified transcription is made. English OCR has some manual corrections but still needs a final comparison.
- `demo-retellings.json`: three new child-friendly Hindi scripts, interactive prompts and answer keys, separately labeled as editorial adaptations.

## Before publication
Tolstoy died in 1910; his original texts are generally public domain in India. However, this does not establish the rights in this Hindi translation, the 2010 edition, or its illustrations. The other book credits Yuri Averenkov and contains a 1973 English translation copyright notice. Check the rights and jurisdiction, or create independent translations/retellings from verified public-domain originals and commission original artwork. Do not publish the OCR or scans until rights and editorial review are complete.

## Implementation
Suggested content pipeline: verified source → original/cleared narration text → scene segmentation → editorial and age-suitability review → narration and captions → original illustrations → accessible interaction → publication. Some tales depict cruelty, animal deaths or despair; provide parent review for younger children. No accounts or personal data are needed for the first version.
