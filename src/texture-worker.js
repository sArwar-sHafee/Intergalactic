import { paintTexture } from './texture-painter.js';

self.onmessage = ({ data }) => {
  const canvas = paintTexture(data, (width, height) => new OffscreenCanvas(width, height));
  const bitmap = canvas.transferToImageBitmap();
  self.postMessage(bitmap, [bitmap]);
};
