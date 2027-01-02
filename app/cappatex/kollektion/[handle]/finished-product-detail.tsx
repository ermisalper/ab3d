"use client";
/* Shopify-Produktbilder kommen als dynamische CDN-Adressen; kein next/image-Loader im Worker. */
/* eslint-disable @next/next/no-img-element */
import { useState } from "react";
import Link from "next/link";
import { customerColor, customerProductType } from "../../display-names";
import type { ShopifyCatalogProduct } from "../../../shopify-catalog";
import { PRODUCT_IMAGE_SIZES, shopifyImageSrcSet } from "../../../shop-image";
import {
  defaultOptionSelection, formatProductPrice, optionValueExists, productOptions, selectOption, variantForSelection,
} from "../../finished-products";

/**
 * Produktseite eines fertigen CAPPATEX-Artikels im eigenen Frontend.
 * Der Kauf fertiger Artikel ist noch nicht freigeschaltet: Es gibt hier bewusst keinen Link in den
 * Shopify-Onlineshop und keinen Checkout. Der Bestellweg kommt aus dem Backend (Codex-Auftrag K-10).
 */
export default function FinishedProductDetail({ product }: { product: ShopifyCatalogProduct }) {
  const options = productOptions(product);
  const [selection, setSelection] = useState(() => defaultOptionSelection(product));
  const variant = variantForSelection(product, selection);
  const image = variant?.image || product.image;
  const imageAlt = variant?.imageAlt || product.imageAlt;
  const srcSet = shopifyImageSrcSet(image);
  return <article className="cx-product" aria-labelledby="cx-product-title">
    <div className="cx-product-media">
      {image ? <img src={image} srcSet={srcSet} sizes={srcSet ? PRODUCT_IMAGE_SIZES.detail : undefined} alt={imageAlt} width="1000" height="1000" decoding="async" />
        : <p className="cx-product-noimage">Für diesen Artikel liegt noch kein Produktbild vor.</p>}
    </div>
    <div className="cx-product-copy">
      <p className="cx-kicker">{customerProductType(product.category)}</p>
      <h1 id="cx-product-title">{product.name}</h1>
      <p className="cx-product-price" aria-live="polite">
        {variant ? formatProductPrice(variant.price, variant.currency) : "Diese Kombination gibt es nicht."}
      </p>
      {options.map(option => option.values.length > 1
        ? <fieldset className="product-choice-group" key={option.name}>
          <legend>{option.label}</legend>
          <div className="size-options">{option.values.map(value => {
            const exists = optionValueExists(product, selection, option.name, value);
            return <button type="button" key={value} className={selection[option.name] === value ? "active" : ""}
              aria-pressed={selection[option.name] === value}
              onClick={() => setSelection(current => selectOption(product, current, option.name, value))}>
              {customerColor(value)}{!exists && <small>andere Kombination</small>}
            </button>;
          })}</div>
        </fieldset>
        : <p className="cx-product-fixed" key={option.name}><span>{option.label}</span> <b>{customerColor(option.values[0])}</b></p>)}
      <p className="cx-product-availability" role="status">
        {!variant ? "Bitte eine vorhandene Kombination wählen." : variant.available ? "" : "Zurzeit nicht verfügbar."}
      </p>
      <div className="cx-product-order">
        <p><b>Noch nicht bestellbar.</b></p>
        <div className="cx-product-actions">
          <Link className="button primary" href="/cappatex/kontakt">Frage zum Artikel</Link>
          <Link className="button secondary" href="/cappatex#studio">Eigenes Motiv gestalten</Link>
        </div>
      </div>
      {product.description && <details className="cx-product-details"><summary>Produktdetails</summary><p className="cx-product-description">{product.description}</p></details>}
      {product.leadTime !== "Angabe im Checkout" && <p className="cx-product-fixed"><span>Fertigung</span> <b>{product.leadTime}</b></p>}
    </div>
  </article>;
}
