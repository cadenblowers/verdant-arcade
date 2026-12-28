// "The Missing Name": the long story, told through people, lost pages and small jobs instead of fighting.
// The server checks each step (see `tell` in sim.js). The words here are only shown by the browser.
export const NAME = 'HALDEN';
export const RIDDLE = 'First the one that hears the hammer. Then the one that drinks. Then the one that sees the sun arrive. Last, the one that watches it go.';

// at: who to see. goal: the line under the title. hint: shown in the journal.
export const TALE = [
  { at: 'elder', title: 'A gap in the stone', goal: 'Ask Maren what is wrong', hint: 'Maren keeps looking at the old roll stone. Ask what is wrong.' },
  { at: 'smith', title: 'The missing name', goal: 'Ask Tobb who was scratched out', hint: 'Someone scratched a name off the stone that lists everyone in Lanternrest. Tobb carved that stone. Ask him.' },
  { at: 'lamplighter', title: 'The missing name', goal: 'Find Wick the lamplighter', hint: 'Tobb remembers carving six letters, but not which ones. Wick was given something by the person who is missing. Look near the houses in the south of the village.' },
  { title: 'Four old lanterns', goal: 'Light the lanterns in order', hint: 'Wick\'s rhyme: "' + RIDDLE + '" The four old lanterns are blue and unlit. A wrong one puts them all out.' },
  { at: 'lamplighter', title: 'Four old lanterns', goal: 'Go back to Wick', hint: 'All four lanterns are burning. Wick will have seen.' },
  { at: 'fisher', title: 'A page in a bottle', goal: 'Find Pell at the river', hint: 'Pell, who fishes by the bridge, pulled a bottle out of the river with paper inside.' },
  { at: 'fisher', title: 'A page in a bottle', goal: 'Bring Pell 2 fish', hint: 'Pell will trade the bottle for 2 fish. Stand still beside the river and press Fish. Little dips are nibbles. Pull only when the float goes right under.' },
  { at: 'fisher', title: 'Soup for Hesper', goal: 'Carry the soup to Hesper', hint: 'Take hot soup from Pell to Hesper, at the fire in the far west of Rosebriar. On foot, in under a minute. Every hit you take spills some, so go around the wolves.' },
  { title: 'The missing pages', goal: 'Find the last 3 pages', hint: 'Three pages of the diary are still out there. One is deep in Hollow Wood, one among the stones of Cairnfield, and one in the Drowned Library under the well. They glow when you are close.' },
  { at: 'librarian', title: 'Six first letters', goal: 'Take the pages to Ode', hint: 'You have all six pages. Ode, in the Drowned Library, knows how to read them. Look at the big first letters and how old the writer is on each page.' },
  { at: 'halden', title: 'Say it out loud', goal: 'Call him by his name', hint: 'The Unwriter is Halden, Maren\'s brother. Beat him once so he will listen. Then stand in the passage before the Blank Room and say his name.' },
  { at: 'elder', title: 'Two cups', goal: 'Tell Maren', hint: 'Go up to Lanternrest and tell Maren what you did.' },
];

// The first six are the diary. Each opens with one letter of the name. The rest are extra stories to find.
export const PAGES = [
  { t: 'A page kept by Wick', b: 'Down the well with a rope and a lamp. I am thirty and I should know better. There is a whole library under our village, and nobody remembers building it. I have told nobody but my sister. She said to take a coat.' },
  { t: 'A page from a bottle', b: 'Lanternrest gave me the job! I am twenty-two and I am the village scribe. I write down who is born and who has died, and Tobb cuts it in the stone. Maren made soup. She set out two cups, as she always does, and we drank to it.' },
  { t: 'A page kept by Hesper', b: 'Apprenticed today. Hesper says sixteen is old to begin, and that my hands are too heavy for a pen. She says a name is a small lamp. As long as someone can read it, that person is not quite gone.' },
  { t: 'A page from Hollow Wood', b: 'Everyone from the low houses. I am forty-one and the river came up in the night, and I wrote thirty-one names before morning. I knew them all. I cannot walk past the stone now. If I rubbed out only one, would it hurt one less?' },
  { t: 'A page from Cairnfield', b: 'Hid in the standing stones all day. I am seven. I scratched an H on the flat one and nobody saw. Maren found me when it got dark. She always knows where I am.' },
  { t: 'A page from the library', b: 'Nobody is sad now. I have rubbed them all out, every one, and even the king in the ring has forgotten he is dead. I do not know how old I am. There is one name left to do, and then nobody will have to miss me either.' },
  { t: 'The recipe behind the house', b: 'Lanternrest stew. Three fish, any sort. Salt. The end of last night\'s bread. Cook it at a fire with other people around it, or do not bother. It does not taste of anything if you eat it alone.' },
  { t: 'A letter that was never sent', b: 'Dear Juno, you ride like something is chasing you. I would like to be asked along one day. I will be at the south gate until it gets dark. I was there yesterday too.' },
  { t: 'Notes on wolves', b: 'They were dogs. I am almost sure of it. This one sat down when I said sit. Then it remembered that it had no name, and it was a wolf again.' },
  { t: 'A lantern maker\'s tag', b: 'Lantern 40 of 40. If found, please walk it home. They do not like the wood after dark. They drift about calling for somebody, and they have forgotten who.' },
  { t: 'The king\'s own hand', b: 'I ruled for nine winters and was good at two of them. Bury me standing, facing the village, so I can see the lamps. If I ever get up again, somebody please tell me to lie down.' },
  { t: 'A library card', b: 'Borrower: M. Book: How to Keep a Brother Out of Trouble. Due back: long ago. In another hand underneath: she still has it. I let her keep it.' },
];

