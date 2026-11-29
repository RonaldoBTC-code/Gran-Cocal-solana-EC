# El Gran Cocal 3 Hermanos

Tienda en línea del puesto familiar **El Gran Cocal 3 Hermanos** (La Maná, Cotopaxi, Ecuador): cocos helados, agua de coco, bolos, helados, pan de yuca, chifles, gaseosas y agua embotellada. El cliente arma su pedido, **paga en SOL (Solana)** con su wallet y acumula **sellos de lealtad** (5 sellos = 1 producto gratis).

> **Demo en línea:** _pendiente de agregar el enlace del despliegue (ver sección "Despliegue")_

---

## ¿Qué problema resuelve?

Un negocio local de comida y bebidas frías que quiere:

- Mostrar su menú con precios claros desde el celular del cliente.
- Cobrar de forma inmediata y verificable con una wallet de Solana.
- Fidelizar clientes con una tarjeta de sellos ligada a la wallet (sin tarjetas físicas).
- Mostrar a la caja los pedidos que van entrando en tiempo real.

## Funcionalidades

| Función | Detalle |
| --- | --- |
| Menú por categorías | Cocos y Agua, Helados y Frutas, Snacks y Horneados, Gaseosas, Bebidas. Sección "Los más pedidos del día". |
| Pan de yuca con promoción | `$0.25` c/u. Al agregar, salta de 3 a 5 unidades por `$1.00` (5 × $0.25 = $1.25 → $1.00). |
| Gaseosas por tamaño | Personal, Mediana (1.5L) y Familiar (3L). |
| Agua embotellada | Agua All Natural, con imagen local `/agua-natural.jpg`. |
| Carrito | Sumar, quitar y vaciar; total en USD y equivalente en SOL (1 SOL ≈ $180 USD, tasa fija de demostración). |
| Pago en SOL | Transferencia `SystemProgram.transfer` en **Solana Devnet** hacia la wallet del comercio. |
| Sellos de lealtad | Cada compra pagada suma 1 sello. Al llegar a 5 el contador vuelve a 0 y se suma 1 a `rewards_claimed` (premio gratis para reclamar en caja). |
| Pedidos en caja (en vivo) | Los pedidos nuevos aparecen al instante gracias a Supabase Realtime. |
| Ubicación | Enlace a Google Maps configurable con `NEXT_PUBLIC_GOOGLE_MAPS_URL`. |
| Experiencia | Sonidos suaves (Web Audio API) al navegar, agregar productos y pagar; estética artesanal propia (`.bg-artisanal-weave`, `.border-solana-artesanal`). |

## Tecnologías

- **Next.js 16.4.6** (App Router, Turbopack, Cache Components) y **React 19**
- **TypeScript** y **Tailwind CSS 4**
- **Solana**: `@solana/web3.js` y `@solana/wallet-adapter` (React + UI)
- **Supabase** (PostgreSQL + Realtime) como base de datos: productos, pedidos y tarjetas de lealtad
- **lucide-react** para iconos

## Arquitectura

```text
Navegador (Next.js)
 ├─ Wallet Adapter ──► firma y envía el pago en SOL ──► Solana Devnet ──► wallet del comercio
 └─ supabase-js ─────► products / orders / loyalty_cards (PostgreSQL + Realtime)
```

1. El catálogo se lee de la tabla `products` (solo los `available = true`).
2. Al pagar, la app envía la transferencia en Solana y espera la confirmación.
3. Con el pago confirmado guarda el pedido en `orders` (con la firma de la transacción) y actualiza `loyalty_cards`.
4. Otros clientes y la caja ven el pedido nuevo por el canal Realtime de `orders`.

### Estructura del proyecto

```text
src/
 ├─ app/
 │   ├─ layout.tsx        Layout raíz (fuente DM Sans, WalletContextProvider)
 │   ├─ page.tsx          Página principal: menú, carrito, pago, sellos, pedidos en vivo
 │   └─ globals.css       Tailwind + estilos artesanales
 ├─ components/
 │   └─ WalletContextProvider.tsx   Conexión a Solana Devnet y wallet adapter
 └─ lib/
     ├─ supabase.ts       Cliente y tipos (Product, LoyaltyCard, OrderRecord)
     └─ sounds.ts         Efectos de sonido con Web Audio API
public/                   Imágenes de productos y portada de La Maná
supabase/schema.sql       Esquema de referencia de la base de datos
```

## Cómo probarlo (para quienes califican)

No hace falta instalar nada: se usa el enlace de la demo en línea.

1. Abrir la demo en el navegador (escritorio o celular).
2. Instalar una wallet de Solana, por ejemplo [Phantom](https://phantom.app), y **cambiar la red a Devnet** (Ajustes → Configuración de desarrollador → Modo de prueba / Testnet).
3. Conseguir SOL de prueba gratis en https://faucet.solana.com (red Devnet).
4. En la página, pulsar **Select Wallet** y conectar la wallet.
5. Agregar productos (probar el pan de yuca: al llegar a 3 salta a 5 por $1.00) y pulsar **Pagar ~X SOL**.
6. Aprobar la transacción en la wallet. Al confirmarse aparece el mensaje de éxito, se suma **1 sello** y el pedido se muestra en **Pedidos en caja (En vivo)**.

> Los pagos son en **Devnet**: no se usa dinero real.

## Ejecución local (opcional)

Requisitos: Node.js 20+ y npm.

```bash
git clone https://github.com/RonaldoBTC-code/Gran-Cocal-solana-EC.git
cd Gran-Cocal-solana-EC
npm install
cp .env.example .env.local   # y completar los valores
npm run dev
```

Abrir http://localhost:3000.

### Variables de entorno

| Variable | Descripción |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | URL del proyecto de Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Clave pública (anon) de Supabase |
| `NEXT_PUBLIC_MERCHANT_WALLET` | Dirección de la wallet que recibe los pagos en SOL (Devnet) |
| `NEXT_PUBLIC_GOOGLE_MAPS_URL` | Enlace de Google Maps del negocio |

## Base de datos (Supabase)

Tres tablas, descritas en [`supabase/schema.sql`](supabase/schema.sql):

- `products`: catálogo (nombre, categoría, `price_usd`, `available`, imagen).
- `orders`: pedidos pagados (wallet del cliente, ítems en JSON, totales en USD y SOL, firma de la transacción).
- `loyalty_cards`: sellos por wallet (`stamps`, `total_spent_usd`, `rewards_claimed`).

## Despliegue

Supabase aloja **solo la base de datos**; la página web se publica en **Vercel**, conectada a este repositorio:

1. En https://vercel.com/new importar el repositorio `RonaldoBTC-code/Gran-Cocal-solana-EC`.
2. Framework: Next.js (se detecta solo). Antes de desplegar, cargar las 4 variables de entorno de la tabla anterior.
3. Pulsar **Deploy**. Cada `git push` a `main` publica una nueva versión automáticamente.

## Alcance y limitaciones

Es un proyecto académico / prototipo:

- Red **Devnet** y tasa SOL/USD fija (`180`); un siguiente paso sería usar una fuente de precio en vivo y Mainnet.
- Las reglas de seguridad de Supabase del prototipo permiten lectura/escritura con la clave pública. En producción, la verificación del pago y la actualización de sellos deberían hacerse en el servidor (por ejemplo, validando la firma de la transacción) y con políticas RLS más estrictas.
- El premio gratis se acumula en `rewards_claimed` y se entrega en caja; no hay canje automático en la app.

## Autor

**Ronaldo** — Tecnologías de la Información, UTEQ (Universidad Técnica Estatal de Quevedo).
