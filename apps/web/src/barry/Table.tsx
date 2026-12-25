import { useEffect, useState } from 'react';
import { openRoom } from './socket.ts';
import '../party/party.css';
import './barry.css';

// For trying Where's Barry? on your own (#89): `/barry/table` is a table full of phones in one window. It's only there
// under `npm run barry`, and never in what's deployed. `?phones=6` for a bigger table.

const NAMES = ['Dave', 'Baz', 'Tel', 'Kev', 'Gaz', 'Nige', 'Trev', 'Mick'];
const phones = Math.min(8, Math.max(3, Number(new URLSearchParams(location.search).get('phones')) || 4));

let opening: Promise<string> | null = null;

export function Table() {
  const [code, setCode] = useState<string | null>(null);
  useEffect(() => {
    void (opening ??= openRoom()).then(setCode);
  }, []);
  if (!code) return <p className="quiet waiting-room">Unlocking…</p>;
  return (
    <div className="table-of-phones">
      {NAMES.slice(0, phones).map((name, i) => (
        <iframe key={name} title={name} src={`/barry/${code}?as=${i + 1}&name=${name}${i === 0 ? '&opened' : ''}`} allow="autoplay; vibrate; screen-wake-lock" />
      ))}
    </div>
  );
}
