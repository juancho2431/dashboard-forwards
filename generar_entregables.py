"""
Regenera los entregables de la prueba Skandia desde el Excel de entrada.

Salidas principales:
- outputs/valoracion_forward_resultado.xlsx
- outputs/archivo_plano_forwards.txt
- outputs/df_valoracion.csv

Tambien genera outputs/df_valoracion_detalle.csv para alimentar dashboards y
skandia/data/forwards-data.js para la interfaz web estatica.
"""

from __future__ import annotations  # Permite usar anotaciones modernas sin evaluar tipos al importar.

import json  # Convierte listas/diccionarios de Python a JSON para la web.
import shutil  # Copia archivos generados hacia la carpeta de descargas de la web.
from pathlib import Path  # Maneja rutas de forma segura en Windows/Linux.

import pandas as pd  # Convierte fechas y manipula DataFrames.

import valoracion as v  # Reutiliza la logica financiera y de formatos regulatorios.


ROOT = Path(__file__).resolve().parent  # Carpeta raiz del proyecto actual.
DATA_FILE = ROOT / "data" / "Base_datos_prueba_Valoracion.xlsx"  # Excel fuente de la prueba.
OUTPUT_DIR = ROOT / "outputs"  # Carpeta donde se escriben los entregables.
WEB_DIR = ROOT / "skandia"  # Carpeta de la interfaz web estatica.
WEB_DATA_DIR = WEB_DIR / "data"  # Carpeta donde la web lee sus datos JS/JSON.
WEB_DOWNLOADS_DIR = WEB_DIR / "downloads"  # Carpeta de archivos descargables desde la web.

REG_XLSX = OUTPUT_DIR / "valoracion_forward_resultado.xlsx"  # XLSX regulatorio de 8 columnas.
REG_TXT = OUTPUT_DIR / "archivo_plano_forwards.txt"  # TXT plano sin encabezados.
REG_CSV = OUTPUT_DIR / "df_valoracion.csv"  # CSV regulatorio con encabezados.
REG_CSV_ALT = OUTPUT_DIR / "archivo_plano_forwards.csv"  # Alias CSV con nombre explicito.
DETAIL_CSV = OUTPUT_DIR / "df_valoracion_detalle.csv"  # CSV completo para graficas/dashboard.

MESES = {  # Etiquetas cortas de meses para graficas de vencimiento.
    1: "ene",  # Enero.
    2: "feb",  # Febrero.
    3: "mar",  # Marzo.
    4: "abr",  # Abril.
    5: "may",  # Mayo.
    6: "jun",  # Junio.
    7: "jul",  # Julio.
    8: "ago",  # Agosto.
    9: "sep",  # Septiembre.
    10: "oct",  # Octubre.
    11: "nov",  # Noviembre.
    12: "dic",  # Diciembre.
}


def _float(value, decimals):
    return round(float(value), decimals)  # Convierte a float nativo y redondea para JSON liviano.


def _fin(value):
    return "Cobertura" if v.finalidad_a_num(value) == 1 else "Inversion"  # Normaliza la finalidad para filtros web.


def _records_for_web(df):
    records = []  # Lista final que se serializa como window.FORWARDS.
    for _, row in df.iterrows():  # Recorre cada contrato valorado.
        fv = pd.to_datetime(row["fecha_vencimiento"])  # Fecha de vencimiento como datetime.
        fc = pd.to_datetime(row["fecha_celebracion"])  # Fecha de celebracion como datetime.
        records.append({  # Agrega un objeto compacto por contrato para la interfaz.
            "c": str(row[v.COL["contrato"]]),  # Numero de contrato como texto.
            "fin": _fin(row[v.COL["finalidad"]]),  # Finalidad normalizada.
            "pos": str(row[v.COL["posicion"]]).strip().title(),  # Compra/Venta con capitalizacion uniforme.
            "cp": str(row[v.COL["contraparte"]]).strip(),  # Nombre de contraparte sin espacios sobrantes.
            "fc": fc.strftime("%Y%m%d"),  # Fecha de celebracion compacta para calculos.
            "fv": fv.strftime("%Y%m%d"),  # Fecha de vencimiento compacta para calculos.
            "dias": int(row["dias_al_vencimiento"]),  # Dias restantes al vencimiento.
            "nom": _float(row[v.COL["nominal"]], 2),  # Nominal en USD.
            "strike": _float(row[v.COL["strike"]], 4),  # Strike pactado.
            "trm": _float(row["trm"], 2),  # TRM usada.
            "pts": _float(row["puntos_forward"], 4),  # Puntos forward cruzados desde curva.
            "tfm": _float(row["tasa_forward_mercado"], 4),  # TRM + puntos forward.
            "td": _float(row["tasa_descuento"], 6),  # Tasa de descuento anual.
            "fd": _float(row["factor_descuento"], 6),  # Factor de descuento calculado.
            "vd": _float(row["vpn_derecho"], 4),  # Valor presente del derecho.
            "vo": _float(row["vpn_obligacion"], 4),  # Valor presente de la obligacion.
            "mtm": _float(row["mtm"], 4),  # Mark to Market del contrato.
            "pf": str(row["portafolio"]).strip(),  # Portafolio asociado.
            "fn": int(row["finalidad_num"]),  # Finalidad numerica regulatoria.
            "mes": f"{MESES[fv.month]} {fv.year}",  # Etiqueta visible de mes.
            "mesKey": fv.strftime("%Y%m"),  # Llave sortable YYYYMM.
            "fvd": fv.strftime("%d/%m/%Y"),  # Fecha visible de vencimiento.
            "fcd": fc.strftime("%d/%m/%Y"),  # Fecha visible de celebracion.
        })
    return records  # Devuelve los registros listos para JSON.


