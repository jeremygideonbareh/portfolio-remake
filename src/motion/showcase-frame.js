// Bounds of the three devices in the day and night studio photos.
const DESKTOP_DEVICES = { left: .186, right: .736, top: .564, bottom: .735 };
const PORTRAIT_DEVICES = { left: .087, right: .815, top: .64, bottom: .782 };

function fitOffset(offset, photoSize, viewportSize) {
  if (photoSize <= viewportSize) return (viewportSize - photoSize) / 2;
  return Math.min(0, Math.max(viewportSize - photoSize, offset));
}

export function showcaseFrame(viewport, background, photo, { portrait, zoom, still = false }) {
  const { left, right, top, bottom } = portrait ? PORTRAIT_DEVICES : DESKTOP_DEVICES;
  const width = viewport.clientWidth;
  const height = viewport.clientHeight;
  const photoWidth = photo.offsetWidth || width;
  const photoHeight = photo.offsetHeight || height;
  const backgroundWidth = background.offsetWidth || width;
  const backgroundHeight = background.offsetHeight || height;
  const headerClearance = Math.max(height * .16, Math.min(90, height * .33));
  const bottomClearance = height * .09;
  const availableHeight = height - headerClearance - bottomClearance;
  const scale = Math.min(
    zoom,
    width * .88 / (photoWidth * (right - left)),
    Math.min(availableHeight, height * (still ? .47 : .72)) / (photoHeight * (bottom - top)),
  );
  const scaledWidth = photoWidth * scale;
  const scaledHeight = photoHeight * scale;
  const halfDevicesHeight = scaledHeight * (bottom - top) / 2;
  const centerY = Math.max(
    headerClearance + halfDevicesHeight,
    Math.min(height - bottomClearance - halfDevicesHeight, height * (still ? .73 : .55)),
  );
  const leftEdge = fitOffset(width / 2 - scaledWidth * (left + right) / 2, scaledWidth, width);
  const topEdge = fitOffset(centerY - scaledHeight * (top + bottom) / 2, scaledHeight, height);
  // GSAP scales the centered photograph about the background's 50% / 75% origin.
  return {
    x: leftEdge - (backgroundWidth - scaledWidth) / 2,
    y: topEdge - backgroundHeight * (.75 - .25 * scale) + scaledHeight / 2,
    scale,
  };
}
