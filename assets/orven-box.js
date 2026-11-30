/* =========================================================================
   ORVEN · BOX HELPERS (loaded on every page from layout/theme.liquid)

   1. OrvenBox.refreshCart(state)  → re-renders the cart drawer + cart icon
      after a cart change, or reloads the /cart page
   2. <orven-box-remove>           → "Remove box" button in the cart; removes
      every line that shares the same _box_id in ONE request

   Used by: snippets/orven-box-header.liquid, assets/build-your-box.js
   ========================================================================= */

window.OrvenBox = {
  // Sections Shopify should re-render for us (same ids Dawn's drawer uses)
  sections: ['cart-drawer', 'cart-icon-bubble'],

  // `state` is the JSON returned by /cart/add.js or /cart/update.js
  // when we pass `sections: OrvenBox.sections`.
  refreshCart(state) {
    const drawer = document.querySelector('cart-drawer');
    const onCartPage = window.location.pathname.startsWith('/cart');

    if (drawer && !onCartPage && state.sections) {
      drawer.renderContents(state); // Dawn's own method: swaps HTML and opens the drawer
      drawer.classList.toggle('is-empty', state.item_count === 0); // Dawn hides drawer items while .is-empty
    } else if (onCartPage) {
      window.location.reload();
    } else {
      window.location.href = '/cart';
    }
  },
};

class OrvenBoxRemove extends HTMLElement {
  connectedCallback() {
    this.button = this.querySelector('button');
    this.button.addEventListener('click', () => this.removeBox());
  }

  async removeBox() {
    const boxId = this.dataset.boxId;
    this.button.disabled = true;
    this.button.textContent = 'Removing…';

    try {
      // 1. Find every line in this box
      const cart = await fetch('/cart.js').then((res) => res.json());
      const updates = {};
      cart.items
        .filter((item) => item.properties && item.properties._box_id === boxId)
        .forEach((item) => (updates[item.key] = 0)); // quantity 0 = remove

      // 2. Remove them all in one request and get fresh cart HTML back
      const state = await fetch('/cart/update.js', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ updates, sections: window.OrvenBox.sections }),
      }).then((res) => res.json());

      window.OrvenBox.refreshCart(state);
    } catch (error) {
      console.error('Could not remove box', error);
      this.button.disabled = false;
      this.button.textContent = 'Remove box';
    }
  }
}

if (!customElements.get('orven-box-remove')) {
  customElements.define('orven-box-remove', OrvenBoxRemove);
}
