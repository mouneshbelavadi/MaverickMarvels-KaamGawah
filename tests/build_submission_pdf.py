"""Render editable 7-slide HTML deck into selectable-text PDF and verify every page."""

from __future__ import annotations

import json
import tempfile
from pathlib import Path


def build_and_verify_pdf() -> dict[str, object]:
    from playwright.sync_api import sync_playwright
    import pymupdf

    repo_root = Path(__file__).resolve().parents[1]
    html_path = repo_root / "docs" / "submission" / "kaamgawah-deck.html"
    pdf_path = repo_root / "docs" / "submission" / "kaamgawah-pitch-deck.pdf"
    render_dir = Path(tempfile.gettempdir()) / "kaamgawah-pdf-pages"
    render_dir.mkdir(parents=True, exist_ok=True)

    with sync_playwright() as p:
        browser = p.chromium.launch()
        try:
            page = browser.new_page(viewport={"width": 1280, "height": 720})
            page.goto(html_path.as_uri(), wait_until="networkidle")
            page.emulate_media(media="print")
            page.pdf(
                path=str(pdf_path),
                width="13.333in",
                height="7.5in",
                print_background=True,
                margin={"top": "0in", "right": "0in", "bottom": "0in", "left": "0in"},
                prefer_css_page_size=True,
            )
            page.close()
        finally:
            browser.close()

    doc = pymupdf.open(str(pdf_path))
    page_summaries = []
    full_text_parts = []
    try:
        assert doc.page_count == 7, f"Expected 7 slides in PDF, got {doc.page_count}"
        for idx in range(doc.page_count):
            pg = doc[idx]
            text = pg.get_text("text").strip()
            assert len(text) >= 200, f"Slide {idx + 1} extracted selectable text too short ({len(text)} chars)"
            assert "\ufffd" not in text, f"Slide {idx + 1} extracted text contains replacement glyph U+FFFD"
            assert f"Slide {idx + 1} / 7" in text, f"Slide {idx + 1} footer clipped or missing in extracted text"
            full_text_parts.append(text)
            pix = pg.get_pixmap(dpi=150)
            png_path = render_dir / f"slide_{idx + 1}.png"
            pix.save(str(png_path))
            page_summaries.append(
                {
                    "page": idx + 1,
                    "chars": len(text),
                    "first_line": text.splitlines()[0] if text else "",
                    "rendered_png": str(png_path),
                }
            )
    finally:
        doc.close()

    combined = "\n".join(full_text_parts)
    required_topics = [
        "WIEGO",
        "Cividep",
        "74M",
        "80",
        "1,440",
        "440",
        "1,733",
        "SPEECH_PROVIDER",
        "NOT RUN",
        "PENDING TEAM DETAILS",
    ]
    missing = [tok for tok in required_topics if tok not in combined]
    assert not missing, f"Missing expected tokens in extracted PDF text: {missing}"

    return {
        "pdf_path": str(pdf_path),
        "pdf_bytes": pdf_path.stat().st_size,
        "page_count": len(page_summaries),
        "pages": page_summaries,
        "required_tokens_verified": required_topics,
    }


if __name__ == "__main__":
    summary = build_and_verify_pdf()
    print(json.dumps(summary, indent=2, ensure_ascii=False))
