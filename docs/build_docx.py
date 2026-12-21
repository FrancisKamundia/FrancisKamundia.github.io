#!/usr/bin/env python3
"""Rebuildable Markdown -> .docx converter for the Bora PRD and build plan.

Usage:
    python3 docs/build_docx.py            # build PRD.docx and BUILD_PLAN.docx
    python3 docs/build_docx.py DOC.md ... # build specific files

Produces a Word document beside each input (same basename, .docx). Handles the
subset of Markdown used in docs/: ATX headings, paragraphs, blockquotes, bullet
and ordered lists, pipe tables (with inferred column widths that survive Word),
horizontal rules, and inline **bold**, *italic*, `code` and [links](url).
Requires python-docx (>= 1.x).
"""
from __future__ import annotations

import datetime
import html
import re
import sys
from pathlib import Path

from docx import Document
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.opc.constants import RELATIONSHIP_TYPE as RT
from docx.shared import Emu, Inches, Pt, RGBColor

HERE = Path(__file__).resolve().parent
DEFAULTS = [HERE / "PRD.md", HERE / "BUILD_PLAN.md"]

HEADING_RE = re.compile(r"^(#{1,6})\s+(.*)$")
BULLET_RE = re.compile(r"^(\s*)[-*]\s+(.*)$")
ORDERED_RE = re.compile(r"^(\s*)(\d+)\.\s+(.*)$")
RULE_RE = re.compile(r"^\s*(-{3,}|\*{3,}|_{3,})\s*$")
LINK_RE = re.compile(r"\[([^\]]*)\]\(([^)]*)\)")
INLINE_RE = re.compile(
    r"(`[^`]*`)"            # code
    r"|(\[[^\]]*\]\([^)]*\))"  # link
    r"|(\*\*[^*]+\*\*)"      # bold
    r"|(\*[^*]+\*)"          # italic
)

CODE_FONT = "Consolas"
CODE_COLOR = RGBColor(0x1F, 0x29, 0x37)
LINE_COLOR = "D9D9D9"
HEADER_FILL = "E6F2EC"
LINK_COLOR = "1155CC"


def _add_run(paragraph, text, *, bold=False, italic=False, code=False, color=None):
    run = paragraph.add_run(text)
    if bold:
        run.bold = True
    if italic:
        run.italic = True
    if code:
        run.font.name = CODE_FONT
        # apply to all scripts for Word
        rpr = run._element.get_or_add_rPr()
        rfonts = rpr.find(qn("w:rFonts"))
        if rfonts is None:
            rfonts = OxmlElement("w:rFonts")
            rpr.append(rfonts)
        for attr in ("w:ascii", "w:hAnsi", "w:cs"):
            rfonts.set(qn(attr), CODE_FONT)
        run.font.size = Pt(9.5)
        run.font.color.rgb = CODE_COLOR
    elif color is not None:
        run.font.color.rgb = color
    return run


def _add_hyperlink(paragraph, url, text):
    r_id = paragraph.part.relate_to(url, RT.HYPERLINK, is_external=True)
    hyperlink = OxmlElement("w:hyperlink")
    hyperlink.set(qn("r:id"), r_id)
    run = OxmlElement("w:r")
    rpr = OxmlElement("w:rPr")
    color = OxmlElement("w:color")
    color.set(qn("w:val"), LINK_COLOR)
    rpr.append(color)
    underline = OxmlElement("w:u")
    underline.set(qn("w:val"), "single")
    rpr.append(underline)
    run.append(rpr)
    t = OxmlElement("w:t")
    t.set(qn("xml:space"), "preserve")
    t.text = text
    run.append(t)
    hyperlink.append(run)
    paragraph._p.append(hyperlink)


def add_inline(paragraph, text):
    """Render inline Markdown into runs on an existing paragraph."""
    text = html.unescape(text)
    pos = 0
    for match in INLINE_RE.finditer(text):
        if match.start() > pos:
            _add_run(paragraph, text[pos:match.start()])
        token = match.group(0)
        if match.group(1):  # code
            _add_run(paragraph, token[1:-1], code=True)
        elif match.group(2):  # link
            label, url = LINK_RE.match(token).groups()
            label = label.replace("`", "") or url
            if url.startswith(("http://", "https://")):
                _add_hyperlink(paragraph, url, label)
            else:
                _add_run(paragraph, label, color=RGBColor(0x0B, 0x5F, 0x43))
        elif match.group(3):  # bold
            _add_run(paragraph, token[2:-2], bold=True)
        elif match.group(4):  # italic
            _add_run(paragraph, token[1:-1], italic=True)
        pos = match.end()
    if pos < len(text):
        _add_run(paragraph, text[pos:])


