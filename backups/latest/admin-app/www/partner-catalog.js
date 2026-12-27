(function (global) {
  "use strict";

  function absoluteUrl(value, baseUrl) {
    if (typeof value !== "string" || !value.trim()) return "";
    try {
      var url = new URL(value.trim(), baseUrl);
      return url.protocol === "https:" || url.protocol === "http:" ? url.href : "";
    } catch (e) {
      return "";
    }
  }

  function text(value) {
    return String(value == null ? "" : value).replace(/<[^>]*>/g, "").trim();
  }

  function priceFrom(value) {
    var number = Number(String(value == null ? "" : value).replace(/[^\d.]/g, ""));
    return Number.isFinite(number) && number > 0 ? number : 0;
  }

  function normalizeProduct(item, baseUrl) {
    if (!item || typeof item !== "object") return null;
    var variant = Array.isArray(item.variants) ? item.variants[0] : null;
    var offer = Array.isArray(item.offers) ? item.offers[0] : item.offers;
    var image = item.image;
    if (Array.isArray(image)) image = image[0];
    if (image && typeof image === "object") image = image.url || image.src;
    if (!image && item.images) {
      image = Array.isArray(item.images) ? item.images[0] : item.images;
      if (image && typeof image === "object") image = image.url || image.src;
    }
    if (!image && variant) image = variant.image && (variant.image.src || variant.image.url);

    var name = text(item.name || item.title || item.product_title);
    var price = priceFrom(item.price || item.sale_price || item.salePrice ||
      (variant && (variant.price || variant.sale_price)) ||
      (offer && (offer.price || offer.lowPrice)) ||
      item["g:price"]);
    var imageUrl = absoluteUrl(image, baseUrl);
    var productUrl = absoluteUrl(item.url || item.link || item.permalink || item.handle, baseUrl);
    if (!productUrl && item.handle) {
      try { productUrl = new URL("products/" + item.handle, baseUrl).href; } catch (e) {}
    }
    if (!name || !price) return null;
    return {
      key: String(item.id || item.sku || item.handle || productUrl || name).slice(0, 240),
      name: name.slice(0, 240),
      price: price,
      mrp: priceFrom(item.compare_at_price || item.compareAtPrice || item.mrp ||
        (variant && (variant.compare_at_price || variant.compareAtPrice)) ||
        (offer && offer.highPrice)),
      imageUrl: imageUrl,
      url: productUrl
    };
  }

  function fromJson(data, baseUrl) {
    var result = [];
    var seen = new Set();
    function visit(value, depth) {
      if (!value || depth > 8) return;
      if (Array.isArray(value)) {
        value.forEach(function (entry) { visit(entry, depth + 1); });
        return;
      }
      if (typeof value !== "object") return;
      var types = value["@type"];
      if ((types === "Product" || (Array.isArray(types) && types.indexOf("Product") !== -1)) ||
          value.title || value.name || value.product_title) {
        var product = normalizeProduct(value, baseUrl);
        if (product && !seen.has(product.key)) {
          seen.add(product.key);
          result.push(product);
        }
      }
      ["@graph", "products", "items", "results", "data", "catalog", "product", "itemListElement"].forEach(function (key) {
        if (value[key] && value[key] !== value) visit(value[key], depth + 1);
      });
    }
    visit(data, 0);
    return result;
  }

  function fromXml(xml, baseUrl) {
    var doc = new DOMParser().parseFromString(xml, "application/xml");
    if (doc.querySelector("parsererror")) return [];
    return Array.from(doc.querySelectorAll("item, entry")).map(function (node) {
      var field = function (names) {
        for (var i = 0; i < names.length; i++) {
          var found = node.getElementsByTagName(names[i])[0];
          if (found) return found.textContent || found.getAttribute("url") || "";
        }
        return "";
      };
      var link = node.querySelector("link");
      var product = normalizeProduct({
        name: field(["title"]),
        price: field(["g:price", "price", "sale_price"]),
        image: field(["g:image_link", "image_link", "image"]),
        url: (link && (link.textContent || link.getAttribute("href"))) || ""
      }, baseUrl);
      return product;
    }).filter(Boolean);
  }

  function fromHtml(html, baseUrl) {
    var doc = new DOMParser().parseFromString(html, "text/html");
    var structured = [];
    doc.querySelectorAll('script[type="application/ld+json"]').forEach(function (script) {
      try { structured = structured.concat(fromJson(JSON.parse(script.textContent), baseUrl)); } catch (e) {}
    });
    if (structured.length) return structured;

    var cards = Array.from(doc.querySelectorAll(
      '[itemtype*="Product"], .product-card, .product-item, [data-product-id]'
    ));
    var products = cards.map(function (card) {
      var title = card.querySelector('[itemprop="name"], .product-title, .product__title, [data-product-title]');
      var price = card.querySelector('[itemprop="price"], .price, .product-price, [data-price]');
      var image = card.querySelector('img[itemprop="image"], img.product-image, img');
      var link = card.querySelector('a[href]');
      return normalizeProduct({
        name: title && (title.getAttribute("content") || title.textContent),
        price: price && (price.getAttribute("content") || price.getAttribute("data-price") || price.textContent),
        image: image && (image.getAttribute("src") || image.getAttribute("data-src") || image.getAttribute("srcset")),
        url: link && link.getAttribute("href")
      }, baseUrl);
    }).filter(Boolean);
    if (products.length) return products;

    var titleMeta = doc.querySelector('meta[property="og:title"], meta[name="twitter:title"]');
    var imageMeta = doc.querySelector('meta[property="og:image"], meta[name="twitter:image"]');
    var priceMeta = doc.querySelector('meta[property="product:price:amount"], meta[property="og:price:amount"]');
    var pageProduct = normalizeProduct({
      name: titleMeta && titleMeta.content,
      image: imageMeta && imageMeta.content,
      price: priceMeta && priceMeta.content,
      url: baseUrl
    }, baseUrl);
    return pageProduct ? [pageProduct] : [];
  }

  function sourceUrls(input) {
    var url = new URL(input);
    if (url.protocol !== "http:" && url.protocol !== "https:") throw new Error("Catalog URL must use HTTP or HTTPS.");
    if (url.username || url.password) throw new Error("Catalog URL must not contain credentials.");
    var urls = [url.href];
    if (!/\.json(?:$|\?)/i.test(url.href) && !/\.xml(?:$|\?)/i.test(url.href)) {
      var origin = url.origin;
      urls.push(new URL("/products.json?limit=250", origin).href);
      urls.push(new URL("/collections/all/products.json?limit=250", origin).href);
    }
    return urls;
  }

  async function fetchProducts(input) {
    var urls = sourceUrls(input);
    var errors = [];
    for (var i = 0; i < urls.length; i++) {
      try {
        var controller = new AbortController();
        var timer = setTimeout(function () { controller.abort(); }, 12000);
        var response;
        try {
          response = await fetch(urls[i], {
            mode: "cors",
            credentials: "omit",
            headers: { Accept: "application/json, application/ld+json, application/xml, text/html" },
            signal: controller.signal
          });
        } finally {
          clearTimeout(timer);
        }
        if (!response.ok) {
          errors.push(response.status + " from " + new URL(urls[i]).host);
          continue;
        }
        var body = await response.text();
        if (body.length > 12 * 1024 * 1024) throw new Error("Catalog feed exceeds the 12 MB limit.");
        var type = response.headers.get("content-type") || "";
        var products = [];
        if (/json/i.test(type) || /\.json(?:$|\?)/i.test(urls[i])) {
          try { products = fromJson(JSON.parse(body), urls[i]); } catch (e) {
            if (i === urls.length - 1) throw new Error("The catalog returned invalid JSON.");
          }
        } else if (/xml|rss|atom/i.test(type) || /\.xml(?:$|\?)/i.test(urls[i])) {
          products = fromXml(body, urls[i]);
        } else {
          products = fromHtml(body, urls[i]);
        }
        if (products.length) return products;
      } catch (error) {
        errors.push(error && error.message ? error.message : "Feed request failed.");
      }
    }
    throw new Error("No products could be read. Use a public CORS-enabled JSON/XML feed, Shopify products feed, or a storefront with Product JSON-LD. Protected Amazon, Flipkart, and ONDC catalogs require an authorized partner feed or server-side connector. " + errors.slice(-2).join(" "));
  }

  function productId(sourceId, key) {
    var input = sourceId + ":" + key;
    var hash = 2166136261;
    for (var i = 0; i < input.length; i++) {
      hash ^= input.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    return "PARTNER_" + (hash >>> 0).toString(36).toUpperCase();
  }

  global.VegaPartnerCatalog = {
    fetchProducts: fetchProducts,
    productId: productId
  };
})(window);
