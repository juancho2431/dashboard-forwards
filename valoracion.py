"""
valoracion.py
=============
Módulo compartido de valoración de forwards USD/COP para la prueba técnica
"Analista Jr de Control y Valoración de Fondos" (Skandia).

Tanto el notebook de cálculo como el dashboard de Streamlit (app.py) importan
desde aquí, de modo que la lógica de valoración vive en UN SOLO lugar.

Metodología (Anexo 1 del enunciado, verificada contra las ecuaciones del Word):
    tasa_forward_mercado = TRM + puntos_forward
    factor_descuento     = 1 + tasa_descuento * dias_al_vencimiento / 360

    Si COMPRA:
        vpn_derecho    = nominal * tasa_forward_mercado / factor_descuento
        vpn_obligacion = nominal * strike               / factor_descuento
    Si VENTA:
        vpn_derecho    = nominal * strike               / factor_descuento
        vpn_obligacion = nominal * tasa_forward_mercado / factor_descuento

    mtm = vpn_derecho - vpn_obligacion

NOTA financiera (deliberadamente simple): se usa UN solo factor de descuento en
COP, tal como pide el enunciado. No se usan curvas duales ni discount factors
por moneda.
"""

import unicodedata  # Permite quitar tildes al normalizar textos.
import numpy as np  # Permite calcular Compra/Venta vectorizado con np.where.
import pandas as pd  # Lee Excel, cruza tablas y construye DataFrames.

# ---------------------------------------------------------------------------
# PARÁMETROS CONFIGURABLES
# ---------------------------------------------------------------------------
TRM = 4409.15  # TRM oficial 31-dic-2024; se puede cambiar para escenarios.
FECHA_VALORACION = "2024-12-31"  # Fecha de corte usada para dias al vencimiento.

# ---------------------------------------------------------------------------
# MAPEO DE COLUMNAS  (nombres EXACTOS de la base, con tildes y espacios)
# Si el archivo origen cambia un encabezado, se edita SOLO aquí.
# ---------------------------------------------------------------------------
COL = {  # Traduce nombres internos cortos a encabezados exactos del Excel.
    "contrato":      "Número de contrato",  # Identificador alfanumerico del contrato.
    "finalidad":     "Finalidad de la operación",  # Cobertura o Inversion.
    "nit":           "No. Identificación contraparte",  # Identificacion de contraparte.
    "contraparte":   "Nombre de la contraparte",  # Nombre del banco/contraparte.
    "f_celebracion": "Fecha celebración contrato",  # Fecha inicial en formato YYYYMMDD.
    "f_vencimiento": "Fecha vencimiento contrato",  # Fecha final en formato YYYYMMDD.
    "posicion":      "Posicion",  # Compra/Venta; el Excel viene sin tilde.
    "nominal":       "Nominal",  # Nominal del forward en USD.
    "strike":        "Strike",  # Tasa pactada en COP.
    "empresa":       "Empresa",  # Portafolio en la base.
}

HOJA_BASE = "base datos"  # Hoja con contratos.
HOJA_PUNTOS = "Puntos fwd"  # Hoja con puntos forward por dias.
HOJA_TASA = "tasa descuento"  # Hoja con tasa de descuento por dias.

# Encabezados dentro de las hojas de curva (tras .str.strip()).
# OJO: en el archivo el de puntos viene como ' puntos fwd' (espacio inicial).
CURVA_DIAS = "dias"  # Llave de cruce contra dias al vencimiento.
CURVA_PUNTOS = "puntos fwd"  # Columna de puntos forward.
CURVA_TASA = "tasa de descuento"  # Columna de tasa de descuento.


# ---------------------------------------------------------------------------
# Utilidades
# ---------------------------------------------------------------------------
def _normaliza(txt: str) -> str:
    """minúsculas + sin tildes, para comparar 'Inversion'/'Inversión'/'COBERTURA'."""
    if pd.isna(txt):  # Si el valor viene vacio/NaN, evita errores de string.
        return ""  # Devuelve texto vacio para que no clasifique como cobertura/inversion.
    txt = str(txt).strip().lower()  # Convierte a texto, limpia espacios y baja mayusculas.
    return "".join(  # Reconstruye el texto sin marcas diacriticas.
        c for c in unicodedata.normalize("NFD", txt)  # Separa letras y tildes.
        if unicodedata.category(c) != "Mn"  # Descarta las marcas de tilde.
    )


