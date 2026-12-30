import { useEffect, useState } from 'react';
import { openRoom } from './socket.ts';
import '../party/party.css';
import '../barry/barry.css';

// For trying A Pint Too Farage on your own: `/pint/table` is two phones in one window, and `?phones=3` is three. It's only
// there on a dev server (`npm run barry`), and never in what's deployed.

const NAMES = ['Dave', 'Baz', 'Tom'];
const phones = Math.min(3, Math.max(2, Number(new URLSearchParams(location.search).get('phones')) || 2));

let opening: Promise<string> | null = null;

export function Table() {
  const [code, setCode] = useState<string | null>(null);
  useEffect(() => {
    void (opening ??= openRoom()).then(setCode);
  }, []);
  if (!code) return <p className="quiet waiting-room">Getting them in…</p>;
  return (
    <div className="table-of-phones">
      {NAMES.slice(0, phones).map((name, i) => (
        <iframe key={name} title={name} src={`/pint/${code}?as=${i + 1}&name=${name}`} allow="autoplay; vibrate; screen-wake-lock" />
      ))}
    </div>
  );
}
