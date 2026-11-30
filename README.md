# Orven × Dawn: Shopify theme with "Build your box"

Dawn 16.2 rebranded as **The House of Orven** (gothic streetwear), with a no-app **Build your box** feature.

- **Store:** https://orven-build-your-box.myshopify.com (password: `rtauta`)
- **Box page:** `/pages/build-your-box`
- **No apps.** Everything is theme code (Liquid, CSS, plain JS).

The first commit is untouched Dawn, so `git diff` against it shows exactly what changed.

---

## Build your box: how it works

1. **Pick** (`sections/build-your-box.liquid` + `assets/build-your-box.js`)
   The shopper toggles up to 3 products into the box and picks a size for each. A tray (sticky sidebar on desktop, bottom bar on phone) shows the slots, a progress bar and the total. The button stays disabled until the box is full.
2. **One click → one request**
   `POST /cart/add.js` with an `items` array. Every item gets the same line-item properties:
   - `_box_id`: hidden (starts with `_`), used to group the items
   - `_box_name`: hidden, shown as the box title in the cart
   - `Box`: visible, e.g. "Your Orven Box #KTX8", so the box also shows at checkout and on the order for packing

   The request also asks for `sections: ['cart-drawer', 'cart-icon-bubble']`, so the cart drawer opens with fresh HTML straight away.
3. **Cart shows one box** (`sections/main-cart-items.liquid`, `snippets/cart-drawer.liquid`)
   The cart loops over groups: normal items first, then one group per `_box_id`. Each box prints a header row (`snippets/orven-box-header.liquid`) with the box name, piece count, box total and a **Remove box** button. Items in a box show "Qty 1 · in box" instead of the quantity picker, so the box can't be broken by accident.
4. **Remove box** (`assets/orven-box.js`)
   `<orven-box-remove>` finds every line with that `_box_id` and sets them all to 0 in a single `/cart/update.js` call.

## Where to find things

| What | File |
|---|---|
| Brand colours (5 schemes), fonts, drawer cart | `config/settings_data.json` |
| All Orven styling (numbered sections) | `assets/orven.css` |
| Logo + favicon fallback | `sections/header.liquid`, `layout/theme.liquid`, `assets/orven-logo-*.png` |
| Announcement bar + header layout | `sections/header-group.json` |
| Mobile menu "Build your box" card | `snippets/header-drawer.liquid` (search `ORVEN`) |
| Footer content | `sections/footer-group.json` |
| Homepage order | `templates/index.json` |
| Homepage sections | `sections/orven-hero`, `orven-marquee`, `orven-box-promo`, `orven-categories`, `orven-story` |
| Box builder | `sections/build-your-box.liquid`, `assets/build-your-box.js`, `templates/page.build-your-box.json` |
| Box grouping in cart | `snippets/orven-box-header.liquid` + the `ORVEN BOX` blocks in `main-cart-items.liquid` / `cart-drawer.liquid` |
| Remove-box + drawer refresh | `assets/orven-box.js` |

Every Orven change in Dawn's own files is wrapped in a comment that starts with `ORVEN`.

## Store setup (admin, no code)
- Products: Orven's 24 products imported by CSV (Products → Import)
- Page: "Build your box" using the `build-your-box` template
- Main menu: Home · Shop all · Build your box · Hoodies · Jeans · Contact (Hoodies/Jeans use Shopify's built-in `/collections/types?q=` pages)
- Dawn's sample snowboard products are set to draft