def finalidad_a_num(valor) -> int:
    """cobertura -> 1, inversion/inversión -> 2 (robusto a tildes y mayúsculas)."""
    n = _normaliza(valor)  # Normaliza la finalidad antes de compararla.
    if n.startswith("cob"):  # Detecta Cobertura, COBERTURA, cobertura, etc.
        return 1  # Codigo regulatorio para cobertura.
    if n.startswith("inv"):  # Detecta Inversion o Inversión.
        return 2  # Codigo regulatorio para inversion.
    return 0  # Valor defensivo si llega una finalidad inesperada.


# ---------------------------------------------------------------------------
# Lectura del libro Excel
# ---------------------------------------------------------------------------
def leer_libro(ruta_o_buffer):
    """
    Lee las 3 hojas del libro y devuelve (base, puntos, tasa) ya con encabezados
    limpios (.str.strip()) y la columna de contrato como string.

    Lanza ValueError con mensaje claro si falta alguna hoja o columna.
    """
    xls = pd.ExcelFile(ruta_o_buffer)  # Abre el libro una sola vez para leer hojas.
    hojas = xls.sheet_names  # Lista nombres de hojas disponibles.

    faltan_hojas = [h for h in (HOJA_BASE, HOJA_PUNTOS, HOJA_TASA) if h not in hojas]  # Detecta hojas requeridas ausentes.
    if faltan_hojas:  # Falla temprano si el usuario subio un Excel incompleto.
        raise ValueError(
            "El libro no contiene todas las hojas necesarias. "
            f"Faltan: {faltan_hojas}. Hojas encontradas: {hojas}. "
            "Sube el libro Excel COMPLETO (base datos + Puntos fwd + tasa descuento)."
        )

    base = pd.read_excel(xls, sheet_name=HOJA_BASE, dtype={COL["contrato"]: str})  # Lee contratos y conserva contrato como texto.
    base.columns = base.columns.str.strip()  # Elimina espacios accidentales en encabezados.

    puntos = pd.read_excel(xls, sheet_name=HOJA_PUNTOS)  # Lee curva de puntos forward.
    puntos.columns = puntos.columns.str.strip()  # Resuelve encabezados como ' puntos fwd'.

    tasa = pd.read_excel(xls, sheet_name=HOJA_TASA)  # Lee curva de descuento.
    tasa.columns = tasa.columns.str.strip()  # Limpia encabezados de la curva de descuento.

    # validación defensiva de columnas
    faltan_base = [c for c in COL.values() if c not in base.columns]  # Busca columnas de contratos faltantes.
    if faltan_base:  # Si falta algo, detiene el proceso con mensaje accionable.
        raise ValueError(
            f"A la hoja '{HOJA_BASE}' le faltan columnas esperadas: {faltan_base}. "
            f"Columnas encontradas: {list(base.columns)}"
        )
    for hoja, df, cols in [  # Valida cada hoja de curva con sus columnas requeridas.
        (HOJA_PUNTOS, puntos, [CURVA_DIAS, CURVA_PUNTOS]),  # Validacion de puntos forward.
        (HOJA_TASA, tasa, [CURVA_DIAS, CURVA_TASA]),  # Validacion de tasa de descuento.
    ]:
        fal = [c for c in cols if c not in df.columns]  # Columnas faltantes en esa curva.
        if fal:  # Reporta exactamente que columna no aparece.
            raise ValueError(
                f"A la hoja '{hoja}' le faltan columnas: {fal}. "
                f"Columnas encontradas: {list(df.columns)}"
            )

    return base, puntos, tasa  # Devuelve las tres tablas listas para valorar.


