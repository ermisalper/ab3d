"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import AssistantChat from "./assistant-chat";
import CartDrawer from "./shop-cart-drawer";
import { ProductCollection, QuickProductModal } from "./shop-product-ui";
import { FaqSection, HERO_POSTER_QUERY, MaterialsSection, PlansSection, ShopFooter, ShopHero, StudioTeaser, TrustBar } from "./shop-sections";
import { AB3D_CART_STORAGE_KEY, restoreCart, serializeCart } from "./shop-cart-storage";
import { defaultProductSelection, type ProductSelection } from "./shop-types";
import SiteHeader from "./site-header";
import { productPrice, productVariant, type Product } from "./products";

type HeroBoot = { booted: boolean; timers: number[] };

/** Loads the hero 3D viewer once per mount; the eye-catcher turn stops after 12 s, and not at all with reduced motion. */
function bootHeroViewer(boot: HeroBoot) {
  if (boot.booted) return;
  boot.booted = true;
  const viewers = document.querySelectorAll<HTMLElement>(".hero-model-wrap model-viewer[auto-rotate]");
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) viewers.forEach((viewer) => viewer.removeAttribute("auto-rotate"));
  // A short turn is enough as an eye-catcher; endless rotation keeps the GPU/CPU busy and drains phone batteries.
  else viewers.forEach((viewer) => viewer.addEventListener("load", () => { boot.timers.push(window.setTimeout(() => viewer.removeAttribute("auto-rotate"), 12000)); }, { once: true }));
  void import("@google/model-viewer");
}