def _shade(cell, fill):
    tc_pr = cell._tc.get_or_add_tcPr()
    shd = OxmlElement("w:shd")
    shd.set(qn("w:val"), "clear")
    shd.set(qn("w:color"), "auto")
    shd.set(qn("w:fill"), fill)
    tc_pr.append(shd)


def _row_flag(row, tag):
    tr_pr = row._tr.get_or_add_trPr()
    el = OxmlElement(tag)
    el.set(qn("w:val"), "true")
    tr_pr.append(el)


def _rule(paragraph):
    p_pr = paragraph._p.get_or_add_pPr()
    pbdr = OxmlElement("w:pBdr")
    bottom = OxmlElement("w:bottom")
    bottom.set(qn("w:val"), "single")
    bottom.set(qn("w:sz"), "6")
    bottom.set(qn("w:space"), "1")
    bottom.set(qn("w:color"), LINE_COLOR)
    pbdr.append(bottom)
    p_pr.append(pbdr)


def _parse_table(block):
    rows = []
    for line in block:
        cells = [c.strip() for c in line.strip().strip("|").split("|")]
        rows.append(cells)
    # drop the markdown separator row (| --- | :--: |)
    def is_sep(cells):
        return bool(cells) and all(re.fullmatch(r":?-{2,}:?", c or "") for c in cells)
    if len(rows) >= 2 and is_sep(rows[1]):
        header, body = rows[0], rows[2:]
    else:
        header, body = rows[0], rows[1:]
    # pad to equal column count
    ncols = max(len(r) for r in rows)
    pad = lambda r: r + [""] * (ncols - len(r))
    return pad(header), [pad(r) for r in body], ncols


def render_table(doc, block):
    header, body, ncols = _parse_table(block)
    table = doc.add_table(rows=1 + len(body), cols=ncols)
    table.style = "Table Grid"
    table.alignment = WD_TABLE_ALIGNMENT.CENTER

    # fixed layout + 100% width so Word keeps our column widths
    tbl_pr = table._tbl.tblPr
    layout = OxmlElement("w:tblLayout")
    layout.set(qn("w:type"), "fixed")
    tbl_pr.append(layout)
    tbl_w = OxmlElement("w:tblW")
    tbl_w.set(qn("w:w"), "5000")
    tbl_w.set(qn("w:type"), "pct")
    tbl_pr.append(tbl_w)

    # infer relative column widths from longest cell per column
    def weight(col):
        longest = max(len(header[col]), *(len(r[col]) for r in body)) if body else len(header[col])
        return max(6, min(longest, 60))
    weights = [weight(i) for i in range(ncols)]
    total = sum(weights)
    section = doc.sections[0]
    usable = section.page_width - section.left_margin - section.right_margin
    widths = [Emu(int(usable * w / total)) for w in weights]

    for i, w in enumerate(widths):
        table.columns[i].width = w

    # header
    hdr_cells = table.rows[0].cells
    for i, text in enumerate(header):
        cell = hdr_cells[i]
        cell.width = widths[i]
        p = cell.paragraphs[0]
        p.paragraph_format.space_after = Pt(2)
        add_inline(p, text)
        for run in p.runs:
            run.bold = True
            run.font.size = Pt(9)
        _shade(cell, HEADER_FILL)
    _row_flag(table.rows[0], "w:tblHeader")
    _row_flag(table.rows[0], "w:cantSplit")

    for r_idx, row in enumerate(body, start=1):
        cells = table.rows[r_idx].cells
        _row_flag(table.rows[r_idx], "w:cantSplit")
        for i, text in enumerate(row):
            cell = cells[i]
            cell.width = widths[i]
            p = cell.paragraphs[0]
            p.paragraph_format.space_after = Pt(2)
            add_inline(p, text)
            for run in p.runs:
                if run.font.size is None:
                    run.font.size = Pt(9)
    return table


