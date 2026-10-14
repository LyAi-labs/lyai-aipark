# lyai-aipark — CLAUDE.md (TIER 2)

**Hereda de**: `/home/lyai/.claude/CLAUDE.md` (TIER 1) y `/opt/lyai/app/CLAUDE.md` (transversal)
**Qué es**: **«KidsToon Studio»** — creación y publicación automatizada de dibujos animados
infantiles en TikTok y YouTube, asistida por IA (Gemini API). Confirmado proyecto activo por
Ignacio el 2026-10-05.
**Working dir** (server): `/opt/lyai/app/lyai-aipark/`
**Dominio**: `aipark.lyai.online` (Traefik, `home/lyai/traefik/config/dynamic/routes.yml:656+`)
**GitHub**: `LyAi-labs/lyai-aipark`

---

## Estado — Consolidación en v3 (Try1) y archivo de v1/v2 (2026-10-14)

El 2026-10-14, tras comparar las tres implementaciones, se confirmó con Ignacio la consolidación en **Try1 como versión definitiva (v3)**:
- Las herramientas exclusivas de UI de `studio` (`gemini-studio.ts` con catálogo de 8 géneros infantiles y panel de personajes, y `export-modal.ts`) se portaron a `versions/try1/`.
- Se archivaron las versiones previas en `versions_archive/v1-main` y `versions_archive/v2-studio`.
- `versions/v3-try1` apunta vía symlink a `versions/try1/`.

| Path | Contenedor | Qué es |
|---|---|---|
| `aipark.lyai.online` (raíz) | `aipark-landing` | Nginx estático, sirve `landing/` con acceso directo a v3 |
| `/try1` | `aipark-try1` + `aipark-try1-db` (Postgres 16) | **Versión activa (v3)**: Angular 21 SSR + Express + Postgres 16 (Prisma) + Gemini 3.8 Flash live + Full Pipeline |

## Build & deploy

```bash
cd /opt/lyai/app/lyai-aipark
docker-compose up -d --build           # reconstruye y despliega los servicios activos
docker-compose logs -f aipark-try1     # logs de la versión activa
```

Variables de entorno (`.env`, no versionado): `GEMINI_API_KEY`, `TRY1_DB_PASSWORD`, `TRY1_JWT_SECRET`, `TRY1_SESSION_SECRET`.

## Reglas

- Sigue el flujo general de `/opt/lyai/app/CLAUDE.md` (veto de Aurelius antes de push/deploy,
  componentes compartidos `lyai-shared` antes de UI nueva, dev-xplain para mejoras visuales).
- `.env` lleva secretos de Gemini (3 claves) + credenciales de Postgres de `try1` — nunca commitear.
- Antes de eliminar `versions/studio/` o `versions/try1/` (o sus contenedores): confirmar con
  Ignacio, son las variantes en comparación, no código muerto.

---

**Creado**: 2026-10-05, tras confirmar con Ignacio que el proyecto está vivo (antes solo constaba
como carpeta sin ficha en el mapa de la empresa).