# ---------------------------------------------------------------------------
# Núcleo de la valoración
# ---------------------------------------------------------------------------
def valorar_forwards(base, puntos, tasa, trm=TRM, fecha_valoracion=FECHA_VALORACION):
    """
    Recibe los 3 DataFrames (ya con encabezados limpios) y devuelve df_valoracion
    con TODAS las columnas originales + las calculadas.

    Parámetros
    ----------
    base, puntos, tasa : DataFrames de las 3 hojas.
    trm : float, TRM de valoración (editable).
    fecha_valoracion : str 'YYYY-MM-DD'.
    """
    df = base.copy()  # Trabaja sobre copia para no modificar la tabla original.

    # 0 nulos esperados, pero validación defensiva
    if df.isnull().any().any():  # Detecta cualquier nulo en la base de contratos.
        nulos = df.isnull().sum()  # Cuenta nulos por columna.
        nulos = nulos[nulos > 0]  # Conserva solo columnas con nulos.
        raise ValueError(f"La base tiene valores nulos en: {nulos.to_dict()}")

    # --- fechas: strings YYYYMMDD -> datetime (parsear ANTES de restar) ---
    fval = pd.to_datetime(fecha_valoracion)  # Convierte la fecha de corte a datetime.
    df["fecha_celebracion"] = pd.to_datetime(
        df[COL["f_celebracion"]].astype(str), format="%Y%m%d"  # Parsea YYYYMMDD de celebracion.
    )
    df["fecha_vencimiento"] = pd.to_datetime(
        df[COL["f_vencimiento"]].astype(str), format="%Y%m%d"  # Parsea YYYYMMDD de vencimiento.
    )
    df["fecha_valoracion"] = fval  # Guarda fecha de corte en cada fila para trazabilidad.
    df["dias_al_vencimiento"] = (df["fecha_vencimiento"] - fval).dt.days  # Calcula plazo restante al vencimiento.

    # --- merge con las dos curvas por dias_al_vencimiento ---
    pf = puntos[[CURVA_DIAS, CURVA_PUNTOS]].rename(  # Selecciona y renombra curva de puntos.
        columns={CURVA_DIAS: "dias_al_vencimiento", CURVA_PUNTOS: "puntos_forward"}  # Estandariza nombres para merge.
    )
    tc = tasa[[CURVA_DIAS, CURVA_TASA]].rename(  # Selecciona y renombra curva de tasa.
        columns={CURVA_DIAS: "dias_al_vencimiento", CURVA_TASA: "tasa_descuento"}  # Estandariza nombres para merge.
    )
    df = df.merge(pf, on="dias_al_vencimiento", how="left")  # Agrega puntos forward por plazo.
    df = df.merge(tc, on="dias_al_vencimiento", how="left")  # Agrega tasa de descuento por plazo.

    # validar que el cruce no dejó nulos (si los hay, avisar)
    sin_curva = df[df["puntos_forward"].isna() | df["tasa_descuento"].isna()]  # Filas sin match en curvas.
    if len(sin_curva) > 0:  # Si hay contratos sin curva, la valoracion no es confiable.
        dias_falt = sorted(sin_curva["dias_al_vencimiento"].unique().tolist())  # Lista plazos sin cobertura.
        raise ValueError(
            "Tras el cruce con las curvas quedaron contratos sin puntos_forward "
            f"o tasa_descuento. Días sin match: {dias_falt}. "
            "Revisa que las curvas cubran todo el rango de días."
        )

    # --- componentes de la fórmula ---
    df["trm"] = float(trm)  # Guarda TRM aplicada en cada contrato.
    df["tasa_forward_mercado"] = df["trm"] + df["puntos_forward"]  # Calcula TRM + puntos forward.
    df["factor_descuento"] = 1 + (df["tasa_descuento"] * df["dias_al_vencimiento"] / 360)  # Calcula factor de descuento.

    nominal = df[COL["nominal"]].astype(float)  # Nominal numerico en USD.
    strike = df[COL["strike"]].astype(float)  # Strike numerico en COP.
    fwd = df["tasa_forward_mercado"]  # Alias corto de tasa forward de mercado.
    fac = df["factor_descuento"]  # Alias corto de factor de descuento.
    es_compra = df[COL["posicion"]].astype(str).str.strip().str.lower().eq("compra")  # Mascara booleana para compras.

    # COMPRA: derecho = nominal*fwd/fac ; obligacion = nominal*strike/fac
    # VENTA : derecho = nominal*strike/fac ; obligacion = nominal*fwd/fac
    df["vpn_derecho"] = np.where(  # Calcula derecho segun posicion.
        es_compra, nominal * fwd / fac, nominal * strike / fac  # Compra usa fwd; venta usa strike.
    )
    df["vpn_obligacion"] = np.where(  # Calcula obligacion segun posicion.
        es_compra, nominal * strike / fac, nominal * fwd / fac  # Compra usa strike; venta usa fwd.
    )
    df["mtm"] = df["vpn_derecho"] - df["vpn_obligacion"]  # MTM = derecho - obligacion.

    # --- columnas auxiliares para análisis ---
    df["finalidad_num"] = df[COL["finalidad"]].apply(finalidad_a_num)  # Convierte finalidad a 1/2.
    df["mes_vencimiento"] = df["fecha_vencimiento"].dt.month  # Extrae mes numerico.
    df["anio_mes_vencimiento"] = df["fecha_vencimiento"].dt.strftime("%Y-%m")  # Llave mensual para agrupar.
    df["portafolio"] = df[COL["empresa"]]  # Define portafolio a partir de Empresa.

    return df  # Devuelve contratos originales + campos calculados.


