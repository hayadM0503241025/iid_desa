from __future__ import annotations

import json
import shutil
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import numpy as np
import pandas as pd


ROOT_DIR = Path(__file__).resolve().parents[1]
PROJECT_DIR = ROOT_DIR.parent
SOURCE_DIR = PROJECT_DIR / "hasil_indeks_digital_uji2"
ASSET_SOURCE_DIR = PROJECT_DIR / "assets"
DATA_DIR = ROOT_DIR / "data"
ASSET_TARGET_DIR = ROOT_DIR / "assets"

CSV_FILES_TO_COPY = (
    "analisis_determinasi_dimensi.csv",
    "analisis_determinasi_variabel.csv",
    "analisis_sensitivitas_oat.csv",
    "analisis_shapley_variabel.csv",
    "indeks_desa.csv",
    "penjelasan_variabel.csv",
    "ringkasan_pengolahan.csv",
    "ringkasan_ketimpangan.csv",
    "sebaran_iid_rt_desa.csv",
    "sebaran_warga_iid_rt.csv",
)

ASSET_FILES_TO_COPY = (
    "logo-banner2.png",
    "header.jpg",
)

ADVANCED_WORKBOOK_CANDIDATES = (
    SOURCE_DIR / "hasil_olahdata_analisis_lanjutan_update.xlsx",
    SOURCE_DIR / "hasil_olahdata.xlsx",
)

DIMENSION_LABELS = {
    "dimensi_A": "Akses perangkat",
    "dimensi_B": "Konektivitas internet",
    "dimensi_C": "Kapasitas manusia",
    "dimensi_D": "Penggunaan digital",
    "dimensi_E": "Lingkungan sosial",
}

IKD_QUARTILE_ORDER = ["Q1", "Q2", "Q3", "Q4"]
IKD_QUARTILE_LABELS = {
    "Q1": "Kuartil 1 - IKD terendah",
    "Q2": "Kuartil 2",
    "Q3": "Kuartil 3",
    "Q4": "Kuartil 4 - IKD tertinggi",
}


def dataframe_records(df: pd.DataFrame) -> list[dict[str, Any]]:
    safe_df = df.replace({np.nan: None})
    return safe_df.to_dict(orient="records")


def build_ikd_quartile_rows(desa_df: pd.DataFrame) -> list[dict[str, Any]]:
    if "ikd_desa" not in desa_df.columns:
        return []
    quartile_df = desa_df[["kode_deskel", "deskel", "jumlah_kk", "ikd_desa"]].copy()
    quartile_df["ikd_desa"] = pd.to_numeric(quartile_df["ikd_desa"], errors="coerce")
    quartile_df = quartile_df.dropna(subset=["ikd_desa"]).reset_index(drop=True)
    if len(quartile_df) < 4:
        return dataframe_records(quartile_df)

    ranked_values = quartile_df["ikd_desa"].rank(method="first")
    quartile_df["ikd_kuartil"] = pd.qcut(ranked_values, q=4, labels=IKD_QUARTILE_ORDER).astype("string")
    quartile_df["kategori_kuartil"] = quartile_df["ikd_kuartil"].map(IKD_QUARTILE_LABELS)
    return dataframe_records(quartile_df)


def build_top_bottom_rows(desa_df: pd.DataFrame, top_n: int = 10) -> dict[str, list[dict[str, Any]]]:
    working_df = desa_df.copy()
    working_df["iid_desa"] = pd.to_numeric(working_df["iid_desa"], errors="coerce")
    top_rows = working_df.nlargest(top_n, "iid_desa").sort_values("iid_desa", ascending=True)
    bottom_rows = working_df.nsmallest(top_n, "iid_desa").sort_values("iid_desa", ascending=True)
    return {
        "top": dataframe_records(top_rows[["deskel", "iid_desa", "jumlah_kk"]]),
        "bottom": dataframe_records(bottom_rows[["deskel", "iid_desa", "jumlah_kk"]]),
    }


def build_dimension_profile_rows(desa_df: pd.DataFrame) -> list[dict[str, Any]]:
    rows: list[dict[str, Any]] = []
    for column, label in DIMENSION_LABELS.items():
        if column in desa_df.columns:
            rows.append(
                {
                    "dimensi": label,
                    "skor": float(pd.to_numeric(desa_df[column], errors="coerce").mean()),
                }
            )
    return rows


