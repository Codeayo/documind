"""Document model and loaders (Markdown, plain text, PDF).

Documents may carry a tiny front-matter block so that the engine knows *when* a
source became effective. That date powers Exhibit's conflict resolution: when
two sources disagree, the newer one is flagged as the likely authority.

    ---
    title: Employee Handbook (2025 edition)
    effective: 2025-02-01
    ---
"""

from __future__ import annotations

import hashlib
import io
import re
import xml.etree.ElementTree as ET
import zipfile
from dataclasses import dataclass, field
from datetime import date
from pathlib import Path

_FRONT_MATTER_RE = re.compile(r"\A---\s*\n(?P<body>.*?)\n---\s*\n", re.S)
_INLINE_DATE_RE = re.compile(
    r"(?:effective|last updated|updated|published|date)\s*(?:date)?\s*[:\-]?\s*\**\s*(\d{4}-\d{2}-\d{2})",
    re.I,
)
SUPPORTED_SUFFIXES = (".md", ".markdown", ".txt", ".pdf", ".docx")


@dataclass
class Document:
    id: str
    title: str
    text: str
    filename: str = ""
    effective_date: str | None = None  # ISO yyyy-mm-dd
    page_offsets: list[int] = field(default_factory=list)  # PDF: char offset where each page starts
    created_at: str = ""
    collection: str = "default"
    version: int = 1

    def page_for(self, offset: int) -> int | None:
        """1-based page number containing ``offset`` (PDFs only)."""
        if not self.page_offsets:
            return None
        page = 1
        for i, start in enumerate(self.page_offsets, start=1):
            if offset >= start:
                page = i
            else:
                break
        return page


def make_doc_id(filename: str, text: str) -> str:
    digest = hashlib.sha1(text.encode("utf-8")).hexdigest()[:8]
    stem = re.sub(r"[^a-z0-9]+", "-", Path(filename).stem.lower()).strip("-") or "doc"
    return f"{stem[:40]}-{digest}"


def _valid_iso(value: str) -> str | None:
    try:
        return date.fromisoformat(value.strip()).isoformat()
    except ValueError:
        return None


def parse_front_matter(raw: str) -> tuple[dict[str, str], str]:
    m = _FRONT_MATTER_RE.match(raw)
    if not m:
        return {}, raw
    meta: dict[str, str] = {}
    for line in m.group("body").splitlines():
        if ":" in line:
            key, _, value = line.partition(":")
            meta[key.strip().lower()] = value.strip().strip("\"'")
    return meta, raw[m.end():]


def _guess_title(text: str, filename: str) -> str:
    for line in text.splitlines():
        if line.startswith("# "):
            return line[2:].strip()
    stem = Path(filename).stem.replace("-", " ").replace("_", " ").strip()
    return stem.title() or "Untitled document"


def build_document(raw: str, filename: str, *, page_offsets: list[int] | None = None) -> Document:
    raw = raw.replace("\r\n", "\n").replace("\r", "\n")
    meta, text = parse_front_matter(raw)
    text = text.strip("\n") + "\n"
    effective = _valid_iso(meta.get("effective", "") or meta.get("date", ""))
    if not effective:
        m = _INLINE_DATE_RE.search(text[:2000])
        effective = _valid_iso(m.group(1)) if m else None
    return Document(
        id=make_doc_id(filename, text),
        title=meta.get("title") or _guess_title(text, filename),
        text=text,
        filename=Path(filename).name,
        effective_date=effective,
        page_offsets=page_offsets or [],
    )


def load_pdf_bytes(data: bytes, filename: str) -> Document:
    try:
        from pypdf import PdfReader
    except ImportError as exc:  # pragma: no cover - optional dependency
        raise ValueError("PDF support requires `pip install pypdf`") from exc
    reader = PdfReader(io.BytesIO(data))
    parts: list[str] = []
    offsets: list[int] = []
    cursor = 0
    for page in reader.pages:
        page_text = (page.extract_text() or "").strip()
        offsets.append(cursor)
        parts.append(page_text)
        cursor += len(page_text) + 2  # account for the "\n\n" joiner
    text = "\n\n".join(parts)
    if not text.strip():
        raise ValueError("No extractable text found in PDF (is it a scanned image?)")
    return build_document(text, filename, page_offsets=offsets)


def load_docx_bytes(data: bytes, filename: str) -> Document:
    """Parse .docx Word documents using stdlib zipfile + XML (zero external deps)."""
    try:
        with zipfile.ZipFile(io.BytesIO(data)) as zf:
            xml_bytes = zf.read("word/document.xml")
    except (zipfile.BadZipFile, KeyError) as exc:
        raise ValueError("Invalid or corrupted DOCX archive.") from exc

    ns = {"w": "http://schemas.openxmlformats.org/wordprocessingml/2006/main"}
    try:
        root = ET.fromstring(xml_bytes)
    except ET.ParseError as exc:
        raise ValueError("Malformed XML inside DOCX document.") from exc

    lines: list[str] = []
    for para in root.findall(".//w:p", ns):
        texts = [t.text for t in para.findall(".//w:t", ns) if t.text]
        line = "".join(texts).strip()
        if not line:
            continue
        pstyle = para.find(".//w:pStyle", ns)
        style_val = (pstyle.attrib.get(f"{{{ns['w']}}}val", "") if pstyle is not None else "").lower()
        if style_val.startswith("heading1") or style_val == "title":
            lines.append(f"# {line}")
        elif style_val.startswith("heading2"):
            lines.append(f"## {line}")
        elif style_val.startswith("heading3"):
            lines.append(f"### {line}")
        else:
            lines.append(line)

    text = "\n\n".join(lines)
    if not text.strip():
        raise ValueError("No extractable text found in DOCX file.")
    return build_document(text, filename)


def load_bytes(data: bytes, filename: str, *, collection: str = "default") -> Document:
    suffix = Path(filename).suffix.lower()
    if suffix not in SUPPORTED_SUFFIXES:
        raise ValueError(f"Unsupported file type '{suffix}'. Supported: {', '.join(SUPPORTED_SUFFIXES)}")
    if suffix == ".pdf":
        doc = load_pdf_bytes(data, filename)
    elif suffix == ".docx":
        doc = load_docx_bytes(data, filename)
    else:
        try:
            raw = data.decode("utf-8")
        except UnicodeDecodeError:
            raw = data.decode("latin-1")
        doc = build_document(raw, filename)
    doc.collection = (collection or "default").strip().lower() or "default"
    return doc


def load_path(path: str | Path) -> Document:
    path = Path(path)
    return load_bytes(path.read_bytes(), path.name)
