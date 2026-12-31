import { OtherGame } from './OtherGame.tsx';
import '../party/party.css';
import './games.css';

/** For anybody with an old link to a game that's shut (./shut.ts). */
export const ShutPage = () => (
  <main className="page front party front-door">
    <h1 className="nameplate-title">Orc Nonsense</h1>
    <h2 className="headline">Shut for repairs</h2>
    <p className="shut-sign">This one’s being put right. An orc’s looking at it, so it could be a while.</p>
    <OtherGame>See what’s open</OtherGame>
  </main>
);