def build_meta_summary(
    desa_df: pd.DataFrame,
    warga_df: pd.DataFrame,
    processing_df: pd.DataFrame,
) -> dict[str, Any]:
    top_category = None
    if not warga_df.empty and "jumlah_warga" in warga_df.columns and "kategori_iid_rt" in warga_df.columns:
        top_row = warga_df.sort_values("jumlah_warga", ascending=False).head(1)
        if not top_row.empty:
            top_category = {
                "kategori": top_row["kategori_iid_rt"].iloc[0],
                "jumlah_warga": int(pd.to_numeric(top_row["jumlah_warga"].iloc[0], errors="coerce")),
                "persentase_warga": float(pd.to_numeric(top_row["persentase_warga"].iloc[0], errors="coerce")),
            }

    total_warga = None
    if not warga_df.empty and "total_warga" in warga_df.columns:
        total_warga = int(pd.to_numeric(warga_df["total_warga"], errors="coerce").max())

    total_valid_kk = None
    processing_lookup = (
        processing_df.dropna(subset=["metrik"])
        .assign(metrik=lambda df: df["metrik"].astype("string"))
        .set_index("metrik")
    )
    if "jumlah_rumah_tangga_valid" in processing_lookup.index:
        total_valid_kk = int(pd.to_numeric(processing_lookup.loc["jumlah_rumah_tangga_valid", "nilai"], errors="coerce"))
    elif "jumlah_rumah_tangga_teridentifikasi" in processing_lookup.index:
        total_valid_kk = int(
            pd.to_numeric(processing_lookup.loc["jumlah_rumah_tangga_teridentifikasi", "nilai"], errors="coerce")
        )

    return {
        "title": "Dashboard Inklusi Digital Desa",
        "subtitle": "Versi statis yang siap dipublikasikan ke Vercel dari hasil olah data terbaru.",
        "source_folder": SOURCE_DIR.name,
        "generated_at_utc": datetime.now(timezone.utc).isoformat(),
        "summary": {
            "jumlah_desa": int(len(desa_df)),
            "jumlah_kk": int(pd.to_numeric(desa_df["jumlah_kk"], errors="coerce").sum()),
            "jumlah_warga": total_warga,
            "jumlah_rt_valid": total_valid_kk,
            "rata_rata_iid_desa": float(pd.to_numeric(desa_df["iid_desa"], errors="coerce").mean()),
            "rata_rata_ikd_desa": float(pd.to_numeric(desa_df["ikd_desa"], errors="coerce").mean()),
            "kategori_warga_dominan": top_category,
        },
    }


def copy_static_inputs() -> None:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    ASSET_TARGET_DIR.mkdir(parents=True, exist_ok=True)

    for filename in CSV_FILES_TO_COPY:
        shutil.copy2(SOURCE_DIR / filename, DATA_DIR / filename)

    for filename in ASSET_FILES_TO_COPY:
        shutil.copy2(ASSET_SOURCE_DIR / filename, ASSET_TARGET_DIR / filename)

    for candidate in ADVANCED_WORKBOOK_CANDIDATES:
        if candidate.exists():
            shutil.copy2(candidate, DATA_DIR / "analisis_lanjutan_iid_desa.xlsx")
            break


def build_bundle() -> dict[str, Any]:
    desa_df = pd.read_csv(SOURCE_DIR / "indeks_desa.csv", low_memory=False)
    warga_df = pd.read_csv(SOURCE_DIR / "sebaran_warga_iid_rt.csv", low_memory=False)
    processing_df = pd.read_csv(SOURCE_DIR / "ringkasan_pengolahan.csv", low_memory=False)
    desa_distribution_df = pd.read_csv(SOURCE_DIR / "sebaran_iid_rt_desa.csv", low_memory=False)
    variables_df = pd.read_csv(SOURCE_DIR / "penjelasan_variabel.csv", low_memory=False)
    determinant_dimension_df = pd.read_csv(SOURCE_DIR / "analisis_determinasi_dimensi.csv", low_memory=False)
    determinant_variable_df = pd.read_csv(SOURCE_DIR / "analisis_determinasi_variabel.csv", low_memory=False)
    oat_df = pd.read_csv(SOURCE_DIR / "analisis_sensitivitas_oat.csv", low_memory=False)
    shapley_df = pd.read_csv(SOURCE_DIR / "analisis_shapley_variabel.csv", low_memory=False)
    inequality_df = pd.read_csv(SOURCE_DIR / "ringkasan_ketimpangan.csv", low_memory=False)

    meta = build_meta_summary(desa_df, warga_df, processing_df)
    top_bottom = build_top_bottom_rows(desa_df)

    return {
        "meta": meta,
        "ringkasan_pengolahan": dataframe_records(processing_df),
        "sebaran_warga_iid_rt": dataframe_records(warga_df),
        "ringkasan_ketimpangan": dataframe_records(inequality_df),
        "desa": {
            "indeks": dataframe_records(desa_df),
            "sebaran_iid_rt": dataframe_records(desa_distribution_df),
            "top_iid": top_bottom["top"],
            "bottom_iid": top_bottom["bottom"],
            "profil_dimensi": build_dimension_profile_rows(desa_df),
            "ikd_kuartil": build_ikd_quartile_rows(desa_df),
        },
        "analisis_lanjutan": {
            "determinasi_dimensi": dataframe_records(determinant_dimension_df),
            "determinasi_variabel": dataframe_records(determinant_variable_df),
            "sensitivitas_oat": dataframe_records(oat_df),
            "shapley": dataframe_records(shapley_df),
        },
        "penjelasan_variabel": dataframe_records(variables_df),
        "downloads": {
            "excel_analisis_lanjutan": "data/analisis_lanjutan_iid_desa.xlsx",
            "analisis_determinasi_dimensi": "data/analisis_determinasi_dimensi.csv",
            "analisis_determinasi_variabel": "data/analisis_determinasi_variabel.csv",
            "analisis_sensitivitas_oat": "data/analisis_sensitivitas_oat.csv",
            "analisis_shapley_variabel": "data/analisis_shapley_variabel.csv",
        },
    }


def main() -> None:
    copy_static_inputs()
    bundle = build_bundle()
    output_path = DATA_DIR / "dashboard-data.json"
    output_path.write_text(json.dumps(bundle, ensure_ascii=False, indent=2), encoding="utf-8")
    print(output_path)


if __name__ == "__main__":
    main()