# ---------------------------------------------------------------------------
# Resúmenes (groupby) reutilizables por notebook y dashboard
# ---------------------------------------------------------------------------
def construir_resumenes(df):
    """Devuelve un dict de DataFrames resumen a partir de df_valoracion."""
    g_num = ["Nominal", "mtm", "vpn_derecho", "vpn_obligacion"]  # Columnas numericas base para resumenes.

    resumen_portafolios = (  # Resume resultado por portafolio.
        df.groupby("portafolio")  # Agrupa por portafolio/Empresa.
          .agg(contratos=("Número de contrato", "count"),  # Cuenta contratos.
               nominal_usd=("Nominal", "sum"),  # Suma nominal USD.
               mtm_cop=("mtm", "sum"))  # Suma MTM COP.
          .reset_index().sort_values("mtm_cop", ascending=False)  # Ordena de mayor a menor MTM.
    )
    resumen_finalidad = (  # Resume por cobertura/inversion.
        df.groupby("Finalidad de la operación")  # Agrupa por finalidad.
          .agg(contratos=("Número de contrato", "count"),  # Cuenta contratos.
               nominal_usd=("Nominal", "sum"),  # Suma nominal.
               mtm_cop=("mtm", "sum"))  # Suma MTM.
          .reset_index()  # Devuelve finalidad como columna.
    )
    resumen_posicion = (  # Resume por Compra/Venta.
        df.groupby("Posicion")  # Agrupa por posicion.
          .agg(contratos=("Número de contrato", "count"),  # Cuenta contratos.
               nominal_usd=("Nominal", "sum"),  # Suma nominal.
               mtm_cop=("mtm", "sum"))  # Suma MTM.
          .reset_index()  # Devuelve posicion como columna.
    )
    resumen_contraparte = (  # Resume exposicion por contraparte.
        df.groupby("Nombre de la contraparte")  # Agrupa por banco/contraparte.
          .agg(contratos=("Número de contrato", "count"),  # Cuenta contratos.
               nominal_usd=("Nominal", "sum"),  # Suma nominal.
               mtm_cop=("mtm", "sum"))  # Suma MTM.
          .reset_index().sort_values("nominal_usd", ascending=False)  # Ordena por mayor nominal.
    )
    resumen_vencimientos = (  # Resume vencimientos por mes.
        df.groupby("anio_mes_vencimiento")  # Agrupa por YYYY-MM.
          .agg(contratos=("Número de contrato", "count"),  # Cuenta contratos.
               nominal_usd=("Nominal", "sum"),  # Suma nominal.
               mtm_cop=("mtm", "sum"))  # Suma MTM.
          .reset_index().sort_values("anio_mes_vencimiento")  # Orden cronologico.
    )

    cols_top = ["Número de contrato", "portafolio", "Finalidad de la operación",  # Columnas visibles en tops.
                "Posicion", "Nombre de la contraparte", "Nominal", "Strike",
                "fecha_vencimiento", "dias_al_vencimiento",
                "tasa_forward_mercado", "vpn_derecho", "vpn_obligacion", "mtm"]
    top_10_ganancias = df.nlargest(10, "mtm")[cols_top].reset_index(drop=True)  # Diez MTM mas altos.
    top_10_perdidas = df.nsmallest(10, "mtm")[cols_top].reset_index(drop=True)  # Diez MTM mas bajos.

    return {  # Empaqueta todos los resumenes con nombres estables.
        "resumen_portafolios": resumen_portafolios,  # Resumen por portafolio.
        "resumen_finalidad": resumen_finalidad,  # Resumen por finalidad.
        "resumen_posicion": resumen_posicion,  # Resumen por posicion.
        "resumen_contraparte": resumen_contraparte,  # Resumen por contraparte.
        "resumen_vencimientos": resumen_vencimientos,  # Resumen por vencimiento.
        "top_10_ganancias": top_10_ganancias,  # Top ganancias.
        "top_10_perdidas": top_10_perdidas,  # Top perdidas.
    }


