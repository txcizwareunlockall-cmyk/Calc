import { useEffect, useState, type ReactNode } from 'react';
import { useWide } from './hooks';
/** A small menu that opens when you tap it. On a computer they start open. */
export function Fold({ title, note, open, children }: { title: string; note?: string; open?: boolean; children: ReactNode }) { const wide = useWide(), [o, setO] = useState(open || wide); useEffect(() => { if (wide) setO(true) }, [wide]); return <details className="fold" open={o} onToggle={e => setO(e.currentTarget.open)}><summary><b>{title}</b>{note && <span>{note}</span>}</summary><div>{children}</div></details> }
