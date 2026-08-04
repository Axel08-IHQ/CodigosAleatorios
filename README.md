# Generador de Codigos de Productos

Aplicacion web para generar codigos unicos de productos organizados por familias. Cada codigo sigue el formato: `[FAMILIA] + [9 caracteres aleatorios]`.

## Funcionalidades

- Generacion de codigos unicos por familia
- Soporte para multiples productos a la vez (uno por linea)
- Deteccion de productos duplicados (misma familia y entre familias)
- Historial completo de codigos generados
- Busqueda de productos por nombre, familia o codigo
- Gestion de familias (agregar/eliminar)
- Interfaz web responsive

## Inicializacion

```bash
npm install
npm start
```

El servidor inicia en `http://localhost:3000` y se abre automaticamente en el navegador.

## Dependencias

Actualizar dependencias si es necesario. Tené en cuenta que `pkg` (usado para generar el ejecutable) tiene una vulnerabilidad conocida sin fix disponible. Si ejecutás `npm audit` verás esa alerta. No afecta la funcionalidad de la app, solo el build del ejecutable. Para solucionarlo, desinstalar `pkg` y reemplazarlo con otra herramienta de empaquetado.

## Archivos del proyecto

### Esenciales (la app no funciona sin ellos)

| Archivo | Funcion |
| -------- | --------- |
| `servidor.js` | Backend - Express, logica de la API, lectura/escritura de Excel |
| `index.html` | Estructura HTML de la interfaz |
| `styles.css` | Estilos CSS |
| `script.js` | Logica del cliente (generacion de codigos, modales, busqueda) |
| `package.json` | Configuracion de dependencias y scripts |

### Generados en runtime (la app los crea sola)

| Archivo | Funcion |
| --------- | --------- |
| `familias.txt` | Lista de familias. Se crea automaticamente con datos por defecto si no existe |

## Stack

- **Backend:** Node.js, Express
- **Frontend:** HTML, CSS, JavaScript vanilla
- **Datos:** ExcelJS (archivos .xlsx)
- **Build:** pkg (ejecutable Windows)
