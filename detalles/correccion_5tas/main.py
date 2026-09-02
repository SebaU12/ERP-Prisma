from __future__ import annotations

import csv
import json
from datetime import datetime
from pathlib import Path
from typing import Any, cast

from openpyxl import load_workbook
from openpyxl.worksheet.worksheet import Worksheet


YEAR = 2026
OUTPUT_MONTHS = [
    ("ENERO", 1),
    ("FEBRERO", 2),
    ("MARZO", 3),
    ("ABRIL", 4),
    ("MAYO", 5),
    ("JUNIO", 6),
]

REQUIRED_COLUMNS = [
    "DNI",
    "TRABAJADORES",
    "FECHA DE INGRESO",
    "CARGO",
    *(month for month, _ in OUTPUT_MONTHS),
    "Total",
]


def normalize_header(value: Any) -> str:
    if value is None:
        return ""
    return str(value).strip()


def normalize_number(value: Any) -> float:
    if value in (None, ""):
        return 0.0
    return round(float(value), 2)


def normalize_dni(value: Any) -> str:
    if value in (None, ""):
        return ""

    digits_only = "".join(character for character in str(value).strip() if character.isdigit())
    if not digits_only:
        return ""

    if len(digits_only) == 7:
        return f"0{digits_only}"

    if len(digits_only) == 9 and digits_only.startswith("0"):
        return digits_only[1:]

    return digits_only


def normalize_date(value: Any) -> str:
    if value in (None, ""):
        return ""
    if isinstance(value, datetime):
        return value.strftime("%d/%m/%Y")
    return str(value).strip()


def find_header_row(worksheet: Worksheet) -> int:
    required_base_headers = {"DNI", "TRABAJADORES", "FECHA DE INGRESO", "CARGO"}
    for row_idx, row in enumerate(worksheet.iter_rows(values_only=True), start=1):
        headers = {normalize_header(cell) for cell in row if cell is not None}
        if required_base_headers.issubset(headers):
            return row_idx
    raise ValueError("No se encontro la fila de encabezados en el Excel.")


def build_header_map(worksheet: Worksheet, header_row: int) -> dict[str, int]:
    header_map: dict[str, int] = {}
    for col_idx, cell in enumerate(worksheet[header_row], start=1):
        header = normalize_header(cell.value)
        if header:
            header_map[header] = col_idx

    missing = [column for column in REQUIRED_COLUMNS if column not in header_map]
    if missing:
        missing_text = ", ".join(missing)
        raise ValueError(f"Faltan columnas requeridas: {missing_text}")

    return header_map


def read_excel_discount_data(file_path: str | Path, sheet_name: str | None = None) -> dict[str, dict[str, Any]]:
    workbook = load_workbook(filename=file_path, data_only=True)
    worksheet = cast(Worksheet, workbook[sheet_name] if sheet_name else workbook.active)

    header_row = find_header_row(worksheet)
    header_map = build_header_map(worksheet, header_row)

    records: dict[str, dict[str, Any]] = {}

    for row_idx in range(header_row + 1, worksheet.max_row + 1):
        dni_raw = worksheet.cell(row=row_idx, column=header_map["DNI"]).value
        worker_raw = worksheet.cell(row=row_idx, column=header_map["TRABAJADORES"]).value

        if dni_raw in (None, "") and worker_raw in (None, ""):
            continue

        dni = normalize_dni(dni_raw)
        if not dni:
            continue

        record: dict[str, Any] = {
            "DNI": dni,
            "TRABAJADORES": str(worker_raw).strip() if worker_raw is not None else "",
            "FECHA DE INGRESO": normalize_date(
                worksheet.cell(row=row_idx, column=header_map["FECHA DE INGRESO"]).value
            ),
            "CARGO": str(worksheet.cell(row=row_idx, column=header_map["CARGO"]).value or "").strip(),
            "Total": normalize_number(worksheet.cell(row=row_idx, column=header_map["Total"]).value),
        }

        for month_name, _ in OUTPUT_MONTHS:
            record[month_name] = normalize_number(worksheet.cell(row=row_idx, column=header_map[month_name]).value)

        records[dni] = record

    return records


def build_prisma_rows(records_by_dni: dict[str, dict[str, Any]], year: int = YEAR) -> list[dict[str, Any]]:
    prisma_rows: list[dict[str, Any]] = []

    for dni, record in records_by_dni.items():
        for month_name, month_number in OUTPUT_MONTHS:
            prisma_rows.append(
                {
                    "dni": dni,
                    "mes": month_number,
                    "anio": year,
                    "quinta_categoria": record[month_name],
                    "trabajador": record["TRABAJADORES"],
                    "fecha_ingreso": record["FECHA DE INGRESO"],
                    "cargo": record["CARGO"],
                }
            )

    return prisma_rows


def write_json(output_path: Path, payload: Any) -> None:
    output_path.write_text(json.dumps(payload, indent=2, ensure_ascii=True), encoding="utf-8")


def write_csv(output_path: Path, rows: list[dict[str, Any]]) -> None:
    fieldnames = ["dni", "mes", "anio", "quinta_categoria", "trabajador", "fecha_ingreso", "cargo"]
    with output_path.open("w", newline="", encoding="utf-8") as csv_file:
        writer = csv.DictWriter(csv_file, fieldnames=fieldnames)
        writer.writeheader()
        writer.writerows(rows)


def export_files(excel_path: Path, year: int = YEAR) -> tuple[Path, Path, Path]:
    records_by_dni = read_excel_discount_data(excel_path)
    prisma_rows = build_prisma_rows(records_by_dni, year=year)

    output_dir = excel_path.parent
    records_output = output_dir / "quinta_2026_resumen.json"
    prisma_json_output = output_dir / "quinta_2026_prisma_import.json"
    prisma_csv_output = output_dir / "quinta_2026_prisma_import.csv"

    write_json(records_output, records_by_dni)
    write_json(prisma_json_output, prisma_rows)
    write_csv(prisma_csv_output, prisma_rows)

    return records_output, prisma_json_output, prisma_csv_output


if __name__ == "__main__":
    excel_path = Path(__file__).with_name("descuentos_5ta.xlsx")
    summary_path, prisma_json_path, prisma_csv_path = export_files(excel_path, year=YEAR)
    print(f"Resumen generado en: {summary_path}")
    print(f"Import JSON generado en: {prisma_json_path}")
    print(f"Import CSV generado en: {prisma_csv_path}")
