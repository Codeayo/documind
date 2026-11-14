"""Structure-aware chunking.

Instead of slicing every N characters, Exhibit chunks along the document's own
structure: Markdown headings define sections, sentences are never cut in half,
and every chunk remembers its *heading path* ("Security Policy > Passwords") and
its exact character offsets so the UI can highlight the original text.
"""

from __future__ import annotations

import re
from dataclasses import dataclass, field

from .documents import Document
from .text import Span, split_sentences

_HEADING_RE = re.compile(r"^(#{1,6})\s+(.+?)\s*#*\s*$")


@dataclass
class Chunk:
    id: str
    doc_id: str
    ordinal: int
    heading: str  # "Section > Subsection"
    start: int  # absolute offsets into Document.text
    end: int
    sentences: list[Span] = field(default_factory=list)
    text: str = ""
    index_text: str = ""  # what retrievers actually see (title + heading + body)

    def preview(self, n: int = 180) -> str:
        flat = " ".join(self.text.split())
        return flat if len(flat) <= n else flat[: n - 1].rstrip() + "…"


@dataclass
class _Section:
    heading_path: list[str]
    start: int
    end: int


def _sections(text: str) -> list[_Section]:
    sections: list[_Section] = []
    stack: list[tuple[int, str]] = []
    current_start = 0
    current_path: list[str] = []
    pos = 0
    for line in text.split("\n"):
        m = _HEADING_RE.match(line)
        if m:
            if pos > current_start:
                sections.append(_Section(list(current_path), current_start, pos))
            level, title = len(m.group(1)), m.group(2).strip()
            while stack and stack[-1][0] >= level:
                stack.pop()
            stack.append((level, title))
            current_path = [t for _, t in stack]
            current_start = pos + len(line) + 1  # body starts after heading line
        pos += len(line) + 1
    if len(text) > current_start:
        sections.append(_Section(list(current_path), current_start, len(text)))
    return [s for s in sections if text[s.start : s.end].strip()]


def _word_count(text: str) -> int:
    return len(text.split())


def chunk_document(doc: Document, *, target_words: int = 110, max_words: int = 170) -> list[Chunk]:
    """Pack whole sentences into chunks, never crossing a section boundary.

    When a section must be split, consecutive chunks overlap by one sentence so a
    fact that straddles the boundary is still retrievable from either side.
    """
    chunks: list[Chunk] = []
    for section in _sections(doc.text):
        body = doc.text[section.start : section.end]
        spans = split_sentences(body, base_offset=section.start)
        if not spans:
            continue
        # The top-level "# Title" heading is redundant with the doc title.
        path = section.heading_path
        if path and path[0] == doc.title:
            path = path[1:]
        heading = " > ".join(path)

        groups: list[list[Span]] = []
        current: list[Span] = []
        words = 0
        for span in spans:
            n = _word_count(doc.text[span.start : span.end])
            if current and (words + n > max_words or words >= target_words):
                groups.append(current)
                current = [current[-1]] if words + n > max_words and len(current) > 1 else []
                words = sum(_word_count(doc.text[s.start : s.end]) for s in current)
            current.append(span)
            words += n
        if current:
            # Merge a tiny trailing group into its predecessor.
            if groups and words < target_words // 3:
                groups[-1].extend(s for s in current if s not in groups[-1])
            else:
                groups.append(current)

        for group in groups:
            start, end = group[0].start, group[-1].end
            text = doc.text[start:end]
            ordinal = len(chunks)
            prefix = f"{doc.title} — {heading}" if heading else doc.title
            chunks.append(
                Chunk(
                    id=f"{doc.id}#{ordinal}",
                    doc_id=doc.id,
                    ordinal=ordinal,
                    heading=heading,
                    start=start,
                    end=end,
                    sentences=list(group),
                    text=text,
                    index_text=f"{prefix}\n{text}",
                )
            )
    return chunks