// Who says what. A string is one screen. {q} offers questions, each with its answer. acts are the buttons on the last screen.
export function scene(step, s) {
  const go = (label, c) => ({ label, c });
  return [
    () => ({ lines: ['Do you see the roll stone, there by the well? Everyone who ever lived in Lanternrest is on it.', 'There is a gap. Somebody scratched a name out, down to the bare rock. I walk past it every day, and every day I feel I have left a pot on the fire.', { q: [['Who was it?', 'That is just it. I do not know. I ought to know. I have known everyone here for sixty years.'], ['Does it matter?', 'I set out two cups this morning. I live alone. I have done it every morning for as long as I can remember. So yes. I think it matters.']] }], acts: [go('I will find out')] }),
    () => ({ lines: ['The stone? Aye, I cut it. Every name. My father did the old ones.', { q: [['Who did you carve in the gap?', 'I remember the cold, and the chisel. Six letters. My hands remember six. My head has nothing at all.'], ['Did you scratch it out?', 'Never! You do not take a name off a stone. Whoever did it was no smith, either. Those are pen marks. Somebody wore away rock with a pen.']] }, 'Try Wick, the lamplighter. Wick was a child back then, and children get given things. South side of the village.'], acts: [go('Thank you, Tobb')] }),
    () => ({ lines: ['A person who is missing? I had a friend like that. I cannot see a face, but I remember a rhyme and I remember getting a page to look after.', 'You can have it if you are the right one. My friend said the right one would light the four old lanterns. In order. Get one wrong and they all go out.', RIDDLE], acts: [go('I will light them')] }),
    null,
    () => ({ lines: ['You did it! They have not been lit since I was small.', 'Here. I have kept it dry the whole time. It is a page from a diary. I never worked out whose.', 'Pell found another one, I think. In a bottle, in the river. Pell is on this side of the bridge, being quiet at the fish.'], acts: [go('Take the page')] }),
    () => ({ lines: ['Shh. Fish.', { q: [['I am looking for a bottle.', 'Found one. Has paper in it. I do not open other people\'s post.'], ['(Say nothing.)', 'Good. You are good at this. You are here for the bottle, I suppose. People only come for the bottle.']] }, 'I will trade. Two fish, any sort, that you caught yourself. Here is a spare rod, it is yours. Watch the float. A little dip is only a nibble. When it goes right under, pull.'], acts: [go('Take the rod')] }),
    () => s.fish >= 2 ? { lines: ['Two fish. And you did not talk much. Fair trade.'], acts: [go('Take the bottle')] } : { lines: [`You have ${s.fish || 'no'} fish. I said two. The river is right there.`], acts: [] },
    () => s.at === 'hermit' ? { lines: ['Is that Pell\'s soup? And it is still hot! Nobody brings me hot soup. Sit down.', { q: [['Did you teach someone to write?', 'I did. A boy with heavy hands. He pressed so hard that you could read his words on the next page down.'], ['Why do you live out here?', 'I had a pupil who came every week. One week I set out his ink and could not think whose ink it was. I found that I did not want to be around people for a while.']] }, 'I think that he did it to himself, you know. He was very sad, and he was very good at his work. That is a bad mix.', 'Take his first page. The others he scattered. One to the wood, one to the stones, and one he took down with him.'], acts: [go('Take the page')] }
      : { lines: [s.spilt ? 'All of it? On the floor? Well. I made plenty.' : 'You want to know whose paper that is. Hesper would. She taught half this valley to write. She lives by the fire in the far west of Rosebriar, and she does not like visitors.', 'She does like soup. Take her this while it is hot. You cannot ride with it, and if anything bites you it will spill. Go around the wolves.'], acts: [go('Take the soup')] },
    null,
    () => ({ lines: ['Six pages. Look at them! Look how he does the first letter, big and gold. We were taught that. The first letter is the one that matters.', 'But they are out of order. Lay them out by how old he was, youngest first, and read me the big letters.'], word: true, acts: [] }),
    () => s.beat ? { lines: ['(The passage is quiet. On the far side of the dark, a pen stops moving.)', 'Halden.', 'Nobody has. Nobody has said. That is mine. Where did you get that?', { q: [['From your pages.', 'I threw those away. I threw them so far. And you went and picked them up, one at a time?'], ['Your sister is looking for you.', 'Maren. She sets out two cups. I took my name out of her head, and she still sets out two cups.']] }, 'I only wanted it to stop hurting. I rubbed out one, and then I could not stop. There were so many names. I am so tired.', 'You have the pen now. You choose. Write me back in, and I will remember all of them, and everything I did. Or let me stop here, and you keep the name safe for me.'], acts: [go('Write his name back in', 1), go('Let him rest, and keep his name', 2)] }
      : { lines: ['(You say it into the dark. Something large turns its head. He is not ready to listen. Beat the Unwriter first, then come back here.)'], acts: [] },
    () => s.end === 1 ? { lines: ['There is a man by the well. He was standing at the stone, crying, and I went to tell him it would be all right, and I called him Halden.', 'I called him Halden! I have a brother. How do you lose a whole brother?', { q: [['He did it because he was sad.', 'Then he can be sad here, where I can see him. There is a cup for him. There has always been a cup for him.'], ['Will you forgive him?', 'He is seven years old and hiding in the stones and it is getting dark. I will always go and find him. Ask me about forgiving tomorrow.']] }, 'Tobb is cutting the name again. And he says that thirty-one more are coming back to him, and he will need a bigger chisel. Thank you. Take this. It was his.'], acts: [go('Goodbye, Maren')] }
      : { lines: ['Halden. You said it, and I remembered all of it at once, like a door blowing open. My little brother.', { q: [['He was very tired.', 'He was always tired. He wrote until the lamp went out. You let him put the pen down. I could not have done it. Thank you for doing it.'], ['I am sorry.', 'Do not be. This morning I had a hole and no name for it. Now I have a brother to miss. That is so much better, and it is so much worse.']] }, 'I will go on setting out two cups. But now I will know why. Tobb is cutting his name back into the stone. Take this. It was his.'], acts: [go('Goodbye, Maren')] },
  ][step]?.() || null;
}

