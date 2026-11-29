"use client";

import React, {
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { WalletMultiButton } from "@solana/wallet-adapter-react-ui";
import {
  LAMPORTS_PER_SOL,
  PublicKey,
  SystemProgram,
  Transaction,
} from "@solana/web3.js";
import {
  Award,
  Check,
  CheckCircle2,
  Clock,
  Droplets,
  ExternalLink,
  MapPin,
  Minus,
  Plus,
  Radio,
  ShoppingBag,
  Snowflake,
  Trash2,
  Users,
  Wallet,
} from "lucide-react";
import {
  LoyaltyCard,
  OrderRecord,
  Product,
  supabase,
} from "@/lib/supabase";
import {
  playClickSound,
  playMenuSound,
  playPaymentSuccessSound,
} from "@/lib/sounds";

const LOCAL_HERO_LA_MANA = "/la-mana-hero.jpg";
const FALLBACK_HERO_COCO =
  "https://images.unsplash.com/photo-1551887373-3c5bd224f6e2?auto=format&fit=crop&w=1200&q=85";

const GOOGLE_MAPS_URL =
  process.env.NEXT_PUBLIC_GOOGLE_MAPS_URL ||
  "https://www.google.com/maps/search/?api=1&query=El+Gran+Cocal+3+Hermanos+La+Mana+Cotopaxi+Ecuador";

const LOCAL_IMAGES: Record<string, string> = {
  cocoFrio: "/coco-frio.jpg",
  botellaAguaCoco: "/botella-agua-coco.jpg",
  fundaAguaCoco: "/funda-agua-coco.jpg",
  boloFunda: "/bolo-funda.jpg",
  heladoArtesanal: "/helados-vaso.jpg",
  panDeYuca: "/pan-de-yuca.jpg",
  chifles: "/chifles.jpg",
  sandia: "/sandia.jpg",
  aguaNatural: "/agua-natural.jpg",
  gaseosaPersonal: "/gaseosa-personal.jpg",
  gaseosaMediana: "/gaseosa-1-5l.jpg",
  gaseosaFamiliar: "/gaseosa-3l.jpg",
};

const REMOTE_FALLBACK_IMAGES: Record<string, string> = {
  cocoFrio:
    "https://images.unsplash.com/photo-1551887373-3c5bd224f6e2?auto=format&fit=crop&w=900&q=85",
  botellaAguaCoco:
    "https://images.unsplash.com/photo-1523362628745-0c100150b504?auto=format&fit=crop&w=900&q=85",
  fundaAguaCoco:
    "https://images.unsplash.com/photo-1544252890-c3e95a867cf8?auto=format&fit=crop&w=900&q=85",
  boloFunda:
    "https://images.unsplash.com/photo-1505394033641-40c6ad1178d7?auto=format&fit=crop&w=900&q=85",
  heladoArtesanal:
    "https://images.unsplash.com/photo-1570197788417-0e82375c9371?auto=format&fit=crop&w=900&q=85",
  panDeYuca:
    "https://images.unsplash.com/photo-1586444248902-2f64eddc13df?auto=format&fit=crop&w=900&q=85",
  chifles:
    "https://images.unsplash.com/photo-1613919113640-25732ec5e61f?auto=format&fit=crop&w=900&q=85",
  sandia:
    "https://images.unsplash.com/photo-1587049352846-4a222e784d38?auto=format&fit=crop&w=900&q=85",
  aguaNatural:
    "https://images.unsplash.com/photo-1560023907-5f339617ea30?auto=format&fit=crop&w=900&q=85",
  gaseosaPersonal:
    "https://images.unsplash.com/photo-1622483767028-3f66f32aef97?auto=format&fit=crop&w=900&q=85",
  gaseosaMediana:
    "https://images.pexels.com/photos/2983100/pexels-photo-2983100.jpeg?auto=compress&cs=tinysrgb&w=900",
  gaseosaFamiliar:
    "https://images.pexels.com/photos/4389678/pexels-photo-4389678.jpeg?auto=compress&cs=tinysrgb&w=900",
};

const SHORT_DESCRIPTIONS: Record<string, string> = {
  "Coco Frío Entero": "Coco verde recién abierto, bien helado",
  "Botella de Agua de Coco": "Agua de coco natural fría en botella",
  "Funda de Agua de Coco": "Funda de agua de coco con pulpa bien fría",
  "Bolo en Funda": "Bolo artesanal congelado en funda",
  "Helado Artesanal": "Helado artesanal frío listo para disfrutar",
  "Tajada de Sandía": "Sandía fresca cortada al momento",
  "Pan de Yuca": "1 a $0.25 · Salta de 3 a 5 por $1.00",
  "Funda de Chifles": "Chifles crocantes de verde en funda",
  "Agua Embotellada All Natural": "Agua purificada fría All Natural en botella",
  "Gaseosa Personal": "Botella personal bien fría",
  "Gaseosa Mediana (1.5L)": "Botella plástica de 1.5 litros bien fría",
  "Gaseosa Familiar (3L)": "Botella familiar grande de 3 litros bien fría",
};

const SOL_USD_RATE = 180;

// Suscripción vacía: sirve para saber si ya estamos en el cliente (post-hidratación).
const subscribeNoop = () => () => {};

function isPanDeYuca(name: string): boolean {
  return name.toLowerCase().includes("pan de yuca");
}

function isGaseosa(name: string): boolean {
  return name.toLowerCase().includes("gaseosa");
}

function calculateLineTotalUsd(product: Product, quantity: number): number {
  if (quantity <= 0) return 0;
  if (isPanDeYuca(product.name)) {
    const bundlesOfFive = Math.floor(quantity / 5);
    const remainder = quantity % 5;
    return Number((bundlesOfFive * 1.0 + remainder * 0.25).toFixed(2));
  }
  return Number((Number(product.price_usd) * quantity).toFixed(2));
}

function normalizeProductName(rawName: string): string {
  const clean = (rawName || "").trim();
  if (/helado/i.test(clean)) {
    return "Helado Artesanal";
  }
  if (/sand[íi]a/i.test(clean)) {
    return "Tajada de Sandía";
  }
  if (/pan de yuca/i.test(clean)) {
    return "Pan de Yuca";
  }
  if (/agua embotellada|agua natural|all natural/i.test(clean)) {
    return "Agua Embotellada All Natural";
  }
  if (/gaseosa/i.test(clean)) {
    if (/familiar|3\s*l|2l|3l/i.test(clean)) {
      return "Gaseosa Familiar (3L)";
    }
    if (/mediana|1[.,]5\s*l|1l|1\.35l/i.test(clean)) {
      return "Gaseosa Mediana (1.5L)";
    }
    return "Gaseosa Personal";
  }
  return clean;
}

function sanitizeAndDeduplicateProducts(rows: Product[]): Product[] {
  const seen = new Set<string>();
  const result: Product[] = [];

  for (const row of rows) {
    const normalizedName = normalizeProductName(row.name);
    const key = normalizedName.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);

    result.push({
      ...row,
      name: normalizedName,
      price_usd: isPanDeYuca(normalizedName) ? 0.25 : Number(row.price_usd),
    });
  }

  return result;
}

