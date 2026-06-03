# Valoracion de forwards USD/COP - Prueba tecnica Skandia
### Analista Jr de Control y Valoracion de Fondos

Herramienta para valorar 228 forwards USD/COP al 31-dic-2024, analizar MTM por
portafolio/finalidad y entregar notebook + interfaz web con los datos de prueba.

## Estructura

```text
prueba_skandia/
|-- valoracion.py                  # logica compartida de valoracion y formatos
|-- generar_entregables.py          # regenera outputs y datos de la web
|-- notebook_valoracion.ipynb       # parte 1: calculo y exportacion
|-- app.py                          # dashboard Streamlit opcional
|-- data/
|   `-- Base_datos_prueba_Valoracion.xlsx
|-- outputs/
|   |-- valoracion_forward_resultado.xlsx
|   |-- archivo_plano_forwards.txt
|   |-- df_valoracion.csv
|   |-- archivo_plano_forwards.csv
|   `-- df_valoracion_detalle.csv   # insumo interno para dashboards
`-- skandia/
    |-- index.html                  # interfaz web estatica
    |-- js/
    |-- data/forwards-data.js
    `-- downloads/
```

## Instalar

```bash
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
```

## Regenerar entregables

```bash
python generar_entregables.py
```

Esto recalcula desde `data/Base_datos_prueba_Valoracion.xlsx` y actualiza:

| Archivo | Uso |
| --- | --- |
| `outputs/valoracion_forward_resultado.xlsx` | XLSX regulatorio con hoja unica `Archivo_plano`. |
| `outputs/archivo_plano_forwards.txt` | TXT sin encabezados, separado por `;`. |
| `outputs/df_valoracion.csv` | CSV regulatorio con las mismas 8 columnas y encabezados. |
| `outputs/archivo_plano_forwards.csv` | Copia CSV con nombre explicito de archivo plano. |
| `outputs/df_valoracion_detalle.csv` | CSV completo para graficas y dashboards. |
| `skandia/data/forwards-data.js` | Datos que consume la interfaz web estatica. |

## Formato regulatorio comun

Los tres entregables principales (`.xlsx`, `.txt`, `.csv`) usan las mismas 8
columnas, en este orden:

```text
Nominal(2d);Strike(4d);FechaVenc(DDMMAAAA);VPN_Derecho(4d);
VPN_Obligacion(4d);MTM_forward(4d);NumeroContrato;Finalidad(1/2)
```

Notas:

- `Finalidad = 1` para cobertura y `2` para inversion.
- El TXT no tiene encabezados, segun el enunciado.
- El CSV usa `;` como separador y conserva los mismos valores formateados.
- El XLSX aplica formatos visibles: `0.00`, `0.0000`, fecha como texto
  `DDMMAAAA`, contrato como texto y finalidad entera.

## Ejecutar la web

La interfaz principal esta en `skandia/` y usa el layout, graficas, filtros,
tablas, descargas y chatbot implementados en esa carpeta, alimentados con los
datos de prueba generados.

```bash
python -m http.server 8000
```

Luego abre:

```text
http://localhost:8000/skandia/index.html
```

## Dashboard Streamlit opcional

```bash
streamlit run app.py
```

Streamlit lee `outputs/df_valoracion_detalle.csv` para graficas. Las descargas
desde la seccion "Descargas" salen con el formato regulatorio de 8 columnas.

## Metodologia

```text
tasa_forward_mercado = TRM + puntos_forward
factor_descuento     = 1 + tasa_descuento * dias / 360

COMPRA:
  derecho    = nominal * tasa_forward_mercado / factor_descuento
  obligacion = nominal * strike / factor_descuento

VENTA:
  derecho    = nominal * strike / factor_descuento
  obligacion = nominal * tasa_forward_mercado / factor_descuento

MTM = derecho - obligacion
```

Parametros editables en `valoracion.py`: `TRM = 4409.15` y
`FECHA_VALORACION = "2024-12-31"`.