# ---------------------------------------------------------------------------
# Salidas regulatorias (.xlsx, .txt y .csv) ; 8 columnas en el mismo orden
# ---------------------------------------------------------------------------
SALIDA_COLUMNAS = [  # Orden exacto exigido para XLSX, TXT y CSV.
    "Nominal",  # Columna 1: nominal USD con 2 decimales.
    "Tasa pactada o Strike",  # Columna 2: strike COP con 4 decimales.
    "Fecha de vencimiento",  # Columna 3: fecha DDMMAAAA.
    "VPN Derecho",  # Columna 4: VPN derecho COP con 4 decimales.
    "VPN Obligacion",  # Columna 5: VPN obligacion COP con 4 decimales.
    "MTM forward",  # Columna 6: MTM COP con 4 decimales.
    "Numero del contrato",  # Columna 7: contrato alfanumerico.
    "Finalidad",  # Columna 8: 1 cobertura, 2 inversion.
]


def construir_salida_regulatoria(df, como_texto=True):
    """
    Construye las 8 columnas solicitadas para los tres archivos de salida.

    Si como_texto=True, cada valor queda con la representacion exacta usada en
    TXT/CSV: nominal 2 decimales, strike/VPN/MTM 4 decimales, fecha DDMMAAAA
    y finalidad entera (1 cobertura, 2 inversion).
    """
    out = pd.DataFrame({  # Crea una tabla nueva solo con los campos regulatorios.
        "Nominal": df[COL["nominal"]].astype(float),  # Mantiene nominal numerico para XLSX.
        "Tasa pactada o Strike": df[COL["strike"]].astype(float),  # Mantiene strike numerico.
        "Fecha de vencimiento": df["fecha_vencimiento"].dt.strftime("%d%m%Y"),  # Formatea fecha DDMMAAAA.
        "VPN Derecho": df["vpn_derecho"].astype(float),  # Mantiene VPN derecho numerico.
        "VPN Obligacion": df["vpn_obligacion"].astype(float),  # Mantiene VPN obligacion numerico.
        "MTM forward": df["mtm"].astype(float),  # Mantiene MTM numerico.
        "Numero del contrato": df[COL["contrato"]].astype(str),  # Contrato se exporta como texto.
        "Finalidad": df["finalidad_num"].astype(int),  # Finalidad se exporta sin decimales.
    }, columns=SALIDA_COLUMNAS)  # Fuerza el orden exacto.

    if not como_texto:  # Para XLSX se devuelven numeros reales y formatos de Excel.
        return out  # Entrega DataFrame numerico/texto mixto.

    txt = out.copy()  # Copia para convertir valores a strings exactos.
    txt["Nominal"] = txt["Nominal"].map(lambda x: f"{float(x):.2f}")  # Aplica 2 decimales.
    txt["Tasa pactada o Strike"] = txt["Tasa pactada o Strike"].map(lambda x: f"{float(x):.4f}")  # Aplica 4 decimales.
    txt["VPN Derecho"] = txt["VPN Derecho"].map(lambda x: f"{float(x):.4f}")  # Aplica 4 decimales.
    txt["VPN Obligacion"] = txt["VPN Obligacion"].map(lambda x: f"{float(x):.4f}")  # Aplica 4 decimales.
    txt["MTM forward"] = txt["MTM forward"].map(lambda x: f"{float(x):.4f}")  # Aplica 4 decimales.
    txt["Finalidad"] = txt["Finalidad"].map(lambda x: f"{int(x)}")  # Elimina cualquier decimal.
    return txt  # Devuelve todo como texto para TXT/CSV.


