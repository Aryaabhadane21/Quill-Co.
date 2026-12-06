import csv
import io
import re
from pathlib import Path
from typing import Dict

import openpyxl
import pandas as pd

from app.config import ALLOWED_UPLOAD_EXTENSIONS, MAX_UPLOAD_BYTES, UPLOAD_STORAGE_DIR


def sanitize_filename(filename: str) -> str:
    base = Path(filename).name
    cleaned = re.sub(r"[^A-Za-z0-9._-]", "_", base)
    return cleaned or "uploaded_source.txt"


def process_uploaded_file(filename: str, content: bytes) -> Dict[str, object]:
    """
    Validate and extract text/records from .txt, .csv, or .xlsx files.
    Never claims support for PDF or image extraction.
    """
    if not filename:
        raise ValueError("Uploaded file must have a filename.")

    ext = Path(filename).suffix.lower()
    if ext not in ALLOWED_UPLOAD_EXTENSIONS:
        raise ValueError(
            f"Unsupported file format '{ext or 'unknown'}'. Accepted formats: .txt, .csv, .xlsx."
        )

    size_bytes = len(content)
    if size_bytes == 0:
        raise ValueError("Uploaded file is empty.")
    if size_bytes > MAX_UPLOAD_BYTES:
        raise ValueError(f"File exceeds maximum allowed size of {MAX_UPLOAD_BYTES // (1024 * 1024)} MB.")

    safe_name = sanitize_filename(filename)
    dest_path = (UPLOAD_STORAGE_DIR / safe_name).resolve()
    if not str(dest_path).startswith(str(UPLOAD_STORAGE_DIR.resolve())):
        raise ValueError("Invalid file path.")

    dest_path.write_bytes(content)

    extracted_summary = ""
    raw_preview = ""

    if ext == ".txt":
        try:
            text = content.decode("utf-8")
        except UnicodeDecodeError:
            text = content.decode("latin-1")
        extracted_summary = text.strip()
        raw_preview = extracted_summary[:600]

    elif ext == ".csv":
        try:
            text = content.decode("utf-8")
        except UnicodeDecodeError:
            text = content.decode("latin-1")
        reader = list(csv.reader(io.StringIO(text)))
        if not reader:
            raise ValueError("CSV file contains no rows.")
        headers = reader[0]
        rows = reader[1:]
        lines = [f"CSV Columns: {', '.join(headers)} ({len(rows)} rows)"]
        for idx, row in enumerate(rows[:30], start=1):
            paired = "; ".join(f"{h}: {v}" for h, v in zip(headers, row) if str(v).strip())
            if paired:
                lines.append(f"Row {idx}: {paired}")
        extracted_summary = "\n".join(lines)
        raw_preview = extracted_summary[:600]

    elif ext == ".xlsx":
        try:
            wb = openpyxl.load_workbook(io.BytesIO(content), read_only=True, data_only=True)
            sheet_names = wb.sheetnames
            wb.close()
            parts = []
            for sheet in sheet_names[:3]:
                df = pd.read_excel(io.BytesIO(content), sheet_name=sheet)
                if df.empty:
                    continue
                parts.append(f"Sheet '{sheet}' ({len(df)} rows, columns: {', '.join(map(str, df.columns))}):")
                for idx, row in df.head(25).iterrows():
                    vals = "; ".join(f"{col}: {row[col]}" for col in df.columns if pd.notna(row[col]))
                    if vals:
                        parts.append(f"  Row {idx + 1}: {vals}")
            if not parts:
                raise ValueError("Excel workbook contains no readable data.")
            extracted_summary = "\n".join(parts)
            raw_preview = extracted_summary[:600]
        except ValueError:
            raise
        except Exception as exc:
            raise ValueError(f"Failed to parse Excel (.xlsx) file: {exc}") from exc

    return {
        "filename": safe_name,
        "file_type": ext,
        "size_bytes": size_bytes,
        "extracted_summary": extracted_summary,
        "raw_preview": raw_preview,
    }