// Small talk, when there is nothing else to do with someone.
export const idle = (key, s) => ({
  elder: s.end === 1 ? 'He burned the porridge this morning. I have never been so happy.' : s.end === 2 ? 'I lit a lamp for him last night. It did not go out.' : 'Mind the well. It is deeper than it looks.',
  smith: '',
  lamplighter: s.step > 4 ? 'The four old lanterns are staying lit. I check them every hour. I do not have to. I like to.' : 'Thirty-nine lamps, and all of them want oil.',
  fisher: 'Shh. If you have fish to sell, hold them up.',
  hermit: s.step > 7 ? 'You press too hard when you write. I can tell by how you walk. Come again, and bring soup.' : 'I did not ask for visitors. Is that soup? No. Then goodbye.',
  rider: 'Nine gates, once around Bell Meadow, back to me. The clock starts when you pass the first gate. I have a time. I will not tell you what it is until you beat it.',
  librarian: s.end ? 'The Blank Room has words in it again. Only a few. It is a start.' : 'Please keep your voice down, the books are asleep.',
  halden: 'I write down one name every morning, and then I say it out loud. It takes much longer this way. I think that it is meant to.',
}[key]);

// What is said right after a step, before you walk away.
export const after = (step, s) => step === 9 ? { who: 'Ode', lines: ['Halden. Say it again. Halden!', 'He was the scribe. He came down here when nobody else did, and read to me. How could I forget? The Unwriter. The Unwriter is Halden.', 'He has rubbed himself out so well that there is only the rubbing left. Beat him so he will listen, then stand in the passage before the Blank Room and call him by his name. I do not think that anybody has, for a very long time.'] }
  : step === 10 ? { who: 'Halden', lines: s.end === 1 ? ['(You write six letters on the blank air. He looks at his hands as if somebody had just handed them to him.)', 'There they are. All thirty-one. Hello. Hello. I am so sorry. I will put you all back.', 'I am going up. Will you tell Maren first? I do not know what my face is going to do.', '(A page folds itself into a bird and settles by your shoulder.)'] : ['(He puts the pen in your hand and closes your fingers around it.)', 'Halden. Six letters. It is not heavy. Tell Maren that I took a coat.', '(The dark lets go of him a little at a time. Where he stood there is one small light. It follows you.)'] } : null;
