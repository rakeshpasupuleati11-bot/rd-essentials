// Small DOM helper: creates elements, sets attributes/properties safely, appends children.
// Plain text is always assigned via textContent, never innerHTML.
import { withBase } from './base.js';

export function el(tag, props = {}, children = []) {
  const node = document.createElement(tag);
  for (let [key, value] of Object.entries(props)) {
    if (value == null || value === false) continue;
    if (key === 'href') value = withBase(value);
    if (key === 'class') node.className = value;
    else if (key === 'text') node.textContent = value;
    else if (key === 'dataset') Object.assign(node.dataset, value);
    else if (key in node && key !== 'list') node[key] = value;
    else node.setAttribute(key, value === true ? '' : String(value));
  }
  for (const child of [].concat(children)) {
    if (child == null || child === false) continue;
    node.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
  return node;
}
