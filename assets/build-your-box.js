/* =========================================================================
   ORVEN · BUILD YOUR BOX
   Markup: sections/build-your-box.liquid   Styles: assets/orven.css

   1. State      → `this.picks`: the products in the box (max = box size)
   2. Picking    → "Add to box" toggles a product in/out of the box
   3. Tray       → slots, progress bar, total, button state
   4. Add to cart→ ONE POST to /cart/add.js with all items. Each item gets
                   the same hidden `_box_id`, so the cart can group them.
   ========================================================================= */

class BuildYourBox extends HTMLElement {
  connectedCallback() {
    // ---------- 1. State ----------
    this.boxSize = Number(this.dataset.boxSize) || 3;
    this.boxName = this.dataset.boxName || 'Your Orven Box';
    this.picks = []; // [{ productId, variantId, size, title, image, price }]
    this.moneyFormat = JSON.parse(this.querySelector('[data-money-format]').textContent);

    this.addButton = this.querySelector('[data-add]');
    this.errorText = this.querySelector('[data-error]');

    // ---------- 2. Picking ----------
    this.querySelectorAll('.byb-card').forEach((card) => {
      const toggle = card.querySelector('.byb-card__toggle');
      const sizeSelect = card.querySelector('.byb-card__size');

      toggle.addEventListener('click', () => this.togglePick(card));

      // Changing the size of a product that's already in the box updates it
      sizeSelect.addEventListener('change', () => {
        const pick = this.findPick(card.dataset.productId);
        if (pick) Object.assign(pick, this.readCard(card));
        this.render();
      });
    });

    // Remove from the tray (clicking the × on a filled slot)
    this.querySelector('[data-slots]').addEventListener('click', (event) => {
      const button = event.target.closest('[data-remove]');
      if (!button) return;
      this.picks = this.picks.filter((pick) => pick.productId !== button.dataset.remove);
      this.render();
    });

    // ---------- 4. Add to cart ----------
    this.addButton.addEventListener('click', () => this.addBoxToCart());

    this.render();
  }

  // Reads the chosen variant + display info from a product card
  readCard(card) {
    const select = card.querySelector('.byb-card__size');
    const option = select.options[select.selectedIndex];
    const toggle = card.querySelector('.byb-card__toggle');
    return {
      productId: card.dataset.productId,
      variantId: Number(select.value),
      size: option.textContent.trim(),
      title: toggle.dataset.title,
      image: toggle.dataset.image,
      price: Number(option.dataset.price), // in cents
    };
  }

  findPick(productId) {
    return this.picks.find((pick) => pick.productId === productId);
  }

  togglePick(card) {
    const productId = card.dataset.productId;
    if (this.findPick(productId)) {
      this.picks = this.picks.filter((pick) => pick.productId !== productId); // take it out
    } else if (this.picks.length < this.boxSize) {
      this.picks.push(this.readCard(card)); // put it in
    }
    this.render();
  }

  // ---------- 3. Tray + card states ----------
  render() {
    const full = this.picks.length === this.boxSize;

    // Cards: "In box" state, and disable the rest when the box is full
    this.querySelectorAll('.byb-card').forEach((card) => {
      const inBox = Boolean(this.findPick(card.dataset.productId));
      const toggle = card.querySelector('.byb-card__toggle');
      card.classList.toggle('is-picked', inBox);
      toggle.textContent = inBox ? 'Remove from box' : 'Add to box';
      toggle.disabled = !inBox && full;
      toggle.setAttribute('aria-pressed', inBox);
    });

    // Slots
    const slots = this.querySelector('[data-slots]');
    slots.innerHTML = '';
    for (let i = 0; i < this.boxSize; i++) {
      const pick = this.picks[i];
      const slot = document.createElement('li');
      if (pick) {
        slot.className = 'byb-slot';
        slot.innerHTML = `
          <img src="${pick.image}" alt="" width="64" height="80" loading="lazy">
          <div class="byb-slot__text"><strong>${pick.title}</strong><span>Size ${pick.size}</span></div>
          <button type="button" class="byb-slot__remove" data-remove="${pick.productId}" aria-label="Remove ${pick.title}">×</button>`;
      } else {
        slot.className = 'byb-slot byb-slot--empty';
        slot.innerHTML = `<span>${i + 1}</span>`;
      }
      slots.appendChild(slot);
    }

    // Count, progress, total, button
    const total = this.picks.reduce((sum, pick) => sum + pick.price, 0);
    this.querySelector('[data-count]').textContent = this.picks.length;
    this.querySelector('[data-progress]').style.width = `${(this.picks.length / this.boxSize) * 100}%`;
    this.querySelector('[data-total]').textContent = this.formatMoney(total);
    this.addButton.disabled = !full;
    this.addButton.textContent = full
      ? 'Add box to cart'
      : `Pick ${this.boxSize - this.picks.length} more`;
  }

  async addBoxToCart() {
    // A short unique id shared by every item in this box
    const boxId = `box-${Date.now().toString(36)}`;
    const label = `${this.boxName} #${boxId.slice(-4).toUpperCase()}`;

    const items = this.picks.map((pick) => ({
      id: pick.variantId,
      quantity: 1,
      properties: {
        _box_id: boxId,        // hidden: used to group the box in the cart
        _box_name: this.boxName,
        Box: label,            // visible at checkout + on the order, for packing
      },
    }));

    this.addButton.disabled = true;
    this.addButton.textContent = 'Adding…';
    this.errorText.hidden = true;

    try {
      const response = await fetch('/cart/add.js', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        // `sections` asks Shopify to send back fresh cart-drawer HTML too
        body: JSON.stringify({ items, sections: window.OrvenBox.sections }),
      });
      const state = await response.json();
      if (!response.ok) throw new Error(state.description || 'Could not add the box');

      this.picks = []; // start a fresh box
      this.render();
      window.OrvenBox.refreshCart(state); // open the drawer showing the box
    } catch (error) {
      this.errorText.textContent = error.message;
      this.errorText.hidden = false;
      this.render();
    }
  }

  // "₹{{amount}}" style format → "₹4,499.00"
  formatMoney(cents) {
    const amount = (cents / 100).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    return this.moneyFormat.replace(/\{\{\s*\w+\s*\}\}/, amount);
  }
}

if (!customElements.get('build-your-box')) {
  customElements.define('build-your-box', BuildYourBox);
}