export default function ShopExperience({ user, products }: { user: { displayName: string; email: string } | null; products: Product[] }) {
  const [filter, setFilter] = useState("Alle");
  const [cart, setCart] = useState<Record<string, number>>({});
  const [selections, setSelections] = useState<Record<string, ProductSelection>>({});
  const [cartOpen, setCartOpen] = useState(false);
  const [cartStep, setCartStep] = useState<"cart" | "checkout">("cart");
  const [quickProduct, setQuickProduct] = useState<Product | null>(null);
  const [hero3dLive, setHero3dLive] = useState(false);
  const heroBoot = useRef<HeroBoot>({ booted: false, timers: [] });
  const [checkoutError, setCheckoutError] = useState("");
  const [checkoutBusy, setCheckoutBusy] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const progressRef = useRef<HTMLDivElement>(null);
  const [cartRestored, setCartRestored] = useState(false);

  const categories = useMemo(() => ["Alle", ...Array.from(new Set(products.map((product) => product.category)))], [products]);
  const shownProducts = filter === "Alle" ? products : products.filter((product) => product.category === filter);
  const cartCount = Object.values(cart).reduce((sum, quantity) => sum + quantity, 0);
  const subtotal = useMemo(
    () => products.reduce((sum, product) => {
      const selection = selections[product.id] || defaultProductSelection(product);
      return sum + productPrice(product, selection.size, selection.color) * (cart[product.id] || 0);
    }, 0),
    [cart, selections, products],
  );
  const shipping = subtotal >= 80 || subtotal === 0 ? 0 : 9;
  const total = subtotal + shipping;

  useEffect(() => {
    // Gespeicherten Warenkorb erst nach dem Laden übernehmen (kein Hydrationsunterschied).
    const timer = window.setTimeout(() => {
      let raw: string | null = null;
      try { raw = window.localStorage.getItem(AB3D_CART_STORAGE_KEY); } catch { raw = null; }
      const restored = restoreCart(raw, products);
      setCart((current) => Object.keys(current).length ? current : restored.cart);
      setSelections((current) => ({ ...restored.selections, ...current }));
      setCartRestored(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [products]);

  useEffect(() => {
    if (!cartRestored) return;
    try { window.localStorage.setItem(AB3D_CART_STORAGE_KEY, serializeCart({ cart, selections })); } catch { /* Speicher nicht verfügbar: Warenkorb bleibt nur in diesem Tab. */ }
  }, [cart, selections, cartRestored]);

  useEffect(() => {
    // Ältere Links auf das frühere Studio der Startseite führen zur eigenen Studio-Seite.
    if (window.location.hash === "#studio") window.location.replace("/studio");
  }, []);

  useEffect(() => {
    // The 3D library (≈260 KB + 1.1 MB model) is not needed for the first paint. Desktop loads it once the browser is idle;
    // phones keep the still image until the customer taps "In 3D drehen" (B-15).
    const boot = heroBoot.current;
    const start = () => { bootHeroViewer(boot); setHero3dLive(true); };
    const stopTimers = () => boot.timers.forEach((timer) => window.clearTimeout(timer));
    const phone = window.matchMedia(HERO_POSTER_QUERY);
    if (phone.matches) {
      // Turning the phone to landscape (wider than the breakpoint) hides the still image, so start the 3D view then.
      const onChange = (event: MediaQueryListEvent) => { if (!event.matches) start(); };
      phone.addEventListener("change", onChange);
      return () => { phone.removeEventListener("change", onChange); stopTimers(); };
    }
    const hasIdle = typeof window.requestIdleCallback === "function"; // Safari < 18 has no requestIdleCallback
    const handle = hasIdle ? window.requestIdleCallback(start, { timeout: 2500 }) : window.setTimeout(start, 1200);
    return () => { stopTimers(); if (hasIdle) window.cancelIdleCallback(handle); else window.clearTimeout(handle); };
  }, []);

  const activateHero3d = () => {
    bootHeroViewer(heroBoot.current);
    setHero3dLive(true);
    // The button disappears after the tap; keep keyboard focus in the 3D area instead of dropping it to the page start.
    window.requestAnimationFrame(() => document.querySelector<HTMLElement>(".hero-product-stage")?.focus({ preventScroll: true }));
  };

  useEffect(() => {
    const elements = document.querySelectorAll<HTMLElement>("[data-reveal]");
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      }
    }, { threshold: 0.12, rootMargin: "0px 0px -35px" });
    elements.forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, [filter]);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (progressRef.current) progressRef.current.style.transform = `scaleX(${max > 0 ? window.scrollY / max : 0})`;
    };
    const onScroll = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        update();
        frame = 0;
      });
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  useEffect(() => {
    document.body.style.overflow = cartOpen || quickProduct ? "hidden" : "";
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setCartOpen(false);
        setQuickProduct(null);
      }
    };
    if (cartOpen || quickProduct) window.addEventListener("keydown", closeOnEscape);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", closeOnEscape);
    };
  }, [cartOpen, quickProduct]);

  const selectionFor = (product: Product) => selections[product.id] || defaultProductSelection(product);

  const updateSelection = (product: Product, patch: Partial<ProductSelection>) => {
    setSelections((current) => ({ ...current, [product.id]: { ...(current[product.id] || defaultProductSelection(product)), ...patch } }));
  };

  const addToCart = (product: Product) => {
    setSelections((current) => current[product.id] ? current : { ...current, [product.id]: defaultProductSelection(product) });
    setCart((current) => ({ ...current, [product.id]: (current[product.id] || 0) + 1 }));
    setQuickProduct(null);
    setCartStep("cart");
    setCartOpen(true);
  };

  const changeQuantity = (id: string, delta: number) => {
    setCart((current) => {
      const next = Math.max(0, (current[id] || 0) + delta);
      const updated = { ...current, [id]: next };
      if (!next) delete updated[id];
      return updated;
    });
  };

  const setCheckoutStep = (step: "cart" | "checkout") => {
    if (step === "checkout") {
      setCheckoutError("");
      setTermsAccepted(false);
    }
    setCartStep(step);
  };

  const startShopifyCheckout = async () => {
    if (!termsAccepted || checkoutBusy) return;
    setCheckoutBusy(true);
    setCheckoutError("");
    try {
      const items = products.filter((product) => cart[product.id]).map((product) => {
        const selection = selectionFor(product);
        return {
          productHandle: product.handle,
          variantId: productVariant(product, selection.size, selection.color)?.id,
          quantity: cart[product.id],
        };
      });
      const response = await fetch("/api/shopify/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items, termsAccepted }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Der sichere Checkout konnte nicht vorbereitet werden.");
      const checkoutUrl = new URL(data.checkoutUrl);
      if (checkoutUrl.protocol !== "https:") throw new Error("Der sichere Checkout konnte nicht geöffnet werden.");
      window.location.assign(checkoutUrl.toString());
    } catch (error) {
      setCheckoutError(error instanceof Error ? error.message : "Der sichere Checkout konnte nicht vorbereitet werden.");
      setCheckoutBusy(false);
    }
  };

  const closeOverlays = () => {
    setCartOpen(false);
    setQuickProduct(null);
  };

  return (
    <main id="main-content">
      <div className="scroll-progress" ref={progressRef} />
      <SiteHeader area="objects" userName={user?.displayName} cartCount={cartCount} onCartOpen={() => { setCartStep("cart"); setCartOpen(true); }} />
      <ShopHero productCount={products.length} live3d={hero3dLive} onActivate3d={activateHero3d} />
      <TrustBar />
      <ProductCollection categories={categories} filter={filter} products={shownProducts} selectionFor={selectionFor} onFilter={setFilter} onSelect={updateSelection} onQuickView={setQuickProduct} onAdd={addToCart} />
      <StudioTeaser />
      <MaterialsSection />
      <PlansSection signedIn={Boolean(user)} />
      <FaqSection />
      <ShopFooter />

      <CartDrawer open={cartOpen} step={cartStep} cart={cart} products={products} subtotal={subtotal} shipping={shipping} total={total} termsAccepted={termsAccepted} checkoutBusy={checkoutBusy} checkoutError={checkoutError} selectionFor={selectionFor} onClose={() => setCartOpen(false)} onStep={setCheckoutStep} onQuantity={changeQuantity} onTerms={setTermsAccepted} onCheckout={startShopifyCheckout} />
      {quickProduct && <QuickProductModal product={quickProduct} selection={selectionFor(quickProduct)} onClose={() => setQuickProduct(null)} onSelect={(patch) => updateSelection(quickProduct, patch)} onAdd={() => addToCart(quickProduct)} />}
      {(cartOpen || quickProduct) && <button type="button" className="overlay" onClick={closeOverlays} aria-label="Dialog schliessen" />}
      <AssistantChat signedIn={Boolean(user)} />
    </main>
  );
}
