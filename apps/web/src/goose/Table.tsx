import { useEffect, useState } from 'react';
import { openRoom } from './socket.ts';
import '../party/party.css';
import '../barry/barry.css';

// For trying Who's Got the Goose? on your own (#95): `/goose/table` is a table full of phones in one window. It's only
// there on a dev server (`npm run barry`), and never in what's deployed. `?phones=6` for a bigger table.

const NAMES = ['Dave', 'Baz', 'Tom', 'Gaz', 'Kev', 'Nige', 'Trev', 'Mick'];
const phones = Math.min(8, Math.max(4, Number(new URLSearchParams(location.search).get('phones')) || 4));

let opening: Promise<string> | null = null;

export function Table() {
  const [code, setCode] = useState<string | null>(null);
  useEffect(() => {
    void (opening ??= openRoom()).then(setCode);
  }, []);
  if (!code) return <p className="quiet waiting-room">Finding the goose…</p>;
  return (
    <div className="table-of-phones">
      {NAMES.slice(0, phones).map((name, i) => (
        <iframe key={name} title={name} src={`/goose/${code}?as=${i + 1}&name=${name}`} allow="autoplay; vibrate; screen-wake-lock" />
      ))}
    </div>
  );
}
