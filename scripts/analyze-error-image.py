#!/usr/bin/env python3
"""
analyze-error-image.py
----------------------
Uses the z-ai-web-dev-sdk Vision API (via the `z-ai vision` CLI) to perform a
detailed visual analysis of a screenshot of a monthly medical specialty
report ("Relatório mensal do mapa especialidade") Excel export that the user
reports still contains rendering errors.

The analysis focuses on the same defect checklist the user reported:
  - Black / dark backgrounds (should be green #047857)
  - Font sizes (should be Arial 12pt)
  - Row heights (should be 14.7)
  - Date formats (should be dd/mm/yyyy)
  - Logo (should be CSE, not Endiama)
  - Two-line title ("REDE NACIONAL DE SAÚDE" / "SERVIÇO DE ...")
  - Footer formatting
  - General layout / table structure

Usage:
    python3 analyze-error-image.py [--image PATH]

If --image is omitted the default error screenshot is used:
    /home/z/my-project/upload/pasted_image_1782126655024.png
"""

from __future__ import annotations

import argparse
import base64
import json
import os
import subprocess
import sys
import tempfile
from pathlib import Path

DEFAULT_IMAGE = "/home/z/my-project/upload/pasted_image_1782126655024.png"

PROMPT = """You are a meticulous QA reviewer for Excel report exports.
You are looking at a screenshot of an Excel export named
"Relatório mensal do mapa especialidade" (monthly medical specialty report).

The EXPECTED template specification is:
  * Header background color: GREEN #047857 (NOT black / dark gray #1F2937)
  * Font: Arial 12pt
  * Row height: 14.7
  * Logo: CSE (Centro de Saúde Escolar) - NOT Endiama
  * Date format: dd/mm/yyyy
  * Two-line title: "REDE NACIONAL DE SAÚDE" on line 1,
                    "SERVIÇO DE ..." on line 2
  * Properly formatted footer

Please produce an EXHAUSTIVE, structured description of what you actually see
in the screenshot. Use the following sections and answer each one with as much
detail as possible. If you cannot tell something, say so explicitly.

1. GENERAL OVERVIEW
   - Overall layout, orientation, number of visible rows/columns
   - What part of the report is visible (header? body? footer? all?)
   - Is it clearly an Excel screenshot?

2. BACKGROUND COLORS
   - Describe every distinct background color you see
   - Are any backgrounds BLACK or very dark gray? Where exactly?
   - Is there a green background? What shade (light/medium/dark)?
   - Compare with expected green #047857

3. LOGO
   - Is there a logo? Where (top-left? top-right?)
   - What does the logo depict / what text does it contain?
   - Does it say "CSE" or "Endiama" or something else?
   - Approximate size and placement

4. TITLE TEXT
   - Quote the exact title text you see
   - Is the title on one line or two lines?
   - Expected two lines: "REDE NACIONAL DE SAÚDE" / "SERVIÇO DE ..."
   - Font color, size (estimate), alignment

5. COLUMN HEADERS
   - List every column header text you can read
   - Header background color (compare to expected green #047857)
   - Header font color, bold?, size estimate
   - Header row height (tall / normal / cramped)

6. TABLE BODY
   - How many data rows are visible?
   - Row heights - are they tall, normal, or cramped? (expected 14.7)
   - Font: does it look like Arial? Size estimate vs 12pt expected
   - Any visible borders? Color of borders?
   - Alternating row colors?

7. DATE FIELDS
   - Are any dates visible? Quote them exactly as shown
   - What format do they use? (dd/mm/yyyy expected)
   - Any dates that look wrong (e.g. yyyy-mm-dd, mm-dd-yyyy, US format)?

8. FOOTER
   - Is a footer visible at the bottom?
   - What does it say?
   - Formatting (font size, color, alignment)

9. FONT SIZES
   - Estimate the body font size relative to the headers
   - Does the body look like 12pt Arial or larger / smaller?
   - Any obviously oversized or undersized text?

10. ROW HEIGHTS
   - Are rows uniform or variable?
   - Do they look tall (wasted space) or cramped (text cut off)?
   - Estimate vs expected 14.7

11. TEXT CONTENT ISSUES
   - Any spelling errors, truncated text, "###" overflow, or #VALUE! errors?
   - Any placeholder text like "undefined" or "null"?
   - Any obviously missing data?

12. OVERALL DEVIATIONS FROM EXPECTED TEMPLATE
   - List every way this screenshot DIFFERS from the expected spec
   - Rank them by severity (critical / major / minor)

13. FINAL VERDICT
   - One-paragraph summary of what is wrong and what is right.

Be very specific and quote exact text where possible. Do not speculate beyond
what is visually present."""