function normalizeCategory(raw: string, productName?: string): string {
  if (productName && isGaseosa(productName)) {
    return "Gaseosas";
  }
  const c = (raw || "").trim().toLowerCase();
  if (c.includes("gaseosa")) return "Gaseosas";
  if (c.includes("coco")) return "Cocos y Agua";
  if (c.includes("helado") || c.includes("fruta")) return "Helados y Frutas";
  if (c.includes("snack") || c.includes("horneado") || c.includes("bocadito")) {
    return "Snacks y Horneados";
  }
  if (c.includes("bebida")) return "Bebidas";
  return raw || "General";
}

function getImageKeyForProduct(product: Product): string {
  const name = product.name.toLowerCase();
  if (
    name.includes("coco frío") ||
    name.includes("coco entero") ||
    name.includes("coco frio")
  ) {
    return "cocoFrio";
  }
  if (name.includes("funda de agua de coco")) {
    return "fundaAguaCoco";
  }
  if (name.includes("botella de agua de coco") || name.includes("agua de coco")) {
    return "botellaAguaCoco";
  }
  if (name.includes("bolo")) {
    return "boloFunda";
  }
  if (name.includes("helado")) {
    return "heladoArtesanal";
  }
  if (name.includes("sandía") || name.includes("sandia")) {
    return "sandia";
  }
  if (name.includes("pan de yuca")) {
    return "panDeYuca";
  }
  if (name.includes("chifle")) {
    return "chifles";
  }
  if (name.includes("agua")) {
    return "aguaNatural";
  }
  if (name.includes("gaseosa")) {
    if (name.includes("familiar") || name.includes("3l") || name.includes("2l")) {
      return "gaseosaFamiliar";
    }
    if (name.includes("mediana") || name.includes("1.5l") || name.includes("1l")) {
      return "gaseosaMediana";
    }
    return "gaseosaPersonal";
  }
  return "cocoFrio";
}

function resolveShortDescription(product: Product): string {
  if (SHORT_DESCRIPTIONS[product.name]) {
    return SHORT_DESCRIPTIONS[product.name];
  }
  const firstLine = (product.description || "").split(".")[0].trim();
  return firstLine.length > 0 ? firstLine : "Producto fresco del puesto en La Maná";
}

function ProductCardImage({ product }: { product: Product }) {
  const key = getImageKeyForProduct(product);
  const baseLocal = LOCAL_IMAGES[key] || LOCAL_IMAGES.cocoFrio;
  const fallbackSrc =
    REMOTE_FALLBACK_IMAGES[key] || REMOTE_FALLBACK_IMAGES.cocoFrio;

  const candidates = useMemo(() => {
    const baseWithoutExt = baseLocal.replace(/\.[^.]+$/, "");
    return [
      baseLocal,
      `${baseWithoutExt}.png`,
      `${baseWithoutExt}.webp`,
      `${baseWithoutExt}.jpeg`,
      fallbackSrc,
    ];
  }, [baseLocal, fallbackSrc]);

  const [attempt, setAttempt] = useState<{ base: string; index: number }>({
    base: baseLocal,
    index: 0,
  });
  // Si cambia la imagen base, el intento vuelve a 0 sin usar un effect.
  const attemptIndex = attempt.base === baseLocal ? attempt.index : 0;

  const currentSrc = candidates[attemptIndex] || fallbackSrc;

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={currentSrc}
      alt={product.name}
      loading="lazy"
      onError={() => {
        if (attemptIndex < candidates.length - 1) {
          setAttempt({ base: baseLocal, index: attemptIndex + 1 });
        }
      }}
      className="h-full w-full object-cover"
    />
  );
}

