# semantic-qa-fyp/src/parser.py

import os
import json
import fitz  # PyMuPDF
from pathlib import Path
import time

def parse_pdf_to_chunks(pdf_path, output_dir, chunk_token_limit=500):
    pdf_name = Path(pdf_path).stem.replace(' ', '_')
    timestamp = int(time.time())
    output_filename = f"{pdf_name}_{timestamp}.json"
    doc = fitz.open(pdf_path)

    chunks = []
    current_heading = None
    current_content = []

    def save_chunk():
        if current_heading and current_content:
            paragraph = ' '.join(current_content).strip()
            if paragraph:
                words = paragraph.split()
                for i in range(0, len(words), chunk_token_limit):
                    chunk_text = ' '.join(words[i:i + chunk_token_limit])
                    chunks.append({
                        "heading": current_heading,
                        "content": chunk_text,
                        "source_pdf": pdf_name
                    })

    for page in doc:
        blocks = page.get_text("dict")["blocks"]
        for block in blocks:
            if "lines" not in block:
                continue
            for line in block["lines"]:
                line_text = ""
                is_bold = False
                for span in line["spans"]:
                    line_text += span["text"].strip() + " "
                    if "Bold" in span["font"] or span["flags"] == 20:
                        is_bold = True
                line_text = line_text.strip()
                if not line_text:
                    continue

                if is_bold:
                    # New bold heading detected, save previous content
                    save_chunk()
                    current_heading = line_text
                    current_content = []
                else:
                    current_content.append(line_text)

    save_chunk()

    os.makedirs(output_dir, exist_ok=True)
    output_path = os.path.join(output_dir, output_filename)
    with open(output_path, 'w', encoding='utf-8') as f:
        json.dump(chunks, f, ensure_ascii=False, indent=2)

    print(f"\u2705 {len(chunks)} bold-based chunks saved to {output_path}")

# Example usage
if __name__ == "__main__":
    parse_pdf_to_chunks("pdfs/BEHAVIORAL PSYCHOLOGY AND CONDITIONING.pdf", "chunks")
