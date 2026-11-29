const assets = new URL('../assets/', import.meta.url);
let manifest;

export function loadSprite(name) {
  const image = new Image();
  manifest ??= fetch(new URL('ASSETS.md', assets))
    .then((response) => response.ok ? response.text() : '')
    .catch(() => '');
  const filename = name + '.png';
  manifest.then((entries) => {
    if (entries.includes('`' + filename + '`')) image.src = new URL(filename, assets).href;
  });
  return image;
}

export function drawSprite(ctx, image, x, y, size) {
  if (!image.complete || image.naturalWidth === 0) return false;
  ctx.drawImage(image, x - size / 2, y - size / 2, size, size);
  return true;
}