def render(block_lines, doc):
    """Render a group of non-blank lines that forms one block."""
    first = block_lines[0]
    heading = HEADING_RE.match(first)
    if heading:
        level = min(len(heading.group(1)), 4)
        doc.add_heading(heading.group(2).strip(), level=level)
        return
    if RULE_RE.match(first):
        p = doc.add_paragraph()
        _rule(p)
        return
    if first.lstrip().startswith(">"):
        text = " ".join(l.lstrip()[1:].strip() if l.lstrip().startswith(">") else l.strip()
                        for l in block_lines)
        p = doc.add_paragraph()
        p.paragraph_format.left_indent = Inches(0.3)
        add_inline(p, text)
        for run in p.runs:
            run.italic = True
            run.font.color.rgb = RGBColor(0x55, 0x55, 0x55)
        return
    # list (bullet or ordered) — only if the first line is a list item
    if BULLET_RE.match(first) or ORDERED_RE.match(first):
        items = []
        for line in block_lines:
            b = BULLET_RE.match(line)
            o = ORDERED_RE.match(line)
            if b:
                indent = len(b.group(1).replace("\t", "  "))
                items.append({"kind": "bullet", "level": min(indent // 2, 2),
                              "text": b.group(2).strip()})
            elif o:
                items.append({"kind": "ordered", "num": o.group(2),
                              "text": o.group(3).strip()})
            elif items:
                items[-1]["text"] += " " + line.strip()
        for it in items:
            if it["kind"] == "bullet":
                style = "List Bullet" if it["level"] == 0 else f"List Bullet {it['level'] + 1}"
                p = doc.add_paragraph(style=style)
                add_inline(p, it["text"])
            else:
                p = doc.add_paragraph()
                p.paragraph_format.left_indent = Inches(0.25)
                _add_run(p, f"{it['num']}. ")
                add_inline(p, it["text"])
        return
    # table
    if first.lstrip().startswith("|"):
        render_table(doc, [l for l in block_lines if l.lstrip().startswith("|")])
        return
    # paragraph
    p = doc.add_paragraph()
    add_inline(p, " ".join(l.strip() for l in block_lines))


def _starts_block(line):
    s = line.strip()
    if not s:
        return False
    return bool(
        HEADING_RE.match(line)
        or RULE_RE.match(line)
        or s.startswith("|")
        or s.startswith(">")
        or BULLET_RE.match(line)
        or ORDERED_RE.match(line)
    )


def split_blocks(lines):
    """Group lines into blocks, splitting on type changes (not just blank lines).

    A heading, rule, table or blockquote starts a new block even when it sits
    directly beneath another block with no blank line between them.
    """
    blocks, i, n = [], 0, len(lines)
    while i < n:
        line = lines[i]
        s = line.strip()
        if s == "":
            i += 1
            continue
        if HEADING_RE.match(line) or RULE_RE.match(line):
            blocks.append([line])
            i += 1
            continue
        if s.startswith("|"):
            block = []
            while i < n and lines[i].strip().startswith("|"):
                block.append(lines[i].rstrip("\n"))
                i += 1
            blocks.append(block)
            continue
        if s.startswith(">"):
            block = []
            while i < n and lines[i].strip().startswith(">"):
                block.append(lines[i].rstrip("\n"))
                i += 1
            blocks.append(block)
            continue
        if BULLET_RE.match(line) or ORDERED_RE.match(line):
            block = []
            while i < n:
                cur = lines[i]
                if cur.strip() == "":
                    break
                if BULLET_RE.match(cur) or ORDERED_RE.match(cur):
                    block.append(cur.rstrip("\n"))
                    i += 1
                    continue
                if not _starts_block(cur):
                    block.append(cur.rstrip("\n"))
                    i += 1
                    continue
                break
            blocks.append(block)
            continue
        block = []
        while i < n and lines[i].strip() != "" and not _starts_block(lines[i]):
            block.append(lines[i].rstrip("\n"))
            i += 1
        blocks.append(block or [line])
        if not block:
            i += 1
    return blocks


def convert(md_path: Path) -> Path:
    text = md_path.read_text(encoding="utf-8")
    doc = Document()

    normal = doc.styles["Normal"]
    normal.font.name = "Calibri"
    normal.font.size = Pt(11)

    section = doc.sections[0]
    section.left_margin = Inches(0.9)
    section.right_margin = Inches(0.9)
    section.top_margin = Inches(0.85)
    section.bottom_margin = Inches(0.85)

    for block in split_blocks(text.splitlines()):
        render(block, doc)

    cp = doc.core_properties
    cp.title = md_path.stem
    cp.author = "Bora"
    cp.comments = "Generated from " + md_path.name
    cp.created = datetime.datetime(2026, 12, 8)

    out = md_path.with_suffix(".docx")
    doc.save(out)
    return out


def main(argv):
    targets = [Path(a) for a in argv[1:]] or DEFAULTS
    for md in targets:
        if not md.exists():
            print(f"skip (missing): {md}")
            continue
        out = convert(md)
        print(f"wrote {out}  ({out.stat().st_size} bytes)")


if __name__ == "__main__":
    main(sys.argv)
