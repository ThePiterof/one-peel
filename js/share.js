// Links and posting. No accounts, no server: everything lives after the "#".
export const HOME = 'https://thepiterof.github.io/one-peel/';
export const base = () => location.protocol === 'https:' && !/claude|anthropic/.test(location.hostname) ? location.origin + location.pathname : HOME;
// Some previews block downloads; the picture button hides itself there.
export const canDownload = !/claude|anthropic/.test(globalThis.location?.hostname);
export const linkTo = (o) => base() + '#' + new URLSearchParams(Object.entries(o).filter(([, v]) => v !== '' && v != null));
export const readLink = () => Object.fromEntries(new URLSearchParams(location.hash.slice(1)));
export const postUrl = (text, url) => 'https://x.com/intent/tweet?' + new URLSearchParams({ text, url });

// How X counts: most Latin text is 1, emoji and other scripts are 2, any link is 23.
export function postLength(text) {
  let n = 0;
  for (const { segment } of new Intl.Segmenter('en', { granularity: 'grapheme' }).segment(text)) {
    if (/\p{Extended_Pictographic}/u.test(segment)) { n += 2; continue; }
    for (const ch of segment) { const c = ch.codePointAt(0); n += c <= 4351 || (c >= 8192 && c <= 8205) || (c >= 8208 && c <= 8223) || (c >= 8242 && c <= 8247) ? 1 : 2; }
  }
  return n;
}

export async function copyText(text, button, [yes, no] = ['Copied', 'Could not copy']) {
  let ok = true;
  try { await navigator.clipboard.writeText(text); } catch {
    const t = document.createElement('textarea'); t.value = text; document.body.append(t); t.select();
    ok = document.execCommand('copy'); t.remove();
  }
  if (button) { const was = button.dataset.label || button.textContent; button.dataset.label = was; button.textContent = ok ? yes : no; setTimeout(() => { button.textContent = was; delete button.dataset.label; }, 1500); }
  return ok;
}

// Hand a picture to the phone's share sheet, where Instagram is one of the choices.
// Instagram has been reported to offer Stories only when the title is blank and there is no text or link.
export const canSharePicture = (file) => matchMedia('(pointer: coarse)').matches && !!navigator.canShare?.({ files: [file] });
export async function sharePicture(file) {
  try { await navigator.share({ files: [file], title: '' }); return true; } catch (e) { return e.name === 'AbortError'; } // closing the sheet is not a failure
}
