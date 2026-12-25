import { useEffect, useRef } from 'react';
import type { Client } from '../types';
import { Engine } from '../sim/engine';
import { portrait } from '../render/scene';
const cache = new Map<number, Engine>();
export function Portrait({ client, engine, size, yaw = -24, pitch, target, start, frame }: { client?: Client; engine?: Engine | null; size: number; yaw?: number; pitch?: number; target?: boolean; start?: boolean; frame?: { len: Float32Array; tint: Float32Array } }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => { let e = engine ?? undefined; if (!e && client) { e = cache.get(client.id); if (!e) { e = new Engine(client); cache.set(client.id, e); if (cache.size > 34) cache.delete(cache.keys().next().value!) } } if (e && ref.current) portrait(ref.current, e, { yaw, pitch, target, start, size, frame }) }, [client, engine, size, yaw, pitch, target, start, frame]);
  return <canvas ref={ref} style={{ width: size, height: size }} role="img" aria-label={target ? 'Blueprint of the finished cut' : 'Client'} />;
}
