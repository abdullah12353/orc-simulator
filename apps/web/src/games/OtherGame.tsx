/** Back to the front door (#91), for anybody who fancies the other one. It's under the first and last page of each game. */
export const OtherGame = ({ children }: { children: string }) => (
  <p className="other-game">
    <a href="/games">{children}</a>
  </p>
);
