// Barry's advice (#89). Every call after the first comes with some, on a beer mat. It's always terrible, he's
// always sure of it, and whoever picks up has to follow it for the whole call. Nothing here asks anyone to
// put on an accent, touch anybody, drink, or leave his seat for long.

export interface Tip {
  id: string;
  /** How Barry puts it. `{mate}` is one of the others. */
  says: string;
  /** What it comes to. This is what the table catches him out on. */
  rule: string;
}

export const TIPS: readonly Tip[] = [
  // Things he mustn't say.
  { id: 'yes', says: 'Never say yes and never say no. She can smell a yes.', rule: 'No “yes” and no “no”.' },
  { id: 'name', says: 'Whatever you do, don’t say my name. It sets her off.', rule: 'Don’t say “Barry”.' },
  { id: 'um', says: 'No umming. An um’s a confession.', rule: 'No ums and no ers.' },
  { id: 'he', says: 'Don’t say “he”. He who? Exactly.', rule: 'Don’t say “he”, “him” or “his”.' },
  { id: 'laugh', says: 'Don’t laugh. If you laugh, I’ve got to go home.', rule: 'Don’t laugh.' },
  { id: 'letter', says: 'Don’t say anything that starts with an S. That’s how she knows.', rule: 'No words that start with S.' },
  { id: 'the', says: 'Leave out every “the”. Saves time.', rule: 'Don’t say “the”.' },
  { id: 'three', says: 'Three words. She can’t hang you with three words.', rule: 'Three words an answer. No more, no less.' },

  // Things he's got to say.
  { id: 'respect', says: 'Start with “with respect”. Then she knows there isn’t any.', rule: 'Start every answer with “with respect”.' },
  { id: 'number', says: 'Give her a number. Numbers calm her down.', rule: 'A big, exact number in every answer.' },
  { id: 'question', says: 'Only answer with a question. Did I get where I am with answers?', rule: 'Only answer in questions.' },
  { id: 'cheese', says: 'Name a cheese every time. It shows you’re serious.', rule: 'A cheese in every answer.' },
  { id: 'elves', says: 'Blame the elves. Nobody’s ever checked.', rule: 'It’s always the elves’ fault.' },
  { id: 'valley', says: 'It’s the next valley’s fault. Everything is, if you dig.', rule: 'It’s always the next valley’s fault.' },
  { id: 'voted', says: 'Finish on “and that’s what we voted for”. She can’t argue with democracy.', rule: 'End every answer with “and that’s what we voted for”.' },
  { id: 'transition', says: 'Say “transition period”. Nobody knows what it means. That’s the beauty of it.', rule: 'Get “transition period” into every answer.' },
  { id: 'sovereignty', says: 'Say “sovereignty”. It’s like “abracadabra”, but legal.', rule: 'Get “sovereignty” into every answer.' },
  { id: 'compliment', says: 'Say something nice about her, every time. And mean it. She’ll know.', rule: 'A compliment for Susan in every answer.' },
  { id: 'good', says: 'Only give her good news. “Good news, Susan. There’s been a fire.”', rule: 'Start every answer with “Good news, Susan”.' },
  { id: 'rhyme', says: 'Make it rhyme. Nobody’s ever been told off by a poem.', rule: 'Every answer has to rhyme.' },
  { id: 'repeat', says: 'Say her question back to her first. It’s bought me nine years, that.', rule: 'Repeat her question before you answer it.' },
  { id: 'goose', says: 'Get a goose in. People stop asking once there’s a goose.', rule: 'A goose in every answer.' },
  { id: 'swear', says: 'Swear on something. Never the same thing twice.', rule: 'Swear on something different every time.' },
  { id: 'third', says: 'Use your own name a lot. It makes you sound innocent.', rule: 'Call yourself by your own name. Never “I”.' },
  { id: 'long', says: 'Use the longest word you’ve got. Doesn’t matter which.', rule: 'One enormous word in every answer.' },
  { id: 'animal', says: 'Tell her what animal it was like. “Like a swan, Susan.” Works every time.', rule: 'Say what animal it was like, every time.' },
  { id: 'spell', says: 'Spell something out for her. It sounds like paperwork.', rule: 'Spell out one word in every answer.' },
  { id: 'reasons', says: 'Give her three reasons. Two’s a lie and four’s an essay.', rule: 'Three reasons for everything.' },
  { id: 'agree', says: 'Always agree with her. Then say the opposite.', rule: 'Say “You’re right, Susan”. Then tell her she isn’t.' },
  { id: 'war', says: 'Bring up the war. Don’t say which.', rule: 'Mention the war every time. Don’t say which.' },
  { id: 'weather', says: 'Get on to the weather as fast as you can, and stay there.', rule: 'Every answer ends up at the weather.' },
  { id: 'pies', says: 'Work a pie into it. That’s just good manners.', rule: 'A different pie in every answer.' },

  // Ways to say it.
  { id: 'posh', says: 'Be posh. She never swears at posh.', rule: 'Posh voice, the whole call.' },
  { id: 'whisper', says: 'Whisper. She’ll think it’s a library.', rule: 'Whisper the whole call.' },
  { id: 'news', says: 'Do it like the ten o’clock news. She trusts the news.', rule: 'You’re reading the news.' },
  { id: 'breath', says: 'Be out of breath. Shows you’ve been looking for me.', rule: 'You’ve just run up a hill.' },
  { id: 'tears', says: 'Cry. Nobody questions a man who’s crying.', rule: 'You’re in tears, the whole call.' },
  { id: 'machine', says: 'Be an answering machine. That got me through the whole of last year.', rule: 'You’re an answering machine. Keep going.' },
  { id: 'sing', says: 'Sing it. She can’t interrupt a chorus.', rule: 'Sing every answer.' },
  { id: 'football', says: 'Talk like a football manager who’s just lost six nil.', rule: 'You’re a football manager, and you’ve just lost.' },
  { id: 'slow', says: 'Go slow. Really slow. She’ll nod off.', rule: 'Half speed. Every word.' },
  { id: 'doctor', says: 'Do it like a doctor. “You might want to sit down for this.”', rule: 'You’re a doctor with bad news.' },
  { id: 'satnav', says: 'Talk like a satnav. Nobody rows with a satnav. I do. But nobody normal.', rule: 'You’re a satnav.' },
  { id: 'sofa', says: 'Sell her a sofa while you’re on. I know a bloke.', rule: 'Answer her, but sell her a sofa.' },
  { id: 'racing', says: 'Do it like the horse racing. She’ll never keep up.', rule: 'You’re commentating on a horse race.' },
  { id: 'wizard', says: 'Be a wizard. They never give a straight answer and nobody minds.', rule: 'You’re a wizard. Prophecies only.' },
  { id: 'speech', says: 'Do it like a wedding speech. Thank the bridesmaids.', rule: 'It’s a wedding speech. Thank somebody every time.' },
  { id: 'story', says: 'Tell it like a bedtime story. “Once upon a time, there was a skip.”', rule: 'It’s a bedtime story.' },
  { id: 'spy', says: 'You’re a spy, and somebody’s listening. Somebody is. It’s Susan.', rule: 'You’re a spy, and the line isn’t safe.' },
  { id: 'wildlife', says: 'Do it like one of them wildlife programmes. I’m the animal.', rule: 'It’s a wildlife programme. Barry’s the animal.' },
  { id: 'robot', says: 'Be a robot. They can’t lie. It’s in the instructions.', rule: 'You’re a robot.' },
  { id: 'police', says: 'Do it like a copper with a notebook. “I was proceeding.”', rule: 'You’re a policeman, reading from his notebook.' },
  { id: 'recipe', says: 'Say it like a recipe. Start by warming the oven.', rule: 'Every answer’s a recipe.' },
  { id: 'crossbow', says: 'Talk like there’s a bloke with a crossbow behind you. There might be.', rule: 'Somebody’s stood behind you, making you say this.' },
  { id: 'poorly', says: 'Tell her you’re poorly. Get worse as it goes on.', rule: 'You’re poorly, and you get worse with every answer.' },
  { id: 'lift', says: 'Talk like you’re stuck in a lift with somebody you don’t like.', rule: 'You’re stuck in a lift, and it’s getting warm.' },

  // Things to do while he says it.
  { id: 'leg', says: 'Stand on one leg. Nobody can lie on one leg. That’s science.', rule: 'One leg, the whole call.' },
  { id: 'shoe', says: 'Don’t use your phone. They can trace a phone. Use your shoe.', rule: 'Your shoe’s the phone. Talk into that.' },
  { id: 'table', says: 'Get under the table. The signal’s better.', rule: 'Take the call from under the table.' },
  { id: 'eyes', says: 'Shut your eyes and think of England.', rule: 'Read it, then shut your eyes to answer.' },
  { id: 'hand', says: 'Keep one hand in the air. That’s how they know you’re honest.', rule: 'One hand in the air, the whole call.' },
  { id: 'nod', says: 'Keep nodding. She’ll hear it.', rule: 'Nod the whole time. Even when it’s a no.' },
  { id: 'coat', says: 'Put your coat on while you talk. You’re just leaving. You’re always just leaving.', rule: 'Put your coat on while you talk. No coat? Put it on anyway.' },
  { id: 'smile', says: 'Smile. A big one. She can hear a smile.', rule: 'A massive smile, the whole call.' },
  { id: 'nose', says: 'Hold your nose. Then it could be anybody.', rule: 'Hold your nose, the whole call.' },
  { id: 'salute', says: 'Salute when you say my name. It’s only right.', rule: 'Salute every time you say “Barry”.' },

  // Things that need a mate.
  { id: 'turns', says: 'Take it in turns with {mate}. A word each. She’ll think it’s one bloke.', rule: 'You and {mate}, one word each.' },
  { id: 'mime', says: 'Let {mate} do the talking. You do the mouth.', rule: '{mate} says it. You mime it.' },
  { id: 'as', says: 'Do the whole call as {mate}. Then if it goes wrong, it was {mate}.', rule: 'You’re {mate}. Do it properly.' },
  { id: 'stare', says: 'Look {mate} right in the eyes and don’t blink. I can’t explain why.', rule: 'Stare at {mate} the whole call.' },
  { id: 'act', says: 'Have {mate} act it out behind you. It helps the lie.', rule: '{mate} acts out everything you say.' },
  { id: 'prompt', says: '{mate} knows what to say. Say whatever {mate} says.', rule: '{mate} whispers it. You say it, whatever it is.' },
  { id: 'grunt', says: 'Just grunt. {mate} speaks fluent grunt.', rule: 'You can only grunt. {mate} tells her what it means.' },
  { id: 'echo', says: 'Get {mate} to say your last word again. It adds weight.', rule: '{mate} repeats your last word, every time.' },
  { id: 'lawyer', says: 'Say nothing without your lawyer. Your lawyer’s {mate}.', rule: '{mate}’s your lawyer. Ask before you answer.' },
];
