// What the ministers are asked about in Spin or Sink (./spin.ts). Three answers each: what's true, spin, and a whopper.
// The truth's got to be as daft as the other two, or there's nothing to work out. The two leaks each rule one out: the
// first says it isn't the spin, and the second says it isn't the whopper.

export interface Topic {
  id: string;
  /** "Minister, …" */
  about: string;
  says: [truth: string, spin: string, whopper: string];
  leaks: [notSpin: string, notWhopper: string];
}

export const TOPICS: readonly Topic[] = [
  {
    id: 'ferries',
    about: 'the new ferry company',
    says: ['It’s got everything but a ferry.', 'It’s got one ferry. It’s inflatable.', 'It’s got nine ferries and a submarine.'],
    leaks: ['Nothing they own is inflatable. We poked it.', 'There’s no submarine. We asked the sea.'],
  },
  {
    id: 'hospitals',
    about: 'the forty new hospitals',
    says: ['Thirty-nine of them are the same shed.', 'Six of them are finished, and one’s got a roof.', 'We’ve built sixty. Two of them float.'],
    leaks: ['Nobody’s seen a roof.', 'Nothing floats. Not even the plans.'],
  },
  {
    id: 'bus',
    about: 'the number on the side of the bus',
    says: ['It was the bus’s phone number.', 'It was right, but it was in goblin money.', 'It was right, and we’ve sent it twice.'],
    leaks: ['No goblins were consulted.', 'Nothing’s been sent. Not even a card.'],
  },
  {
    id: 'fish',
    about: 'our fish',
    says: ['They’ve been told they’re British. They didn’t react.', 'They’re happier. One of them winked.', 'They’ve all voted for us, by post.'],
    leaks: ['No fish has winked.', 'No fish has ever used the post.'],
  },
  {
    id: 'potholes',
    about: 'the potholes',
    says: ['We’ve renamed them. They’re ponds.', 'We’ve filled one, with a smaller pothole.', 'We’ve filled them all in, and sold the leftovers to France.'],
    leaks: ['Not a single one’s been filled.', 'France hasn’t bought anything.'],
  },
  {
    id: 'railway',
    about: 'the very fast railway',
    says: ['It goes from a field to a different bit of the field.', 'It’ll reach the edge of town by your grandchildren’s funeral.', 'It’s finished. It’s so fast you missed it.'],
    leaks: ['It’s never getting to any town.', 'It isn’t finished. It’s barely started.'],
  },
  {
    id: 'passports',
    about: 'the new blue passports',
    says: ['They’re made abroad, and they’re black.', 'They’re blue if you squint and believe.', 'They’re so blue that other countries salute.'],
    leaks: ['Squinting doesn’t help. We’ve all tried.', 'Nobody has ever saluted one.'],
  },
  {
    id: 'minister',
    about: 'the Minister for Common Sense',
    says: ['He’s stuck in a revolving door.', 'He’s resigned, but only from Tuesdays.', 'He’s been made a saint. By himself.'],
    leaks: ['He hasn’t resigned from any day of the week.', 'No saints have been made. We rang.'],
  },
  {
    id: 'trade',
    about: 'the big new trade deal',
    says: ['We give them everything, and they send us a hat.', 'It’s with an island. The island doesn’t know yet.', 'It’s with everybody, for ever, and they pay for lunch.'],
    leaks: ['It’s not with an island.', 'We’re paying for our own lunch.'],
  },
  {
    id: 'rivers',
    about: 'what’s in the rivers',
    says: ['Technically it’s a soup now.', 'It’s mostly water. Well, it’s wet.', 'It’s cleaner than the stuff in bottles, and there’s more of it.'],
    leaks: ['“Mostly water” didn’t get past the lawyers.', 'A man drank some. He’s not well enough to say it’s clean.'],
  },
  {
    id: 'party',
    about: 'the gathering in the garden',
    says: ['It was a work event. The work was a conga.', 'There was cheese, but nobody enjoyed it.', 'There was no party, no garden and no Tuesday.'],
    leaks: ['Somebody definitely enjoyed the cheese.', 'There was a garden. We’ve got photos of him being sick in it.'],
  },
  {
    id: 'budget',
    about: 'the budget',
    says: ['It was written on a lettuce, and the lettuce has gone off.', 'It adds up, if you leave out the sums.', 'There’s a hundred billion left over, in a biscuit tin.'],
    leaks: ['It doesn’t add up whatever you leave out.', 'We’ve seen the biscuit tin. It’s got sewing in it.'],
  },
  {
    id: 'flights',
    about: 'the Rwanda scheme',
    says: ['The plane’s been to the end of the runway and back. It cost a hospital.', 'The first flight’s this spring. We’re not saying which spring.', 'It’s been a triumph, and it’s made a profit in duty free.'],
    leaks: ['There’s no flight this spring, or any spring.', 'It’s made no money. The duty free was one Twix, and the pilot had it.'],
  },
  {
    id: 'levelling',
    about: 'levelling up',
    says: ['We’ve given every town a bench. It’s the same bench.', 'It’s going well in places we haven’t been to.', 'It’s finished. The whole country’s now flat.'],
    leaks: ['It’s not going well anywhere. We went.', 'There are still hills. We’ve walked into one.'],
  },
  {
    id: 'bananas',
    about: 'bendy bananas',
    says: ['It turns out they were always allowed.', 'We’ve bent some ourselves, out of principle.', 'They’re now so bendy they come back when you throw them.'],
    leaks: ['No minister has personally bent a banana.', 'We threw one. It’s still in the hedge.'],
  },
  {
    id: 'queue',
    about: 'the lorry queue',
    says: ['It’s got its own postcode, and it’s voting for the other lot.', 'It’s moving. One of the drivers moved house.', 'There’s no queue. It’s a very long parade.'],
    leaks: ['Nothing’s moved, and nobody’s moved house.', 'It’s not a parade. There’s no brass band, and everybody’s crying.'],
  },
  {
    id: 'oven',
    about: 'the oven-ready deal',
    says: ['It was oven-ready. We haven’t got an oven.', 'It’s in the oven. The oven’s in Belgium.', 'We’ve eaten it, and it was delicious.'],
    leaks: ['Nothing of ours is in Belgium.', 'Nobody’s eaten anything. You can hear their stomachs.'],
  },
  {
    id: 'moat',
    about: 'your moat',
    says: ['The taxpayer’s cleaned it. The taxpayer’s nan did it with a spoon.', 'It’s not a moat. It’s a wet corridor.', 'It’s for the ducks, and the ducks have written to thank us.'],
    leaks: ['It’s a moat. Stop calling it a corridor.', 'The ducks have written, but it wasn’t to say thank you.'],
  },
];
