#!/usr/bin/env python3
"""Preserve the curated global pilot's raw sources and normalized paragraphs.

This is a deliberate, networked curation step, not a routine build step. It uses
GitHub's API and refuses to overwrite an existing manifest unless --force is
supplied after a migration review. Canonical clearance is never inferred here.
"""

import base64
import hashlib
import json
import re
import subprocess
import sys
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "content" / "sources" / "global"
RAW_DIR = OUT / "raw"
LICENSE_DIR = OUT / "licenses"

SOURCES = [
    dict(id="GLB-001", repo="standardebooks/joseph-jacobs_indian-fairy-tales", file="the-lion-and-the-crane.xhtml", title="The Lion and the Crane", author="Traditional Indian tale; collected by Joseph Jacobs", region="South Asia", tradition="Indian", theme="Helping others and gratitude (suggested)", ageNote="Provisional only; animal peril, blood/prey imagery, gratitude, and Buddhist attribution require editorial age, sensitivity, and cultural review."),
    dict(id="GLB-002", repo="standardebooks/joseph-jacobs_indian-fairy-tales", file="the-broken-pot.xhtml", title="The Broken Pot", author="Traditional Indian tale; collected by Joseph Jacobs", region="South Asia", tradition="Indian", theme="Miserliness and imagination (suggested)", ageNote="Provisional only; a domestic kick, dowry/marriage assumptions, religious/caste context, and miserliness require editorial age, sensitivity, and cultural review."),
    dict(id="GLB-003", repo="standardebooks/jacob-grimm_wilhelm-grimm_household-tales_margaret-hunt", file="the-bremen-town-musicians.xhtml", title="The Bremen Town-Musicians", author="Jacob and Wilhelm Grimm; translated by Margaret Hunt", region="Europe", tradition="German", theme="Friendship and second chances (suggested)", ageNote="Provisional only; animal abandonment, threats of killing/drowning/beheading/eating, and scratching/biting/kicking require editorial age and sensitivity review."),
    dict(id="GLB-004", repo="standardebooks/james-stephens_irish-fairy-tales", file="the-enchanted-cave-of-cesh-corran.xhtml", title="The Enchanted Cave of Cesh Corran", author="James Stephens", region="Europe", tradition="Irish", theme="Courage and consequence (suggested)", ageNote="Provisional only; feuds, killing and decapitation, gendered caricature, historical wording, and length require literary, editorial age, sensitivity, and Irish cultural review."),
    dict(id="GLB-005", repo="standardebooks/a-n-afanasyev_russian-folktales_leonard-a-magnus", file="the-potter.xhtml", title="The Potter", author="A. N. Afanasyev; translated by Leonard A. Magnus", region="Europe", tradition="Russian", theme="Trickery and social hierarchy (suggested)", ageNote="Provisional only; misogynistic “evil wife” wording, greed, class humiliation, and social hierarchy require literary, editorial age, sensitivity, and Russian cultural review."),
    dict(id="GLB-006", repo="standardebooks/george-grey_polynesian-mythology", file="chapter-19.xhtml", title="The Art of Netting Learned by Kāhukura from the Fairies", author="Traditional Polynesian account; collected by George Grey", region="Polynesia / Aotearoa New Zealand", tradition="Māori / Polynesian", theme="Learning and shared knowledge (suggested)", ageNote="Provisional only; colonial-era “fairies”, spiritual representation, and a plot device based on skin color require Māori cultural, literary, editorial age, and sensitivity review."),
    dict(id="GLB-007", repo="standardebooks/frank-hamilton-cushing_zuni-folktales", file="jackrabbit-and-cottontail.xhtml", title="Jackrabbit and Cottontail", author="Traditional Zuni account; recorded and translated by Frank Hamilton Cushing", region="North America / Zuni", tradition="Zuni", theme="Neighborly differences (suggested)", languageNote="English digital edition with Zuni-language songs preserved without verified inline language markup; pronunciation and translation are unreviewed. Not a native-language edition or approved translation.", ageNote="Provisional only; Zuni-language songs, cultural attribution, and the very short format require Zuni community/cultural and literary/age review."),
    dict(id="GLB-008", repo="standardebooks/frank-hamilton-cushing_zuni-folktales", file="the-coyote-and-the-beetle.xhtml", title="The Coyote and the Beetle", author="Traditional Zuni account; recorded and translated by Frank Hamilton Cushing", region="North America / Zuni", tradition="Zuni", theme="Trickster behavior and consequences (suggested)", ageNote="Provisional only; Zuni attribution, religious exclamations, trickster deception, and threatening language require Zuni community/cultural, literary, age, and sensitivity review."),
    dict(id="GLB-009", repo="standardebooks/e-pauline-johnson_legends-of-vancouver", file="point-grey.xhtml", title="Point Grey", author="E. Pauline Johnson", region="North America / Vancouver", tradition="Coast Salish / Vancouver-region", theme="Place, memory, and belonging (suggested)", ageNote="Provisional only; colonial-era labels (“Indians”, “Paleface”), superstition framing, religious syncretism, storms and deaths require local Nation/community cultural, literary, age, and sensitivity review."),
    dict(id="GLB-010", repo="standardebooks/zitkala-sa_old-indian-legends", file="iktomi-and-the-muskrat.xhtml", title="Iktomi and the Muskrat", author="Zitkala-Šá", region="North America / Dakota", tradition="Dakota / Native American", theme="Cleverness and consequences (suggested)", ageNote="Provisional only; Dakota attribution, spiritual/cultural representation, trickery, and choking require Dakota community/cultural, literary, age, and sensitivity review."),
]


