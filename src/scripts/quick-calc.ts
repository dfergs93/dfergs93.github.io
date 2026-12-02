// The quick view: a calculator's fields, live result, source and a link to the
// full page, built from the module's declared fields (the same definitions the
// stage 3 pages and the stage 4 assistant use). Nothing typed is kept or sent.
//
// It is the short form (owner, 2026-11-25): no field hints or notes on the advice,
// which belong on the page; and it keeps its shape as you use it, so fields that
// don't apply are disabled in place, not hidden.

import { calculatorLink } from '../../shared/topics/urls.ts';
import { applies, choiceList, parseField, toggleChoice, type Calculator, type ChoiceField, type Choices, type Field, type NumberField, type Outcome, type Values } from '../../shared/calculators/types.ts';

let serial = 0;
const COPY_FEEDBACK_MS = 2000;

/** Copies `text`; true if the browser allowed it. Never throws (locked-down browsers refuse). */
async function copyText(text: string): Promise<boolean> {
  try {
    if (!navigator.clipboard?.writeText) return false;
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

function el<K extends keyof HTMLElementTagNameMap>(tag: K, className: string, text?: string): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function renderOutcome(result: HTMLElement, outcome: Outcome): void {
  if (outcome.status !== 'ok') {
    result.replaceChildren(el('span', 'quick-message', outcome.message));
    return;
  }
  const line = el('span', 'quick-line');
  line.append(el('span', outcome.textHeadline ? 'quick-headline quick-headline-text' : 'quick-headline', outcome.headline));
  if (outcome.label) line.append(el('span', 'quick-label', outcome.label));
  const parts: HTMLElement[] = outcome.subject ? [el('span', 'quick-subject', outcome.subject), line] : [line];
  if (outcome.note) parts.push(el('span', 'quick-note', outcome.note));
  if (outcome.details.length) {
    const details = el('span', 'quick-details');
    details.append(...outcome.details.map((d) => el('span', '', d)));
    parts.push(details);
  }
  result.replaceChildren(...parts);
}

/** A number field: label, input (named by its key) and unit. */
function numberField(rootId: string, field: NumberField): { row: HTMLElement; input: HTMLInputElement } {
  const id = `${rootId}-${field.key}`;
  const label = el('label', 'quick-field-label', field.label);
  label.htmlFor = id;
  const input = el('input', 'quick-input');
  Object.assign(input, {
    type: 'number',
    id,
    name: field.key,
    inputMode: 'decimal',
    autocomplete: 'off',
    min: String(field.min),
    max: String(field.max),
    step: String(field.step),
    placeholder: field.placeholder,
  });
  input.dataset.key = field.key;
  const row = el('div', 'quick-field');
  row.append(label, input, el('span', 'quick-unit', field.unit));
  return { row, input };
}

/**
 * A choice field: a fieldset of radio buttons drawn as segments; nothing preselected. A
 * choose-all-that-apply field gets checkboxes, drawn the same way.
 */
function choiceField(rootId: string, field: ChoiceField): { row: HTMLFieldSetElement; radios: HTMLInputElement[] } {
  const row = el('fieldset', 'quick-choice');
  // The quick view shows no hints, so a choose-all-that-apply field says so in its legend (final review, 1b).
  row.append(el('legend', 'quick-field-label', field.multiple ? `${field.label} (all that apply)` : field.label));
  const options = el('div', 'quick-options');
  // An optional field gets a leading "None", ticked at the start: radios can't be unticked.
  const all = field.optional && !field.multiple ? [{ value: '', label: 'None' }, ...field.options] : field.options;
  const radios = all.map((option) => {
    const radio = el('input', '');
    Object.assign(radio, { type: field.multiple ? 'checkbox' : 'radio', name: `${rootId}-${field.key}`, value: option.value });
    radio.dataset.key = field.key;
    if (field.optional && option.value === '') radio.checked = true;
    const label = el('label', 'quick-option');
    label.append(radio, el('span', '', option.label));
    options.append(label);
    return radio;
  });
  row.append(options);
  return { row, radios };
}

/**
 * A quick view for `calc`; `fullUrl` is the resource's full page. On that page itself (a topic
 * page whose calculator has no chart) `fullLink: false` leaves the link out.
 */
export function createQuickCalc(calc: Calculator, fullUrl: string, opts: { fullLink?: boolean } = {}): HTMLElement {
  const root = el('div', 'quick-calc');
  root.id = `quick-${calc.id}-${++serial}`;
  root.setAttribute('role', 'group');
  root.setAttribute('aria-label', `${calc.title} calculator`);

  const inputs = new Map<string, HTMLInputElement>();
  /** Each choice field's radios (or checkboxes), in option order. */
  const radios = new Map<string, HTMLInputElement[]>();
  const multiples = new Map<string, ChoiceField>();
  // Each field's wrapper and the control to disable while the field doesn't apply.
  const wrappers: { field: Field; wrapper: HTMLElement; control: HTMLFieldSetElement | HTMLInputElement }[] = [];
  for (const group of calc.groups) {
    const block = el('div', 'quick-group');
    if (group.label) block.append(el('p', 'quick-group-label', group.label));
    for (const field of group.fields) {
      const wrapper = el('div', 'quick-item');
      let control: HTMLFieldSetElement | HTMLInputElement;
      if (field.kind === 'choice') {
        const built = choiceField(root.id, field);
        wrapper.append(built.row);
        radios.set(field.key, built.radios);
        if (field.multiple) multiples.set(field.key, field);
        control = built.row;
      } else {
        const built = numberField(root.id, field);
        wrapper.append(built.row);
        inputs.set(field.key, built.input);
        control = built.input;
      }
      block.append(wrapper);
      wrappers.push({ field, wrapper, control });
    }
    root.append(block);
  }

  const result = el('output', 'quick-result');
  result.setAttribute('aria-live', 'polite');
  const source = el('p', 'quick-source', calc.citation.short);
  source.title = calc.citation.full;
  const copy = el('button', 'quick-copy', 'Copy');
  copy.type = 'button';
  // Hidden by visibility, not `hidden`, so it keeps its place and the foot doesn't reflow.
  copy.classList.add('is-idle');
  const full = el('a', 'quick-full', calc.link?.text ?? 'Full calculator →');
  // A rebuilt topic page opens at its Calculator section.
  full.href = calc.link?.href ?? calculatorLink(fullUrl);
  const actions = el('span', 'quick-actions');
  actions.append(copy);
  if (opts.fullLink !== false) actions.append(full);
  const foot = el('div', 'quick-foot');
  foot.append(source, actions);

  let report: string | undefined;
  let resetCopy: ReturnType<typeof setTimeout> | undefined;
  copy.addEventListener('click', async () => {
    if (!report) return;
    const ok = await copyText(report);
    copy.textContent = ok ? 'Copied' : "Couldn't copy";
    clearTimeout(resetCopy);
    resetCopy = setTimeout(() => (copy.textContent = 'Copy'), COPY_FEEDBACK_MS);
  });
  root.append(result, foot);

  // A choose-all-that-apply field's value is its ticked boxes' values joined by commas, in option order.
  const choices = (): Choices =>
    Object.fromEntries([...radios].map(([key, group]) => [key, group.filter((r) => r.checked).map((r) => r.value).join(',') || undefined]));

  /**
   * A box of a choose-all-that-apply field was ticked or unticked: as on the topic page, an
   * `alone` option (None) unticks the others and any other unticks it.
   */
  const settleBoxes = (box: HTMLInputElement) => {
    const field = multiples.get(box.dataset.key!);
    if (!field) return;
    const boxes = radios.get(field.key)!;
    // The list before this click: the other ticked boxes, and this one if it was ticked.
    const before = boxes.filter((b) => b !== box && b.checked).map((b) => b.value);
    if (!box.checked) before.push(box.value);
    const after = choiceList(field, toggleChoice(field, before.join(','), box.value));
    for (const b of boxes) b.checked = after.includes(b.value);
  };

  // Disable what doesn't apply, in place, and clear it, so a choice that no longer applies
  // is never reused silently. Choices can depend on earlier choices, so repeat until
  // nothing changes.
  const applyConditions = (): Choices => {
    for (;;) {
      const chosen = choices();
      let cleared = false;
      for (const { field, wrapper, control } of wrappers) {
        const on = applies(field, chosen);
        control.disabled = !on;
        wrapper.classList.toggle('is-off', !on);
        if (on) continue;
        for (const radio of radios.get(field.key) ?? []) if (radio.checked) (radio.checked = false), (cleared = true);
        const input = inputs.get(field.key);
        if (input && input.value) (input.value = ''), (cleared = true);
      }
      if (!cleared) return chosen;
    }
  };

  // A number input the browser can't read reports '', which parseField treats as empty.
  const values = (): Values => Object.fromEntries([...inputs].map(([key, input]) => [key, parseField(input.value)]));

  const update = (changed?: string) => {
    const chosen = applyConditions();
    const outcome = calc.compute(values(), changed, chosen);
    if (outcome.status === 'ok' && outcome.fill) {
      for (const [key, value] of Object.entries(outcome.fill)) {
        const input = inputs.get(key);
        if (input) input.value = value;
      }
    }
    renderOutcome(result, outcome);
    report = outcome.status === 'ok' ? outcome.report : undefined;
    copy.classList.toggle('is-idle', !report);
  };

  root.addEventListener('input', (e) => {
    if (!(e.target instanceof HTMLInputElement)) return;
    if (e.target.type === 'checkbox') settleBoxes(e.target);
    update(e.target.dataset.key);
  });
  update();
  return root;
}