def main():
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)  # Crea outputs si no existe.
    WEB_DATA_DIR.mkdir(parents=True, exist_ok=True)  # Crea skandia/data si no existe.
    WEB_DOWNLOADS_DIR.mkdir(parents=True, exist_ok=True)  # Crea skandia/downloads si no existe.

    df, _ = v.pipeline(DATA_FILE)  # Lee el Excel, cruza curvas y valora contratos.

    v.exportar_excel_regulatorio(df, REG_XLSX)  # Genera XLSX con hoja Archivo_plano.
    REG_TXT.write_text(v.construir_archivo_plano(df), encoding="utf-8")  # Genera TXT sin encabezado.
    csv_text = v.construir_csv_regulatorio(df)  # Genera CSV en memoria con los mismos campos.
    REG_CSV.write_text(csv_text, encoding="utf-8-sig")  # Escribe CSV principal con BOM para Excel.
    REG_CSV_ALT.write_text(csv_text, encoding="utf-8-sig")  # Escribe copia CSV alternativa.

    detalle = df.copy()  # Conserva todas las columnas para analitica interna.
    detalle.to_csv(DETAIL_CSV, index=False, encoding="utf-8-sig")  # Exporta dataset completo.

    records = _records_for_web(df)  # Transforma el DataFrame al contrato de datos de React.
    (WEB_DATA_DIR / "forwards.json").write_text(
        json.dumps(records, ensure_ascii=False),  # Serializa JSON conservando caracteres legibles.
        encoding="utf-8",  # Guarda con UTF-8 para navegador.
    )
    meta = {  # Metadatos globales que muestra la interfaz.
        "valDate": "31/12/2024",  # Fecha corta de valoracion.
        "valDateLong": "31/12/2024 23:59",  # Fecha/hora visible.
        "trm": float(v.TRM),  # TRM usada en la valoracion.
    }
    js = (  # Archivo JS consumido directamente por index.html.
        "// Auto-generated forward valuation dataset. Do not edit by hand.\n"  # Aviso para no editar manualmente.
        f"window.FORWARDS={json.dumps(records, ensure_ascii=False)};\n"  # Expone contratos en window.
        f"window.META={json.dumps(meta, ensure_ascii=False)};\n"  # Expone metadatos en window.
    )
    (WEB_DATA_DIR / "forwards-data.js").write_text(js, encoding="utf-8")  # Guarda datos web.

    for src in (REG_XLSX, REG_TXT, REG_CSV, REG_CSV_ALT):  # Recorre los entregables descargables.
        shutil.copy2(src, WEB_DOWNLOADS_DIR / src.name)  # Copia cada archivo a skandia/downloads.

    print(f"Registros valorados: {len(df)}")  # Reporta total procesado.
    print(f"Archivos generados en: {OUTPUT_DIR}")  # Reporta carpeta de outputs.
    print(f"Datos web generados en: {WEB_DATA_DIR}")  # Reporta carpeta de datos web.


if __name__ == "__main__":  # Ejecuta main solo al correr este archivo directamente.
    main()  # Lanza todo el proceso de generacion.