def api(repo, path):
    value = subprocess.check_output(
        ["gh", "api", f"repos/{repo}/contents/{path}", "--jq", ".content"],
        stderr=subprocess.DEVNULL,
    )
    return base64.b64decode(value)


def commit(repo):
    return subprocess.check_output(
        ["gh", "api", f"repos/{repo}/commits/master", "--jq", ".sha"],
        stderr=subprocess.DEVNULL,
    ).decode().strip()


class ParagraphParser(HTMLParser):
    """Extract visible story paragraphs while dropping titles and footnotes."""

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.stack = []
        self.paragraphs = []
        self.current = None
        self.current_skip = False
        self.in_body = False

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "body":
            # The outer <html> element is intentionally outside the story body.
            self.stack = []
            self.in_body = True
        parent_skip = any(item[1] for item in self.stack)
        epub = attrs.get("epub:type", "")
        skip = parent_skip or not self.in_body or tag in {
            "head", "h1", "h2", "h3", "h4", "h5", "h6", "hgroup", "footer", "nav", "aside",
        }
        if any(token in epub for token in ("endnotes", "noteref", "preface", "subtitle")):
            skip = True
        self.stack.append((tag, skip))
        if tag == "p" and not skip:
            self.current = []
            self.current_skip = False
        elif tag == "p":
            self.current = None
            self.current_skip = True
        if tag == "br" and self.current is not None and not self.current_skip:
            self.current.append(" ")

    def handle_startendtag(self, tag, attrs):
        self.handle_starttag(tag, attrs)
        self.handle_endtag(tag)

    def handle_endtag(self, tag):
        if tag == "p" and self.current is not None and not self.current_skip:
            value = re.sub(r"\s+", " ", "".join(self.current).replace("\u00a0", " ")).strip()
            if value:
                self.paragraphs.append(value)
            self.current = None
            self.current_skip = False
        for index in range(len(self.stack) - 1, -1, -1):
            if self.stack[index][0] == tag:
                del self.stack[index:]
                break
        if tag == "body":
            self.in_body = False

    def handle_data(self, data):
        if self.current is not None and not self.current_skip and not any(item[1] for item in self.stack):
            self.current.append(data)


def extract(raw):
    parser = ParagraphParser()
    parser.feed(raw.decode("utf-8"))
    if not parser.paragraphs:
        raise ValueError("No story paragraphs extracted")
    return parser.paragraphs


def main():
    manifest_path = OUT / "stories.json"
    if manifest_path.exists() and "--force" not in sys.argv:
        raise SystemExit("Refusing to overwrite preserved sources; review the migration and pass --force deliberately")
    RAW_DIR.mkdir(parents=True, exist_ok=True)
    LICENSE_DIR.mkdir(parents=True, exist_ok=True)
    records = []
    license_cache = {}
    commit_cache = {}
    for item in SOURCES:
        repo = item["repo"]
        if repo not in commit_cache:
            commit_cache[repo] = commit(repo)
            license_cache[repo] = api(repo, "LICENSE.md")
        sha = commit_cache[repo]
        source_path = f"src/epub/text/{item['file']}"
        raw = api(repo, source_path)
        paragraphs = extract(raw)
        raw_name = f"{repo.split('/')[1]}__{item['file']}"
        raw_relative = f"content/sources/global/raw/{raw_name}"
        (ROOT / raw_relative).write_bytes(raw)
        license_name = f"{repo.split('/')[1]}__LICENSE.md"
        license_relative = f"content/sources/global/licenses/{license_name}"
        (ROOT / license_relative).write_bytes(license_cache[repo])
        record = {
            "id": item["id"],
            "title": {"native": item["title"], "display": item["title"]},
            "author": item["author"],
            "language": item.get("language", "en"),
            "collection": "World Story Pilot",
            "region": item["region"],
            "tradition": item["tradition"],
            "theme": item["theme"],
            "ageNote": item["ageNote"] + " This is not approved age guidance.",
            "source": {
                "file": raw_relative,
                "origin": f"https://github.com/{repo}/blob/{sha}/{source_path}",
                "repository": repo,
                "commit": sha,
                "path": source_path,
                "sha256": hashlib.sha256(raw).hexdigest(),
                "licenseFile": license_relative,
                "licenseOrigin": f"https://github.com/{repo}/blob/{sha}/LICENSE.md",
                "licenseSha256": hashlib.sha256(license_cache[repo]).hexdigest(),
                "licenseNote": "Standard Ebooks states that the source text/artwork is believed to be in the United States public domain and dedicates contributors’ contributions under CC0 1.0. Other jurisdictions require separate review; this is not a clearance determination.",
            },
            "paragraphs": paragraphs,
        }
        if item.get("languageNote"):
            record["languageNote"] = item["languageNote"]
        records.append(record)
        print(item["id"], item["title"], len(paragraphs), "paragraphs", sum(len(p.split()) for p in paragraphs), "words")
    manifest = {
        "schemaVersion": "1.0.0",
        "project": "World Story Pilot",
        "note": "Ten curated digital-import previews from immutable Standard Ebooks source commits. Raw XHTML and license files are preserved with SHA-256 hashes. A general statement that stories are free is not treated as named, jurisdiction-specific clearance. Every record remains an unreviewed catalog preview; cultural, editorial, age, sensitivity, accessibility, and rights reviews are required before publication.",
        "count": len(records),
        "stories": records,
    }
    manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Wrote {manifest_path}")


if __name__ == "__main__":
    main()