def run_vlm_analysis(image_path: Path, prompt: str) -> str:
    """Call the z-ai vision CLI and return the model's textual response.

    The CLI is the official entrypoint for the z-ai-web-dev-sdk VLM skill and
    handles base64-encoding / SDK initialization internally. We invoke it via
    subprocess so the analysis script itself stays pure Python.
    """
    if not image_path.exists():
        raise FileNotFoundError(f"Image not found: {image_path}")

    # Use a temp file for the JSON output of the CLI.
    with tempfile.NamedTemporaryFile(
        mode="w+", suffix=".json", delete=False
    ) as tmp:
        out_path = tmp.name

    try:
        cmd = [
            "z-ai", "vision",
            "-p", prompt,
            "-i", str(image_path),
            "-o", out_path,
        ]
        proc = subprocess.run(
            cmd,
            capture_output=True,
            text=True,
            timeout=300,
        )

        cli_stdout = proc.stdout or ""
        cli_stderr = proc.stderr or ""

        # Prefer the JSON output file (structured) if it exists.
        analysis_text = ""
        if os.path.exists(out_path) and os.path.getsize(out_path) > 0:
            try:
                with open(out_path, "r", encoding="utf-8") as f:
                    data = json.load(f)
                # The CLI writes a JSON object; pull out the most useful field.
                if isinstance(data, dict):
                    analysis_text = (
                        data.get("content")
                        or data.get("response")
                        or data.get("result")
                        or data.get("analysis")
                        or json.dumps(data, ensure_ascii=False, indent=2)
                    )
                else:
                    analysis_text = str(data)
            except json.JSONDecodeError:
                with open(out_path, "r", encoding="utf-8") as f:
                    analysis_text = f.read()

        if not analysis_text:
            analysis_text = cli_stdout.strip()

        if not analysis_text and proc.returncode != 0:
            raise RuntimeError(
                f"z-ai vision failed (exit {proc.returncode}):\n{cli_stderr}"
            )

        return analysis_text.strip(), cli_stdout, cli_stderr
    finally:
        try:
            os.unlink(out_path)
        except OSError:
            pass


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Analyze a monthly medical specialty report error screenshot "
                    "using the z-ai-web-dev-sdk VLM."
    )
    parser.add_argument(
        "--image",
        default=DEFAULT_IMAGE,
        help=f"Path to the screenshot to analyze (default: {DEFAULT_IMAGE})",
    )
    parser.add_argument(
        "--raw",
        action="store_true",
        help="Print the raw CLI stdout / stderr in addition to the analysis.",
    )
    args = parser.parse_args()

    image_path = Path(args.image).expanduser().resolve()
    print(f"[INFO] Analyzing image: {image_path}", file=sys.stderr)
    print(f"[INFO] Image size: {image_path.stat().st_size} bytes",
          file=sys.stderr)

    analysis, cli_stdout, cli_stderr = run_vlm_analysis(
        image_path, PROMPT
    )

    if args.raw:
        print("=" * 78)
        print("CLI STDOUT:")
        print(cli_stdout)
        print("CLI STDERR:")
        print(cli_stderr)
        print("=" * 78)

    print("=" * 78)
    print("VLM ANALYSIS RESULT")
    print("=" * 78)
    print(analysis)
    print("=" * 78)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
