import type { ElementTree, Rect } from '../../structural/types.js';

/**
 * A TextInput without a `value` prop (uncontrolled) keeps what was typed in the native view, where the in-app tree cannot read it. The
 * screen can: take the text of the field from the UI dump (`uia`, the uiautomator tree of the same screen). An empty field shows there
 * what Android announces for it instead of a value: its placeholder (the hint) or, for a field without one, its accessible name (the
 * content description). Neither is a value (Finora, run 50702843977: the empty "From" date field read as typed "From").
 */
export function fieldTexts(tree: ElementTree, uia: ElementTree): void {
  const inside = (a: { rect: Rect }, b: { rect: Rect }) => {
    const x = a.rect.x + a.rect.w / 2;
    const y = a.rect.y + a.rect.h / 2;
    return x >= b.rect.x && x <= b.rect.x + b.rect.w && y >= b.rect.y && y <= b.rect.y + b.rect.h;
  };
  for (const it of tree.items) {
    const l = it.look;
    if (it.role !== 'textbox' || !l || l.value !== '') continue;
    const on = uia.items.find((u) => u.role === 'textbox' && u.text && (inside(u, it) || inside(it, u)));
    if (!on || on.text === l.placeholder?.text || (it.name !== '' && on.text === it.name)) continue;
    l.value = on.text;
    l.valueFrom = 'screen';
    if (l.runs?.[0]) l.runs[0].text = on.text;
    it.text = on.text;
  }
}
