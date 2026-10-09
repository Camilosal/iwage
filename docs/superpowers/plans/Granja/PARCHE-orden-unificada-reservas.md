# Parche: aportes como ítem del carro unificado (app_reservas)

Dos cambios. Ninguno toca lo existente salvo los puntos indicados.

## 1. Nuevo archivo: `src/pages/api/aportes/suma.ts`

```ts
import type { APIRoute } from 'astro';
import { strapiFetch } from '../../../lib/strapi';

const SLUG_RE = /^[a-z0-9][a-z0-9-]*$/;

/**
 * GET /api/aportes/suma?experimento=<slug>
 * Suma de líneas de aporte en órdenes con pago APROBADO.
 * Solo mueve lo verificado por Bold o por admin.
 */
export const GET: APIRoute = async ({ url }) => {
  try {
    const slug = (url.searchParams.get('experimento') || '').slice(0, 120);
    if (!slug || !SLUG_RE.test(slug)) {
      return new Response(JSON.stringify({ error: 'experimento inválido.' }), { status: 400 });
    }
    const ordenes = await strapiFetch<Record<string, unknown>>('ordenes', {
      populate: ['pago'],
      pagination: { pageSize: 500 },
      sort: ['createdAt:desc'],
    });
    let total = 0;
    let conteo = 0;
    for (const o of (ordenes as any).data || []) {
      const pago = (o as any).pago;
      if (!pago || pago.estado !== 'aprobado') continue;
      const items = (o as any).metadata?.items;
      if (!Array.isArray(items)) continue;
      for (const it of items) {
        if (it?.tipo === 'aporte' && it?.experimento_slug === slug && typeof it?.monto === 'number' && it.monto > 0) {
          total += Math.floor(it.monto);
          conteo += 1;
        }
      }
    }
    return new Response(JSON.stringify({ data: {
      experimento_slug: slug, total_verificado: total, moneda: 'COP', aportes: conteo,
    } }), { status: 200, headers: { 'Content-Type': 'application/json' } });
  } catch (err: any) {
    return new Response(JSON.stringify({ error: err?.message || 'Error sumando aportes.' }), { status: 500 });
  }
};
```

## 2. Edits en `src/pages/api/ordenes/index.ts`

### 2a. Interfaz: aceptar precio/nombre en líneas de aporte

```ts
interface OrdenItem {
  recurso_slug: string;
  cantidad_personas?: number;
  disponibilidad_id?: string;
  fecha_checkin?: string;
  fecha_checkout?: string;
  notas?: string;
  /** Solo líneas de aporte (`aporte-<slug>`): precio elegido por el donante. */
  precio?: number;
  /** Solo líneas de aporte: nombre visible en el carro. */
  nombre?: string;
}
```

### 2b. Constantes de validación (junto a ORIGENES_CLIENTE)

```ts
const APORTE_RE = /^aporte-([a-z0-9][a-z0-9-]*)$/;
const APORTE_MIN = 1000;
const APORTE_MAX = 1000000000;
```

### 2c. En el paso 3 (fetch de recursos): saltar líneas de aporte

```ts
for (const item of items as OrdenItem[]) {
  const m = typeof item.recurso_slug === 'string' && item.recurso_slug.match(APORTE_RE);
  if (m) {
    const precio = typeof item.precio === 'number' ? Math.floor(item.precio) : NaN;
    if (!Number.isFinite(precio) || precio < APORTE_MIN || precio > APORTE_MAX) {
      return new Response(JSON.stringify({ error: `Aporte inválido: monto entre $1.000 y $1.000.000.000.` }), { status: 400 });
    }
    recursos.push({ esAporte: true, experimento_slug: m[1], precio_aporte: precio, nombre: typeof item.nombre === 'string' ? item.nombre.slice(0, 120) : `Aporte a ${m[1]}`, moneda: 'COP', tipo: 'aporte', requiere_pago: true });
    continue;
  }
  // ... lookup existente en recursos-reservables ...
}
```

### 2d. En el paso 5 (cómputo): precio del donante, sin cupos

Las líneas de aporte no ocupan disponibilidad ni crean reservas: en los bucles
de ocupación y de creación de reservas, salta los recursos con `esAporte`
(`if ((recurso as any).esAporte) continue;` adaptado a cada bucle). El precio
de la línea es `precio_aporte` (cantidad siempre 1; ignora `cantidad_personas`).

### 2e. metadata de la orden: deja la traza por línea

```ts
const lineas = (items as OrdenItem[]).map((item, i) => {
  const r: any = recursos[i];
  return r?.esAporte
    ? { tipo: 'aporte', experimento_slug: r.experimento_slug, monto: r.precio_aporte, nombre: r.nombre }
    : { tipo: 'recurso', recurso_slug: item.recurso_slug, monto: itemPrecios[i] };
};
// ... en ordenData:
metadata: { items: lineas },
```

### 2f. Impuestos del intent: el aporte no lleva IVA

```ts
const aporteSubtotal = lineas.filter((l) => l.tipo === 'aporte').reduce((s, l) => s + l.monto, 0);
const baseGravable = Math.max(0, Math.round(total) - aporteSubtotal);
// PENDIENTE contador: figura tributaria del aporte. Hoy: sin impuestos sobre aportes.
taxes: baseGravable > 0 ? [{ type: 'IVA_19', base: baseGravable }] : [],
```

### 2g. reservasOut: incluye la línea de aporte para el drawer

```ts
reservasOut.push({ codigo: `APO-${...}`, nombre, precio_total, tipo_reserva: 'aporte' });
```

## 3. Verificación en sandbox (con llaves Bold sandbox)

1. `POST /api/ordenes` con items `[{ recurso_slug: 'aporte-meliponario-iwage', precio: 150000, nombre: 'Aporte a Meliponario' }]` + cliente + `metodo_pago: 'online'` → 201 con `checkout_url`.
2. Completar el pago de prueba Bold → webhook confirma la orden.
3. `GET /api/aportes/suma?experimento=meliponario-iwage` → total 150000.
4. Rechazos: precio 500 → 400; slug `aporte-../x` → 400.