def construir_archivo_plano(df):
    """
    Devuelve el .txt separado por ';', sin encabezados, con las 8 columnas
    regulatorias en el mismo formato usado por CSV y XLSX.
    """
    salida = construir_salida_regulatoria(df, como_texto=True)  # Obtiene valores ya formateados.
    return "\n".join(  # Une todas las filas con salto de linea.
        ";".join(str(valor) for valor in fila)  # Une las 8 columnas con punto y coma.
        for fila in salida.itertuples(index=False, name=None)  # Itera sin indice ni nombre de tupla.
    )


def construir_csv_regulatorio(df):
    """Devuelve el .csv separado por ';' con encabezados y valores formateados."""
    salida = construir_salida_regulatoria(df, como_texto=True)  # Reutiliza el mismo formato del TXT.
    return salida.to_csv(index=False, sep=";", lineterminator="\n")  # CSV con encabezados y separador ';'.


def exportar_excel_regulatorio(df, destino):
    """
    Escribe un .xlsx con una sola hoja Archivo_plano y los formatos visibles
    exigidos: 2 decimales para nominal, 4 para strike/VPN/MTM, fecha DDMMAAAA.
    """
    salida = construir_salida_regulatoria(df, como_texto=False)  # Mantiene numeros para formato real de Excel.
    with pd.ExcelWriter(destino, engine="openpyxl") as writer:  # Abre escritor XLSX.
        salida.to_excel(writer, sheet_name="Archivo_plano", index=False)  # Escribe la hoja unica.
        ws = writer.sheets["Archivo_plano"]  # Recupera worksheet para aplicar formato.
        formatos = {  # Formatos por numero de columna.
            1: "0.00",  # Nominal con 2 decimales.
            2: "0.0000",  # Strike con 4 decimales.
            3: "@",  # Fecha como texto DDMMAAAA.
            4: "0.0000",  # VPN Derecho con 4 decimales.
            5: "0.0000",  # VPN Obligacion con 4 decimales.
            6: "0.0000",  # MTM con 4 decimales.
            7: "@",  # Contrato como texto.
            8: "0",  # Finalidad sin decimales.
        }
        anchos = {  # Anchos visuales por columna.
            1: 16,  # Nominal.
            2: 22,  # Strike.
            3: 20,  # Fecha.
            4: 22,  # VPN Derecho.
            5: 22,  # VPN Obligacion.
            6: 20,  # MTM.
            7: 22,  # Contrato.
            8: 12,  # Finalidad.
        }
        for idx, formato in formatos.items():  # Recorre cada columna a formatear.
            letra = ws.cell(row=1, column=idx).column_letter  # Convierte indice numerico a letra Excel.
            ws.column_dimensions[letra].width = anchos[idx]  # Aplica ancho de columna.
            for celda in ws[letra][1:]:  # Recorre datos, excluyendo encabezado.
                celda.number_format = formato  # Aplica formato visible de Excel.


# ---------------------------------------------------------------------------
# Pipeline completo de extremo a extremo (lo usa el notebook y app.py)
# ---------------------------------------------------------------------------
def pipeline(ruta_o_buffer, trm=TRM, fecha_valoracion=FECHA_VALORACION):
    """Lee el libro, valora y devuelve (df_valoracion, resumenes:dict)."""
    base, puntos, tasa = leer_libro(ruta_o_buffer)  # Lee y valida las tres hojas.
    df = valorar_forwards(base, puntos, tasa, trm=trm, fecha_valoracion=fecha_valoracion)  # Calcula valoracion.
    return df, construir_resumenes(df)  # Devuelve detalle y resumenes.
