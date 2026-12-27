import { buildForms } from './forms';

self.onmessage = (event: MessageEvent<number>) => {
  const data = buildForms(event.data);
  self.postMessage(data, { transfer: Object.values(data).map((a: Float32Array) => a.buffer as ArrayBuffer) });
};
