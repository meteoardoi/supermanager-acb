# ValgaManager · actualización de Excel desde la web

Esta versión incluye la web pública y una página de administración para actualizar **Puntuación** y **BrokerBasket** mediante un Excel de dos pestañas. Los datos se guardan permanentemente en GitHub y Netlify vuelve a publicar el sitio automáticamente.

## 1. Sustituir archivos en GitHub

Sube **todo el contenido del ZIP manteniendo las carpetas** a la raíz de tu repositorio GitHub (el conectado a ValgaManager en Netlify). El repositorio tendrá:

- `public/index.html`, `public/admin.html`, `public/data.json`
- `netlify/functions/actualizar.mjs`
- `netlify.toml`, `package.json`, `README.md`, `build.py`

Los archivos `index.html` y `data.json` antiguos en la raíz ya no se usan: puedes borrarlos para evitar confusiones.

## 2. Configurar Netlify

Netlify debe estar **conectado al repositorio de GitHub** con despliegue automático. No basta con arrastrar archivos manualmente a Netlify.

- Directorio de publicación: `public` (lo define `netlify.toml`).
- Funciones: `netlify/functions` (lo define `netlify.toml`).
- Comando de compilación: vacío. Netlify instalará la dependencia `exceljs` indicada en `package.json`.
- Si el proyecto tenía una configuración de publicación distinta en Netlify, revisa que no entre en conflicto con `netlify.toml`.

En **Project configuration → Environment variables**, añade estas variables con sus valores reales:

| Nombre | Valor |
|---|---|
| `ADMIN_PASSWORD` | Una contraseña larga y exclusiva que solo conozcas tú |
| `GITHUB_TOKEN` | Token de GitHub con permiso **Contents: Read and write** sobre ese repositorio |
| `GITHUB_OWNER` | Tu usuario u organización de GitHub (no el nombre del proyecto Netlify) |
| `GITHUB_REPO` | Nombre exacto del repositorio de GitHub |
| `GITHUB_BRANCH` | `main`, o la rama que Netlify despliega |

Configura las variables para que estén disponibles en **Functions** y **Production**. Guarda y ejecuta un **redeploy** para que se apliquen.

### Cómo crear el token en GitHub

GitHub → Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token.

1. Elige como propietario la cuenta que contiene el repositorio.
2. Limita el token a **Only select repositories** y selecciona únicamente el repositorio de ValgaManager.
3. En **Repository permissions**, establece **Contents: Read and write**.
4. Usa una caducidad adecuada y recuerda renovarlo antes de que expire.
5. Copia el token en `GITHUB_TOKEN` dentro de Netlify. **Nunca lo escribas en un archivo ni lo subas a GitHub**.

## 3. Actualizar la liga

Abre `https://TU-SITIO.netlify.app/admin.html`.

1. Introduce `ADMIN_PASSWORD`.
2. Selecciona el archivo `.xlsx` actualizado (máximo 2 MB).
3. Pulsa **Comprobar Excel**. Verás el número de participantes y la última jornada de cada pestaña.
4. Pulsa **Publicar en la web** y confirma.
5. La función actualizará `public/data.json` en GitHub. Netlify desplegará la nueva versión al detectar el commit.

**La publicación no es inmediata:** normalmente hay que esperar a que Netlify termine el despliegue. Puedes ver su estado en Netlify → Deploys.

## 4. Requisitos del Excel

- Pestañas llamadas exactamente `Puntuación` y `BrokerBasket` (se ignoran diferencias entre mayúsculas/minúsculas).
- Fila de encabezados `Usuario`, `Equipo`, `Total` (opcional), `J1`, `J2`... `J34`. Se admite una fila de título encima.
- Los mismos usuarios en ambas pestañas, sin duplicados.
- Solo valores numéricos no negativos en las jornadas. Las celdas vacías se omiten.
- Puntuación: se suma J1 hasta la jornada seleccionada.
- BrokerBasket: se toma exclusivamente la valoración de la jornada seleccionada.

## 5. Seguridad y limitaciones

- La página de administración es visible si se conoce la URL; **la publicación está protegida por la contraseña verificada en el servidor**. No uses una contraseña débil ni compartida.
- El token solo está en las variables privadas de Netlify y nunca se envía al navegador.
- No se almacena el Excel original en GitHub. Se publica únicamente `public/data.json`.
- La función usa HTTPS en Netlify. Esta solución con contraseña compartida es adecuada para administración personal de bajo tráfico, pero no ofrece bloqueo de intentos, cuentas individuales ni auditoría de acceso. Para varios administradores, conviene sustituirla por autenticación de usuarios.
- El cambio se puede revertir desde el historial de commits de GitHub.
- Si hay un error de instalación de dependencias o en la función, revisa Netlify → Deploys y Logs → Functions.

## 6. Archivos

- `public/index.html`: clasificaciones y gráficos.
- `public/admin.html`: formulario de carga y publicación.
- `public/data.json`: datos públicos actuales.
- `netlify/functions/actualizar.mjs`: validación del Excel y publicación en GitHub.
- `package.json`: dependencia del lector de Excel.
- `netlify.toml`: configuración de publicación y funciones.
- `build.py`: herramienta opcional para regenerar datos localmente (si la usas, copia su `data.json` generado a `public/data.json`).
