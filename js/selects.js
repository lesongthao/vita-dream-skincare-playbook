/* Nâng cấp thẻ <select> thành popover SoftUI đồng bộ, hỗ trợ click <label>, cuộn bám neo và bàn phím đầy đủ. */
(() => {
  "use strict";
  if (typeof HTMLElement.prototype.showPopover !== "function") return;

  const controls = new WeakMap();
  const sources = new WeakMap();
  const make = (tag, className) => Object.assign(document.createElement(tag), { className });
  const menu = make("div", "glass-select-menu");
  menu.id = "glass-select-options";
  menu.setAttribute("role", "listbox");
  menu.setAttribute("popover", "manual");

  let open = null;
  let placeFrame = 0;

  function refresh(select) {
    const control = controls.get(select);
    if (!control) return;
    const { trigger, value } = control;
    const label = select.getAttribute("aria-label") || Array.from(select.labels, (l) => l.textContent.trim()).join(" ") || "Chọn mục";
    const text = select.selectedOptions[0]?.label || "Chọn một mục";
    if (value.textContent !== text) value.textContent = text;
    trigger.setAttribute("aria-label", `${label}: ${text}`);
    trigger.disabled = select.matches(":disabled");
    if (open?.control === control && value.textContent !== open.selectedText) closeMenu();
    control.label = label;
  }

  function enhance(select) {
    if (select.multiple || select.size > 1 || controls.has(select)) return;
    const wrapper = make("span", "glass-select");
    const trigger = make("button", "glass-select-trigger");
    const value = make("span", "glass-select-value");
    const chevron = make("span", "glass-select-chevron");

    trigger.type = "button";
    trigger.setAttribute("role", "combobox");
    trigger.setAttribute("aria-haspopup", "listbox");
    trigger.setAttribute("aria-controls", menu.id);
    trigger.setAttribute("aria-expanded", "false");
    chevron.setAttribute("aria-hidden", "true");
    trigger.append(value, chevron);

    select.classList.add("glass-select-source");
    select.tabIndex = -1;
    select.setAttribute("aria-hidden", "true");
    select.before(wrapper);
    wrapper.append(select, trigger);

    const control = { select, trigger, value };
    controls.set(select, control);
    sources.set(trigger, select);
    refresh(select);

    trigger.addEventListener("click", () => toggle(control));
    trigger.addEventListener("keydown", (e) => handleKeys(control, e));
    select.addEventListener("focus", () => trigger.focus({ preventScroll: true }));
    select.addEventListener("click", (e) => {
      e.preventDefault();
      toggle(control);
    });
    select.addEventListener("change", () => refresh(select));
  }

  function toggle(control) {
    if (control.trigger.disabled) return;
    control.trigger.focus({ preventScroll: true });
    if (open?.control === control) closeMenu();
    else showMenu(control);
  }

  function closeMenu() {
    if (placeFrame) {
      cancelAnimationFrame(placeFrame);
      placeFrame = 0;
    }
    if (!open) return;
    const { trigger } = open.control;
    open = null;
    trigger.setAttribute("aria-expanded", "false");
    trigger.removeAttribute("aria-activedescendant");
    if (menu.matches(":popover-open")) menu.hidePopover();
    menu.replaceChildren();
    if (menu.parentElement !== document.body) document.body.append(menu);
  }

  function showMenu(control) {
    closeMenu();
    refresh(control.select);
    const { select, trigger, label } = control;
    if (trigger.disabled || !select.options.length) return false;

    const fragment = document.createDocumentFragment();
    const options = Array.from(select.options, (option, index) => {
      const row = make("div", "glass-select-option");
      const text = make("span", "glass-select-option-label");
      const mark = make("span", "glass-select-mark");
      const disabled = option.matches(":disabled");
      row.id = `${menu.id}-${index}`;
      row.dataset.index = String(index);
      row.setAttribute("role", "option");
      row.setAttribute("aria-selected", String(option.selected));
      row.setAttribute("aria-disabled", String(disabled));
      text.textContent = option.label;
      mark.setAttribute("aria-hidden", "true");
      row.append(text, mark);
      fragment.append(row);
      return { option, row, disabled };
    });

    const owner = select.closest("dialog[open]") || document.body;
    if (menu.parentElement !== owner) owner.append(menu);
    menu.setAttribute("aria-label", label);
    menu.replaceChildren(fragment);
    open = { control, options, enabled: options.filter((i) => !i.disabled), active: null, selectedText: control.value.textContent };
    trigger.setAttribute("aria-expanded", "true");
    menu.showPopover();
    placeMenu();
    if (!open) return false;
    menu.scrollTop = 0;
    const selected = options[select.selectedIndex];
    highlight(selected && !selected.disabled ? selected : open.enabled[0]);
    return true;
  }

  function placeMenu() {
    placeFrame = 0;
    if (!open) return;
    const { trigger } = open.control;
    if (!trigger.isConnected || trigger.disabled || !trigger.getClientRects().length) {
      closeMenu();
      return;
    }
    const anchor = trigger.closest(".select-field") || trigger;
    const rect = anchor.getBoundingClientRect();
    const scrollRegion = trigger.closest(".page-content, .dialog-body")?.getBoundingClientRect();
    if (scrollRegion && (rect.bottom <= scrollRegion.top || rect.top >= scrollRegion.bottom)) {
      closeMenu();
      return;
    }

    const viewport = window.visualViewport;
    const margin = 8;
    const gap = 5;
    const minX = (viewport?.offsetLeft || 0) + margin;
    const minY = (viewport?.offsetTop || 0) + margin;
    const maxX = minX + (viewport?.width || document.documentElement.clientWidth) - margin * 2;
    const maxY = minY + (viewport?.height || document.documentElement.clientHeight) - margin * 2;
    const width = Math.min(Math.max(rect.width, 180), maxX - minX);
    const left = Math.max(minX, Math.min(rect.left, maxX - width));
    const below = maxY - rect.bottom - gap;
    const above = rect.top - minY - gap;
    menu.style.width = `${width}px`;
    const desired = Math.min(menu.scrollHeight + 2, 300);
    const showAbove = below < desired && above > below;
    const height = Math.max(0, Math.min(desired, showAbove ? above : below));
    const top = showAbove ? rect.top - height - gap : rect.bottom + gap;
    Object.assign(menu.style, { left: `${left}px`, top: `${top}px`, maxHeight: `${height}px` });
  }

  function schedulePlace() {
    if (!open || placeFrame) return;
    placeFrame = requestAnimationFrame(placeMenu);
  }

  function highlight(item, scrollInto = true) {
    if (!open || !item || item.disabled || open.active === item) return;
    open.active?.row.removeAttribute("data-active");
    open.active = item;
    item.row.setAttribute("data-active", "");
    open.control.trigger.setAttribute("aria-activedescendant", item.row.id);
    if (scrollInto) {
      const row = item.row.getBoundingClientRect();
      const panel = menu.getBoundingClientRect();
      if (row.top < panel.top + 6) menu.scrollTop += row.top - panel.top - 6;
      if (row.bottom > panel.bottom - 6) menu.scrollTop += row.bottom - panel.bottom + 6;
    }
  }

  function commit(item) {
    if (!open || !item || item.disabled) return;
    const { select, trigger } = open.control;
    const prev = select.selectedIndex;
    select.selectedIndex = item.option.index;
    closeMenu();
    refresh(select);
    trigger.focus({ preventScroll: true });
    if (select.selectedIndex !== prev) {
      select.dispatchEvent(new Event("input", { bubbles: true }));
      select.dispatchEvent(new Event("change", { bubbles: true }));
    }
  }

  function handleKeys(control, event) {
    const wasOpen = open?.control === control;
    const { key } = event;
    if (key === "Escape" && wasOpen) {
      event.preventDefault();
      closeMenu();
      control.trigger.focus({ preventScroll: true });
    } else if (key === "Tab" && wasOpen) {
      closeMenu();
    } else if (key === "Enter" || key === " ") {
      event.preventDefault();
      if (wasOpen) commit(open.active);
      else showMenu(control);
    } else if (["ArrowDown", "ArrowUp", "Home", "End"].includes(key)) {
      event.preventDefault();
      if (!wasOpen) showMenu(control);
      if (open && open.enabled.length) {
        const idx = open.enabled.indexOf(open.active);
        const next =
          key === "Home"
            ? 0
            : key === "End"
              ? open.enabled.length - 1
              : key === "ArrowDown"
                ? Math.min(idx + 1, open.enabled.length - 1)
                : Math.max(0, idx - 1);
        highlight(open.enabled[next]);
      }
    }
  }

  const optionAt = (target) => {
    const row = target.closest(".glass-select-option");
    return row ? open?.options[row.dataset.index] : null;
  };
  menu.addEventListener("pointerover", (e) => { if (e.pointerType !== "touch") highlight(optionAt(e.target), false); });
  menu.addEventListener("mousedown", (e) => { if (optionAt(e.target)) e.preventDefault(); });
  menu.addEventListener("click", (e) => commit(optionAt(e.target)));

  document.addEventListener("pointerdown", (e) => {
    if (!open || menu.contains(e.target) || open.control.trigger.contains(e.target)) return;
    if (open.control.select.labels && [...open.control.select.labels].some((l) => l.contains(e.target))) return;
    closeMenu();
  }, true);
  document.addEventListener("scroll", (e) => {
    if (!open || e.target === menu) return;
    schedulePlace();
  }, true);
  window.addEventListener("resize", schedulePlace);
  window.visualViewport?.addEventListener("resize", schedulePlace);
  window.visualViewport?.addEventListener("scroll", schedulePlace);

  function enhanceAll(root = document) {
    root.querySelectorAll("select:not(.glass-select-source)").forEach(enhance);
  }

  window.GlassSelect = { enhanceAll, refresh, closeMenu, source: (el) => sources.get(el) };
})();