export default function GranCocalPage() {
  const { connection } = useConnection();
  const { publicKey, sendTransaction } = useWallet();

  const mounted = useSyncExternalStore(
    subscribeNoop,
    () => true,
    () => false
  );
  const [heroSrc, setHeroSrc] = useState(LOCAL_HERO_LA_MANA);
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>("Todos");
  const [cart, setCart] = useState<Record<string, number>>({});
  const [loyaltyState, setLoyaltyState] = useState<LoyaltyCard | null>(null);
  const [recentOrders, setRecentOrders] = useState<OrderRecord[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [productsError, setProductsError] = useState<string | null>(null);
  const [processingTx, setProcessingTx] = useState(false);
  const [txMessage, setTxMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // El sello solo se muestra si pertenece a la wallet conectada actualmente.
  const walletAddress = publicKey ? publicKey.toBase58() : null;
  const loyalty =
    walletAddress && loyaltyState?.wallet_address === walletAddress
      ? loyaltyState
      : null;

  useEffect(() => {
    if (typeof window !== "undefined" && window.location.hash === "#menu") {
      playMenuSound();
    }
  }, []);

  useEffect(() => {
    async function loadInitialData() {
      setLoadingProducts(true);
      const { data: prodData, error: prodErr } = await supabase
        .from("products")
        .select("*")
        .eq("available", true)
        .order("name", { ascending: true });

      if (prodErr) {
        setProductsError("No cargaron los productos. Revisa la conexión.");
      } else {
        setProducts(sanitizeAndDeduplicateProducts((prodData || []) as Product[]));
        setProductsError(null);
      }
      setLoadingProducts(false);

      const { data: ordData } = await supabase
        .from("orders")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(8);

      if (ordData) setRecentOrders(ordData as OrderRecord[]);
    }

    loadInitialData();

    const channel = supabase
      .channel("orders-live")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "orders" },
        (payload) => {
          const newOrder = payload.new as OrderRecord;
          setRecentOrders((prev) => [newOrder, ...prev.slice(0, 7)]);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  useEffect(() => {
    if (!walletAddress) return;

    let cancelled = false;

    async function loadLoyalty(addr: string) {
      const { data, error } = await supabase
        .from("loyalty_cards")
        .select("*")
        .eq("wallet_address", addr)
        .maybeSingle();

      if (cancelled) return;

      if (!error && data) {
        setLoyaltyState({
          wallet_address: data.wallet_address,
          stamps: Number(data.stamps || 0),
          total_spent_usd: Number(data.total_spent_usd || 0),
          rewards_claimed: Number(data.rewards_claimed || 0),
          updated_at: data.updated_at,
        });
      } else {
        setLoyaltyState({
          wallet_address: addr,
          stamps: 0,
          total_spent_usd: 0,
          rewards_claimed: 0,
        });
      }
    }

    loadLoyalty(walletAddress);

    return () => {
      cancelled = true;
    };
  }, [walletAddress]);

  const categories = useMemo(() => {
    const unique = Array.from(
      new Set(products.map((p) => normalizeCategory(p.category, p.name)))
    );
    return ["Todos", ...unique];
  }, [products]);

  const filteredProducts = useMemo(() => {
    if (selectedCategory === "Todos") return products;
    return products.filter(
      (p) => normalizeCategory(p.category, p.name) === selectedCategory
    );
  }, [products, selectedCategory]);

  const popularProducts = useMemo(() => {
    const preferredOrder = [
      "Coco Frío Entero",
      "Funda de Agua de Coco",
      "Bolo en Funda",
      "Pan de Yuca",
    ];
    const picked: Product[] = [];
    for (const target of preferredOrder) {
      const match = products.find((p) =>
        p.name.toLowerCase().includes(target.toLowerCase())
      );
      if (match && !picked.some((item) => item.id === match.id)) {
        picked.push(match);
      }
    }
    for (const item of products) {
      if (picked.length >= 4) break;
      if (!picked.some((p) => p.id === item.id)) {
        picked.push(item);
      }
    }
    return picked.slice(0, 4);
  }, [products]);

  const cartItems = useMemo(() => {
    return Object.entries(cart)
      .filter(([, qty]) => qty > 0)
      .map(([id, quantity]) => {
        const product = products.find((p) => p.id === id);
        if (!product) return null;
        return {
          product,
          quantity,
          lineTotalUsd: calculateLineTotalUsd(product, quantity),
        };
      })
      .filter(Boolean) as {
      product: Product;
      quantity: number;
      lineTotalUsd: number;
    }[];
  }, [cart, products]);

  const totalUsd = useMemo(() => {
    return Number(
      cartItems.reduce((sum, item) => sum + item.lineTotalUsd, 0).toFixed(2)
    );
  }, [cartItems]);

  const totalSol = useMemo(() => {
    return Number((totalUsd / SOL_USD_RATE).toFixed(5));
  }, [totalUsd]);

  const addToCart = (id: string) => {
    playClickSound();
    const targetProduct = products.find((p) => p.id === id);
    setCart((prev) => {
      const current = prev[id] || 0;
      if (targetProduct && isPanDeYuca(targetProduct.name) && current === 3) {
        return { ...prev, [id]: 5 };
      }
      return { ...prev, [id]: current + 1 };
    });
  };

  const removeFromCart = (id: string) => {
    playClickSound();
    const targetProduct = products.find((p) => p.id === id);
    setCart((prev) => {
      const current = prev[id] || 0;
      const next = { ...prev };
      if (current <= 1) {
        delete next[id];
      } else if (
        targetProduct &&
        isPanDeYuca(targetProduct.name) &&
        current === 5
      ) {
        next[id] = 3;
      } else {
        next[id] = current - 1;
      }
      return next;
    });
  };

  const clearCart = () => {
    playClickSound();
    setCart({});
  };

  const handleCheckout = async () => {
    if (!publicKey) {
      setTxMessage({
        type: "error",
        text: "Conecta tu wallet en Solana Devnet para pagar.",
      });
      return;
    }
    if (cartItems.length === 0) return;

    const merchantAddress = process.env.NEXT_PUBLIC_MERCHANT_WALLET;
    if (!merchantAddress) {
      setTxMessage({
        type: "error",
        text: "Falta NEXT_PUBLIC_MERCHANT_WALLET en .env.local",
      });
      return;
    }

    setProcessingTx(true);
    setTxMessage(null);

    try {
      const lamports = Math.max(
        10000,
        Math.round(totalSol * LAMPORTS_PER_SOL)
      );
      const transaction = new Transaction().add(
        SystemProgram.transfer({
          fromPubkey: publicKey,
          toPubkey: new PublicKey(merchantAddress),
          lamports,
        })
      );

      const { blockhash, lastValidBlockHeight } =
        await connection.getLatestBlockhash("confirmed");
      transaction.recentBlockhash = blockhash;
      transaction.feePayer = publicKey;

      const signature = await sendTransaction(transaction, connection);
      await connection.confirmTransaction(
        { signature, blockhash, lastValidBlockHeight },
        "confirmed"
      );

      const walletAddr = publicKey.toBase58();
      const orderPayload = {
        customer_wallet: walletAddr,
        items: cartItems.map(({ product, quantity, lineTotalUsd }) => ({
          id: product.id,
          name: product.name,
          quantity,
          price_usd: Number((lineTotalUsd / quantity).toFixed(2)),
          line_total_usd: lineTotalUsd,
        })),
        total_usd: Number(totalUsd.toFixed(2)),
        total_sol: totalSol,
        tx_signature: signature,
        status: "confirmed",
      };

      const { error: orderError } = await supabase
        .from("orders")
        .insert(orderPayload);

      if (orderError) throw new Error(orderError.message);

      const { data: latestCard } = await supabase
        .from("loyalty_cards")
        .select("*")
        .eq("wallet_address", walletAddr)
        .maybeSingle();

      const baseStamps = Number(latestCard?.stamps ?? loyalty?.stamps ?? 0);
      const baseSpent = Number(
        latestCard?.total_spent_usd ?? loyalty?.total_spent_usd ?? 0
      );
      const baseRewards = Number(
        latestCard?.rewards_claimed ?? loyalty?.rewards_claimed ?? 0
      );

      const nextStampsRaw = baseStamps + 1;
      const earnedReward = nextStampsRaw >= 5;

      const updatedLoyalty: LoyaltyCard = {
        wallet_address: walletAddr,
        stamps: earnedReward ? 0 : nextStampsRaw,
        total_spent_usd: Number((baseSpent + totalUsd).toFixed(2)),
        rewards_claimed: baseRewards + (earnedReward ? 1 : 0),
        updated_at: new Date().toISOString(),
      };

      const { error: loyaltyError } = await supabase
        .from("loyalty_cards")
        .upsert(updatedLoyalty, { onConflict: "wallet_address" });

      if (loyaltyError) {
        throw new Error(
          `Pedido cobrado, pero falló guardar sello: ${loyaltyError.message}`
        );
      }

      setLoyaltyState(updatedLoyalty);
      clearCart();
      playPaymentSuccessSound();

      setTxMessage({
        type: "success",
        text: earnedReward
          ? "¡Pago listo en SOL! Completaste 5 sellos: te toca 1 producto gratis."
          : `¡Pago listo en SOL! Sumaste 1 sello (${updatedLoyalty.stamps}/5).`,
      });
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : "No se pudo confirmar el pago en SOL.";
      setTxMessage({ type: "error", text: msg });
    } finally {
      setProcessingTx(false);
    }
  };

  return (
    <div className="bg-artisanal-weave relative min-h-screen text-[#1E2923] selection:bg-[#9945FF]/20">
      <header className="sticky top-0 z-30 border-b border-[#E2D8C8] bg-[#FAF7F2]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <a href="#top" className="flex items-center gap-3">
            <div className="border-solana-artesanal rounded-xl p-[2px]">
              <div className="flex h-10 w-10 items-center justify-center rounded-[10px] bg-[#1E2923] font-mono text-sm font-black text-[#FAF7F2]">
                3H
              </div>
            </div>
            <div>
              <p className="text-base font-extrabold tracking-tight text-[#1E2923]">
                El Gran Cocal 3 Hermanos
              </p>
              <p className="text-xs text-[#4C5951]">
                La Maná · Cocos, bolos, pan de yuca y chifles
              </p>
            </div>
          </a>

          <nav className="hidden items-center gap-6 text-xs font-bold text-[#3B4A41] md:flex">
            <a href="#mas-pedidos" className="hover:text-[#1E2923]">
              Los más pedidos del día
            </a>
            <a
              href="#menu"
              onClick={() => playMenuSound()}
              className="hover:text-[#1E2923]"
            >
              Menú completo
            </a>
            <a href="#pedido" className="hover:text-[#1E2923]">
              Pedido y Sellos
            </a>
            <a
              href={GOOGLE_MAPS_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 hover:text-[#1E2923]"
            >
              Google Maps
              <ExternalLink className="h-3 w-3" />
            </a>
          </nav>

          <div className="flex items-center gap-2">
            {mounted ? (
              <WalletMultiButton className="!h-auto !rounded-xl !bg-[#9945FF] !px-4 !py-2.5 !text-xs !font-extrabold !leading-normal !text-white hover:!bg-[#802EE6] transition-all" />
            ) : (
              <div className="h-9 w-32 animate-pulse rounded-xl bg-[#E8DFD1]" />
            )}
          </div>
        </div>
      </header>

      <div id="top" className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6">
        <section className="grid grid-cols-1 items-center gap-8 py-8 lg:grid-cols-12 lg:py-10">
          <div className="space-y-4 lg:col-span-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#E2D8C8] bg-[#FAF7F2] px-3 py-1 text-xs font-bold text-[#1E2923]">
              <span className="h-2 w-2 rounded-full bg-[#14F195]" />
              La Maná, Cotopaxi · Paga en SOL · 5 sellos = 1 gratis
            </div>

            <h1 className="text-3xl font-black leading-tight tracking-tight text-[#1E2923] sm:text-5xl">
              Cocos helados, bolos y chifles de La Maná
            </h1>

            <p className="max-w-lg text-sm leading-relaxed text-[#4C5951] sm:text-base">
              Arma tu pedido aquí, paga al instante con SOL y suma 1 sello en tu
              wallet por cada compra. Al juntar 5 sellos te llevas un producto
              gratis.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href="#menu"
                onClick={() => playMenuSound()}
                className="rounded-xl bg-[#1E2923] px-5 py-3 text-xs font-extrabold text-[#FAF7F2] transition hover:bg-[#2F3F36] sm:text-sm"
              >
                Ver menú completo
              </a>
              <a
                href={GOOGLE_MAPS_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2D8C8] bg-[#FAF7F2] px-4 py-2.5 text-xs font-extrabold text-[#1E2923] transition hover:bg-[#F2ECE1]"
              >
                <MapPin className="h-3.5 w-3.5 text-[#2D5A3C]" />
                Cómo llegar en Maps
              </a>
              <span className="rounded-xl border border-[#E2D8C8] bg-[#FAF7F2] px-3.5 py-2.5 font-mono text-xs font-bold text-[#9945FF]">
                1 SOL ≈ ${SOL_USD_RATE} USD
              </span>
            </div>

            <div className="flex items-center gap-2.5 rounded-xl border border-[#E2D8C8] bg-[#FAF7F2] px-4 py-3 text-xs">
              <Wallet className="h-4 w-4 shrink-0 text-[#9945FF]" />
              {publicKey ? (
                <span className="font-mono font-bold text-[#1E2923]">
                  Wallet: {publicKey.toBase58().slice(0, 6)}...
                  {publicKey.toBase58().slice(-4)} ·{" "}
                  <span className="text-[#0E7C53]">
                    {loyalty?.stamps || 0}/5 sellos
                  </span>
                </span>
              ) : (
                <span className="font-medium text-[#4C5951]">
                  Conecta tu wallet para guardar tus sellos y pagar con SOL.
                </span>
              )}
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="border-solana-artesanal rounded-2xl p-[2px] shadow-sm">
              <div className="overflow-hidden rounded-[14px] bg-[#FAF7F2] p-2.5">
                <div className="aspect-[16/10] w-full overflow-hidden rounded-xl bg-[#EFE9DC]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={heroSrc}
                    onError={() => {
                      if (heroSrc !== FALLBACK_HERO_COCO) {
                        setHeroSrc(FALLBACK_HERO_COCO);
                      }
                    }}
                    alt="Vista aérea del parque central de La Maná, Cotopaxi"
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="mt-2.5 flex items-center justify-between gap-2 px-1.5 pb-1 text-xs">
                  <a
                    href={GOOGLE_MAPS_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-bold text-[#1E2923] hover:underline"
                  >
                    <MapPin className="h-3.5 w-3.5 text-[#2D5A3C]" />
                    Parque Central de La Maná, Cotopaxi · Ver en Google Maps
                  </a>
                  <span className="rounded-full bg-[#14F195]/30 px-2.5 py-0.5 font-mono font-extrabold text-[#1E2923]">
                    SOL listo
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="grid grid-cols-1 gap-4 border-y border-[#E2D8C8] py-6 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-[#E2D8C8] bg-[#FAF7F2]/95 p-4 transition hover:shadow-sm">
            <Droplets className="mb-2 h-5 w-5 text-[#1E2923]" />
            <h2 className="text-sm font-extrabold text-[#1E2923]">
              Cocos y agua fría
            </h2>
            <p className="mt-1 text-xs text-[#4C5951]">
              Cocos helados enteros, botella o funda de agua de coco y agua All
              Natural.
            </p>
          </div>

          <div className="rounded-xl border border-[#E2D8C8] bg-[#FAF7F2]/95 p-4 transition hover:shadow-sm">
            <Snowflake className="mb-2 h-5 w-5 text-[#1E2923]" />
            <h2 className="text-sm font-extrabold text-[#1E2923]">
              Bolos, pan y chifles
            </h2>
            <p className="mt-1 text-xs text-[#4C5951]">
              Bolos en funda congelados, 5 panes de yuca por $1 y chifles en
              funda.
            </p>
          </div>

          <div className="rounded-xl border border-[#E2D8C8] bg-[#FAF7F2]/95 p-4 transition hover:shadow-sm">
            <Users className="mb-2 h-5 w-5 text-[#1E2923]" />
            <h2 className="text-sm font-extrabold text-[#1E2923]">
              Los 3 hermanos
            </h2>
            <p className="mt-1 text-xs text-[#4C5951]">
              Puesto familiar en La Maná con atención directa todos los días.
            </p>
          </div>

          <div className="rounded-xl border border-[#E2D8C8] bg-[#FAF7F2]/95 p-4 transition hover:shadow-sm">
            <Award className="mb-2 h-5 w-5 text-[#9945FF]" />
            <h2 className="text-sm font-extrabold text-[#1E2923]">
              5 sellos = 1 gratis
            </h2>
            <p className="mt-1 text-xs text-[#4C5951]">
              Cada compra suma 1 sello en tu wallet. Con 5 sellos el siguiente
              sale gratis.
            </p>
          </div>
        </section>

        <section id="mas-pedidos" className="py-8">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#14F195]/25 px-2.5 py-0.5 text-[11px] font-extrabold text-[#1E2923]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#9945FF]" />
                Suma 1 sello
              </span>
              <h2 className="mt-1.5 text-2xl font-black tracking-tight text-[#1E2923]">
                Los más pedidos del día
              </h2>
            </div>
            <p className="text-xs font-medium text-[#4C5951]">
              Favoritos de La Maná listos para sumar a tu pedido
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {popularProducts.map((item) => {
              const qty = cart[item.id] || 0;
              const displayPrice =
                qty >= 5 && isPanDeYuca(item.name)
                  ? calculateLineTotalUsd(item, qty)
                  : Number(item.price_usd);
              const approxSol = (displayPrice / SOL_USD_RATE).toFixed(4);

              return (
                <div
                  key={item.id}
                  className="border-solana-artesanal rounded-2xl p-[1.5px] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
                >
                  <article className="flex h-full flex-col justify-between rounded-[14.5px] bg-[#FAF7F2] p-3.5">
                    <div>
                      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-[#EFE9DC]">
                        <ProductCardImage product={item} />
                        <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-[#FAF7F2]/95 px-2 py-0.5 text-[10px] font-extrabold text-[#1E2923]">
                          <span className="h-1.5 w-1.5 rounded-full bg-[#9945FF]" />
                          Suma 1 sello
                        </span>
                      </div>

                      <div className="mt-3">
                        <h3 className="text-sm font-extrabold text-[#1E2923]">
                          {item.name}
                        </h3>
                        <p className="mt-0.5 line-clamp-1 text-xs text-[#4C5951]">
                          {resolveShortDescription(item)}
                        </p>
                      </div>
                    </div>

                    <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#E2D8C8] pt-3">
                      <div>
                        <p className="font-mono text-base font-black text-[#1E2923]">
                          ${displayPrice.toFixed(2)}
                        </p>
                        <p className="font-mono text-[11px] font-bold text-[#9945FF]">
                          ~{approxSol} SOL
                        </p>
                      </div>

                      {qty === 0 ? (
                        <button
                          onClick={() => addToCart(item.id)}
                          className="border-solana-artesanal inline-flex items-center rounded-full p-[2px] text-xs font-extrabold transition hover:scale-[1.03]"
                        >
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#FAF7F2] px-3 py-1.5 text-[#1E2923]">
                            <Plus className="h-3.5 w-3.5 text-[#9945FF]" />
                            Agregar
                          </span>
                        </button>
                      ) : (
                        <div className="inline-flex items-center gap-1.5 rounded-full bg-[#14F195] px-2.5 py-1 text-xs font-black text-[#1E2923]">
                          <Check className="h-3.5 w-3.5 stroke-[3]" />
                          <button
                            onClick={() => removeFromCart(item.id)}
                            aria-label="Quitar uno"
                            className="flex h-5 w-5 items-center justify-center rounded-full bg-[#FAF7F2]/80 text-[#1E2923]"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="font-mono">{qty}</span>
                          <button
                            onClick={() => addToCart(item.id)}
                            aria-label="Agregar uno"
                            className="flex h-5 w-5 items-center justify-center rounded-full bg-[#1E2923] text-[#FAF7F2]"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>
                      )}
                    </div>
                  </article>
                </div>
              );
            })}
          </div>
        </section>

        <div
          id="menu"
          className="grid grid-cols-1 gap-8 pb-12 lg:grid-cols-12"
        >
          <section className="lg:col-span-8">
            <div className="border-solana-artesanal rounded-2xl p-[2px] shadow-sm">
              <div className="relative overflow-hidden rounded-[14px] bg-[#FAF7F2]/92 p-5 backdrop-blur-[2px] sm:p-6">
                <div className="relative z-10 mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-[#E2D8C8] pb-4">
                  <div>
                    <div className="mb-1 inline-flex items-center gap-1.5 rounded-full bg-[#C89D66]/20 px-2.5 py-0.5 text-[11px] font-extrabold text-[#1E2923]">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#2D5A3C]" />
                      Tradición de La Maná · Red Solana
                    </div>
                    <h2 className="text-2xl font-black tracking-tight text-[#1E2923]">
                      Menú completo
                    </h2>
                    <p className="text-xs text-[#4C5951]">
                      Elige tus cocos, helados, gaseosas o snacks del día
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {categories.map((cat) => {
                      const active = selectedCategory === cat;
                      return (
                        <button
                          key={cat}
                          onClick={() => {
                            playMenuSound();
                            setSelectedCategory(cat);
                          }}
                          className={`rounded-full px-3.5 py-1.5 text-xs font-extrabold transition ${
                            active
                              ? "bg-[#1E2923] text-[#FAF7F2]"
                              : "border border-[#E2D8C8] bg-[#FAF7F2] text-[#1E2923] hover:bg-[#F2ECE1]"
                          }`}
                        >
                          {cat}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {productsError && (
                  <div className="relative z-10 mb-4 rounded-xl border border-red-300 bg-red-50 p-4 text-xs font-bold text-red-800">
                    {productsError}
                  </div>
                )}

                {loadingProducts ? (
                  <div className="relative z-10 grid grid-cols-1 gap-5 sm:grid-cols-2 md:grid-cols-3">
                    {[1, 2, 3, 4, 5, 6].map((n) => (
                      <div
                        key={n}
                        className="h-64 animate-pulse rounded-xl border border-[#E2D8C8] bg-[#F2ECE1]"
                      />
                    ))}
                  </div>
                ) : (
                  <div className="relative z-10 grid grid-cols-1 gap-5 sm:grid-cols-2 md:grid-cols-3">
                    {filteredProducts.map((product) => {
                      const qty = cart[product.id] || 0;
                      const displayPrice =
                        qty >= 5 && isPanDeYuca(product.name)
                          ? calculateLineTotalUsd(product, qty)
                          : Number(product.price_usd);
                      const approxSol = (displayPrice / SOL_USD_RATE).toFixed(4);

                      return (
                        <div
                          key={product.id}
                          className="border-solana-artesanal rounded-2xl p-[1.5px] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
                        >
                          <article className="flex h-full flex-col justify-between rounded-[14.5px] bg-[#FAF7F2] p-3.5">
                            <div>
                              <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-[#EFE9DC]">
                                <ProductCardImage product={product} />
                                <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-[#FAF7F2]/95 px-2 py-0.5 text-[10px] font-extrabold text-[#1E2923]">
                                  <span className="h-1.5 w-1.5 rounded-full bg-[#14F195]" />
                                  Suma 1 sello
                                </span>
                              </div>

                              <div className="mt-3">
                                <h3 className="text-sm font-extrabold text-[#1E2923]">
                                  {product.name}
                                </h3>
                                <p className="mt-0.5 line-clamp-1 text-xs text-[#4C5951]">
                                  {resolveShortDescription(product)}
                                </p>
                              </div>
                            </div>

                            <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#E2D8C8] pt-3">
                              <div>
                                <p className="font-mono text-base font-black text-[#1E2923]">
                                  ${displayPrice.toFixed(2)}
                                </p>
                                <p className="font-mono text-[11px] font-bold text-[#9945FF]">
                                  ~{approxSol} SOL
                                </p>
                              </div>

                              {qty === 0 ? (
                                <button
                                  onClick={() => addToCart(product.id)}
                                  className="border-solana-artesanal inline-flex items-center rounded-full p-[2px] text-xs font-extrabold transition hover:scale-[1.03]"
                                >
                                  <span className="inline-flex items-center gap-1 rounded-full bg-[#FAF7F2] px-3 py-1.5 text-[#1E2923]">
                                    <Plus className="h-3.5 w-3.5 text-[#9945FF]" />
                                    Agregar
                                  </span>
                                </button>
                              ) : (
                                <div className="inline-flex items-center gap-1.5 rounded-full bg-[#14F195] px-2.5 py-1 text-xs font-black text-[#1E2923]">
                                  <Check className="h-3.5 w-3.5 stroke-[3]" />
                                  <button
                                    onClick={() => removeFromCart(product.id)}
                                    aria-label="Quitar uno"
                                    className="flex h-5 w-5 items-center justify-center rounded-full bg-[#FAF7F2]/80 text-[#1E2923]"
                                  >
                                    <Minus className="h-3 w-3" />
                                  </button>
                                  <span className="font-mono">{qty}</span>
                                  <button
                                    onClick={() => addToCart(product.id)}
                                    aria-label="Agregar uno"
                                    className="flex h-5 w-5 items-center justify-center rounded-full bg-[#1E2923] text-[#FAF7F2]"
                                  >
                                    <Plus className="h-3 w-3" />
                                  </button>
                                </div>
                              )}
                            </div>
                          </article>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </section>

          <aside id="pedido" className="space-y-5 lg:col-span-4">
            <div className="border-solana-artesanal rounded-2xl p-[1.5px]">
              <div className="rounded-[14.5px] bg-[#FAF7F2] p-5">
                <div className="mb-4 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <ShoppingBag className="h-4 w-4 text-[#1E2923]" />
                    <h2 className="text-sm font-extrabold text-[#1E2923]">
                      Tu pedido
                    </h2>
                  </div>
                  {cartItems.length > 0 && (
                    <button
                      onClick={clearCart}
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#4C5951] hover:text-red-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Vaciar
                    </button>
                  )}
                </div>

                {cartItems.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-[#E2D8C8] bg-[#FAF7F2] px-4 py-5 text-center text-xs text-[#4C5951]">
                    Toca &ldquo;+ Agregar&rdquo; en cualquier producto para
                    armar tu orden.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {cartItems.map(({ product, quantity, lineTotalUsd }) => (
                      <div
                        key={product.id}
                        className="flex items-center justify-between rounded-xl border border-[#E2D8C8] bg-[#FAF7F2] px-3 py-2 text-xs"
                      >
                        <div>
                          <span className="font-bold text-[#1E2923]">
                            {quantity}x {product.name}
                          </span>
                          {isPanDeYuca(product.name) && quantity >= 5 && (
                            <p className="text-[10px] font-bold text-[#0E7C53]">
                              Promo 5 por $1.00 aplicada
                            </p>
                          )}
                        </div>
                        <span className="font-mono font-extrabold text-[#1E2923]">
                          ${lineTotalUsd.toFixed(2)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                <div className="mt-4 border-t border-[#E2D8C8] pt-3.5">
                  <div className="flex items-baseline justify-between">
                    <span className="text-xs font-bold text-[#4C5951]">
                      Total
                    </span>
                    <span className="font-mono text-xl font-black text-[#1E2923]">
                      ${totalUsd.toFixed(2)}
                    </span>
                  </div>
                  <div className="mt-1 flex items-center justify-between text-xs">
                    <span className="text-[#4C5951]">Pago con SOL</span>
                    <span className="rounded-full bg-[#14F195]/30 px-2.5 py-0.5 font-mono font-extrabold text-[#1E2923]">
                      ~{totalSol} SOL
                    </span>
                  </div>
                </div>

                {txMessage && (
                  <div
                    className={`mt-3.5 flex items-start gap-2 rounded-xl p-3 text-xs font-bold ${
                      txMessage.type === "success"
                        ? "bg-[#14F195]/25 text-[#1E2923]"
                        : "bg-red-100 text-red-800"
                    }`}
                  >
                    {txMessage.type === "success" && (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#1E2923]" />
                    )}
                    <span>{txMessage.text}</span>
                  </div>
                )}

                <button
                  onClick={handleCheckout}
                  disabled={processingTx || cartItems.length === 0}
                  className="mt-4 w-full rounded-full bg-[#9945FF] px-4 py-3 text-xs font-extrabold text-white transition hover:bg-[#802EE6] disabled:cursor-not-allowed disabled:opacity-45 sm:text-sm"
                >
                  {processingTx
                    ? "Confirmando pago en SOL..."
                    : `Pagar ~${totalSol} SOL`}
                </button>
              </div>
            </div>

            <div className="rounded-xl border border-[#E2D8C8] bg-[#FAF7F2]/95 p-5">
              <div className="mb-3 flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-extrabold text-[#1E2923]">
                    Tus sellos (5 = 1 gratis)
                  </h2>
                  <p className="text-xs text-[#4C5951]">
                    Cada pago suma 1 sello a tu wallet
                  </p>
                </div>
                <span className="rounded-full bg-[#9945FF] px-2.5 py-1 font-mono text-xs font-extrabold text-white">
                  {loyalty?.stamps || 0}/5
                </span>
              </div>

              {!publicKey ? (
                <p className="rounded-xl border border-[#E2D8C8] bg-[#FAF7F2] p-3 text-xs text-[#4C5951]">
                  Conecta tu wallet para ver cuántos sellos llevas.
                </p>
              ) : (
                <>
                  <div className="grid grid-cols-5 gap-2">
                    {[1, 2, 3, 4, 5].map((step) => {
                      const active = (loyalty?.stamps || 0) >= step;
                      return (
                        <div
                          key={step}
                          className={`flex h-10 items-center justify-center rounded-xl border font-mono text-xs font-black ${
                            active
                              ? "border-[#9945FF] bg-[#14F195]/35 text-[#1E2923]"
                              : "border-[#E2D8C8] bg-[#FAF7F2] text-[#6B756E]"
                          }`}
                        >
                          {active ? "✓" : step}
                        </div>
                      );
                    })}
                  </div>
                  <div className="mt-3 flex items-center justify-between text-xs text-[#4C5951]">
                    <span>
                      Compras:{" "}
                      <strong className="font-mono text-[#1E2923]">
                        ${Number(loyalty?.total_spent_usd || 0).toFixed(2)}
                      </strong>
                    </span>
                    <span>
                      Gratis ganados:{" "}
                      <strong className="font-mono text-[#9945FF]">
                        {loyalty?.rewards_claimed || 0}
                      </strong>
                    </span>
                  </div>
                  {(loyalty?.rewards_claimed || 0) > 0 && (
                    <div className="mt-2.5 rounded-xl bg-[#14F195]/25 px-3 py-2 text-[11px] font-extrabold text-[#1E2923]">
                      Tienes {loyalty?.rewards_claimed} premio(s) gratis
                      acumulado(s) para reclamar en caja.
                    </div>
                  )}
                </>
              )}
            </div>

            <div
              id="caja"
              className="rounded-xl border border-[#E2D8C8] bg-[#FAF7F2]/95 p-5"
            >
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-sm font-extrabold text-[#1E2923]">
                  Pedidos en caja
                </h2>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#14F195]/30 px-2.5 py-0.5 text-[11px] font-extrabold text-[#1E2923]">
                  <Radio className="h-3 w-3 text-[#9945FF]" />
                  En vivo
                </span>
              </div>

              {recentOrders.length === 0 ? (
                <p className="text-xs text-[#4C5951]">
                  Todavía no hay pedidos cobrados hoy.
                </p>
              ) : (
                <div className="space-y-2">
                  {recentOrders.map((ord) => (
                    <div
                      key={ord.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-[#E2D8C8] bg-[#FAF7F2] px-3 py-2.5 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-mono font-bold text-[#1E2923]">
                          {ord.customer_wallet.slice(0, 6)}...
                          {ord.customer_wallet.slice(-4)}
                        </p>
                        <p className="truncate text-[11px] text-[#4C5951]">
                          {Array.isArray(ord.items)
                            ? ord.items
                                .map(
                                  (i: { quantity: number; name: string }) =>
                                    `${i.quantity}x ${i.name}`
                                )
                                .join(", ")
                            : "Pedido"}
                        </p>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="font-mono font-black text-[#1E2923]">
                          ${Number(ord.total_usd).toFixed(2)}
                        </p>
                        <p className="font-mono text-[10px] font-bold text-[#9945FF]">
                          {Number(ord.total_sol)} SOL
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </aside>
        </div>

        <footer className="border-t border-[#E2D8C8] py-7 text-xs text-[#4C5951]">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="space-y-1">
              <p className="text-sm font-black text-[#1E2923]">
                El Gran Cocal 3 Hermanos
              </p>
              <a
                href={GOOGLE_MAPS_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 font-bold text-[#1E2923] hover:underline"
              >
                <MapPin className="h-3.5 w-3.5 text-[#2D5A3C]" />
                La Maná, Cotopaxi, Ecuador · Abrir en Google Maps
                <ExternalLink className="h-3 w-3" />
              </a>
              <p className="flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-[#1E2923]" />
                Todos los días · 08:00 a 20:00
              </p>
            </div>
            <p className="font-mono text-[11px] text-[#4C5951]">
              Pagos en SOL · 5 sellos = 1 gratis
            </p>
          </div>
        </footer>
      </div>
    </div>
  );
}