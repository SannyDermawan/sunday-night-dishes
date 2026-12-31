// Recorded lines: used when the live model is missing, slow, over its limit or
// rejected by the checks. They were written during the build and pass the same
// checks as live lines (see test/booth.test.js). {p} player, {i} item, {o} other player.
'use strict';

const X = {
  start: [
    ['BOTH: Aprons on!', 'RUDY: I said it louder --', 'BAM: You said it wetter.'],
    ['RUDY: The kitchen is open and the crowd is on its feet --', 'BAM: The crowd is a fridge magnet.', 'BOTH: Here we go!'],
    ['BAM: Good evening from the sink.', 'RUDY: Good evening from my own nerves --', 'BOTH: Let the scrubbing begin!'],
    ['RUDY: Sponges up, everybody, this is the big one --', 'BAM: Every Sunday is the big one.', 'RUDY: And I cry every time!'],
    ['BAM: I have warmed up by lying in a drawer.', 'RUDY: I have warmed up by screaming --', 'BOTH: Kick-off!'],
    ['RUDY: Welcome to the most important night in the house --', 'BAM: It is the only night in the house.', 'BOTH: Go go go!'],
    ['BAM: Conditions tonight: damp, with a chance of crumbs.', 'RUDY: My favourite weather --', 'BOTH: And we are live!'],
    ['RUDY: I have not slept since last Sunday --', 'BAM: He means it. I watched.', 'BOTH: Start your sponges!'],
    ['BAM: The tea towel has entered the arena.', 'RUDY: Do not get my hopes up --', 'BOTH: It begins!'],
    ['RUDY: Everyone races their own usual time tonight --', 'BAM: So everyone can win. Even the kettle.', 'BOTH: Off they go!'],
    ['BAM: I have one sock prediction tonight.', 'RUDY: Nobody asked the sock --', 'BAM: Somebody will finish something.'],
    ['RUDY: The lights are on, the tap is running --', 'BAM: Somebody turn the tap off, please.', 'BOTH: We are underway!'],
    ['BAM: Tonight I am wearing my good heel.', 'RUDY: I am wearing my good fingers --', 'BOTH: Let us go!'],
  ],
  done: [
    ['RUDY: {i} done by {p}! Somebody frame that --', 'BAM: I felt a breeze. Socks notice breezes.', 'BOTH: What a finish!'],
    ['BOTH: {i}! {p}!', 'RUDY: I said it first --', 'BAM: I thought it first, on Thursday.'],
    ['BAM: {p} has finished {i}. I need to sit down --', 'RUDY: You are a sock! You are always lying down!', 'BOTH: Play on!'],
    ['RUDY: {p} with {i}! My rubber is tingling --', 'BAM: That is the hot water.', 'RUDY: It is passion!'],
    ['RUDY: {p} finishes {i} and the kitchen goes wild --', 'BAM: The kitchen is one spoon. It wobbled.', 'BOTH: Wild spoon!'],
    ['BAM: {i}, completed. {p} did not even look back.', 'RUDY: I looked back for them --', 'BAM: And you saw a wet floor.'],
    ['RUDY: Slow motion replay of {p} and {i} --', 'BAM: It is the same speed. You just whispered.', 'BOTH: Beautiful!'],
    ['RUDY: {p}! {i}! Somebody hold my wrist --', 'BAM: I have no hands. I will hold your feelings.', 'BOTH: Next one!'],
    ['BAM: {p} just did {i}. I am emotional for the first time in my career.', 'RUDY: Bam, are you leaking --', 'BAM: Only a little fluff.'],
    ['RUDY: Bet you a clothes peg {p} does the next one faster --', 'BAM: I will bet my other sock.', 'BOTH: Deal!'],
    ['BOTH: {i} is done!', 'RUDY: Stop shouting my news --', 'BAM: It is the news of the people.'],
    ['RUDY: {p} has done {i} and history will remember this --', 'BAM: History is a fridge note.', 'RUDY: A very proud fridge note!'],
    ['BAM: In my expert opinion, {i} is now clean.', 'RUDY: That is not an opinion, that is a fact --', 'BAM: Facts are my opinion.'],
    ['RUDY: Listen to that crowd for {p} --', 'BAM: That is the dishwasher.', 'BOTH: It is cheering!'],
  ],
  var: [
    ['BOTH: The button! Somebody pressed the button!', 'RUDY: Nobody breathe near {i} --', 'BAM: I do not breathe. I am cotton.'],
    ['RUDY: VAR! {p} wants a closer look at {i} --', 'BAM: I brought my magnifying heel.', 'BOTH: Silence in the kitchen!'],
    ['BAM: {p} has pressed VAR. I have put on my serious face.', 'RUDY: You do not have a face --', 'BAM: That is why it is serious.'],
    ['RUDY: Stop the clock, stop the tap, stop everything --', 'BAM: {p} is challenging {i}.', 'BOTH: The kitchen holds its breath!'],
    ['BAM: A challenge from {p}. This is my favourite part.', 'RUDY: You said the drawer was your favourite part --', 'BAM: I contain multitudes.'],
    ['RUDY: {p} is not happy with {i} --', 'BAM: The {i} is not happy either. Look at it.', 'BOTH: Over to the phone!'],
    ['BOTH: VAR!', 'RUDY: I said it first --', 'BAM: We said it together. That is teamwork.'],
    ['RUDY: The big blue screen is up --', 'BAM: Blue is my colour. I am a sock.', 'RUDY: This is not about you!'],
    ['BAM: {p} raises a question about {i}.', 'RUDY: A question! In my kitchen --', 'BOTH: Answer on your phone!'],
    ['RUDY: Somebody fetch the torch for {i} --', 'BAM: I am already under the sofa looking.', 'BOTH: Review in progress!'],
    ['BAM: In my whole career I have never seen this.', 'RUDY: You started last week --', 'BAM: It was a long week.'],
    ['RUDY: Is {i} clean or is it pretending --', 'BAM: Everything pretends a little.', 'BOTH: The VAR will decide!'],
  ],
  own: [
    ['RUDY: {p} admits it! {i} goes again --', 'BAM: Bravest thing I have seen in this kitchen.', 'BOTH: Back to work!'],
    ['BAM: {p} owns up. I respect it deeply.', 'RUDY: I respect it loudly --', 'BOTH: Again!'],
    ['RUDY: Back to the sink for {p} --', 'BAM: The sink missed you.', 'BOTH: Go again!'],
    ['BAM: Honesty in the kitchen. Write it on the fridge.', 'RUDY: {i} goes again --', 'BOTH: Come on!'],
    ['RUDY: {p} says fair enough and rolls up the sleeves --', 'BAM: I have no sleeves. I roll up myself.', 'BOTH: Again!'],
    ['BOTH: Again!', 'RUDY: {i}, round two --', 'BAM: Round two is where legends are rinsed.'],
    ['BAM: {p} looked at {i} and nodded.', 'RUDY: That nod will be studied for years --', 'BOTH: Back to it!'],
    ['RUDY: The clock starts again and so does {p} --', 'BAM: So does my heart. It is a button.', 'BOTH: Go!'],
    ['BAM: A gracious return to {i}.', 'RUDY: Gracious and soapy --', 'BOTH: Play on!'],
    ['RUDY: {p} admits {i} was not finished --', 'BAM: Nobody is ever finished. Only {i}.', 'BOTH: Again!'],
    ['BAM: Every champion goes back once.', 'RUDY: Where did you read that --', 'BAM: On a tea towel.'],
    ['RUDY: {p} is back on {i} and I love it --', 'BAM: You love everything.', 'RUDY: I love this more!'],
  ],
  deny: [
    ['BAM: {p} says it is clean. I believe in people --', 'RUDY: I believe in rinsing!', 'BOTH: Play on!'],
    ['RUDY: {p} stands by {i} --', 'BAM: And {i} stands by {p}. Lovely.', 'BOTH: Play on!'],
    ['BAM: The verdict is clean. I am relieved for the {i}.', 'RUDY: The {i} is relieved for itself --', 'BOTH: Carry on!'],
    ['RUDY: It is clean, says {p}, and the game rolls on --', 'BAM: Rolls like a lost pea.', 'BOTH: Go go go!'],
    ['BOTH: Clean!', 'RUDY: Shiny clean --', 'BAM: Sparkle level: Sunday.'],
    ['BAM: {p} swears {i} is done.', 'RUDY: Swears nicely, we hope --', 'BOTH: Back to it!'],
    ['RUDY: The challenge is over and {i} survives --', 'BAM: {i} has seen things tonight.', 'BOTH: Play on!'],
    ['BAM: I checked {i} with my heel. It squeaks.', 'RUDY: A squeak means clean --', 'BOTH: Carry on!'],
    ['RUDY: Back to the action, the clock is running --', 'BAM: The clock never stops. I admire it.', 'BOTH: Go!'],
    ['BAM: {p} is calm. {p} is confident.', 'RUDY: {p} is very damp --', 'BOTH: Play on!'],
    ['RUDY: No change after review --', 'BAM: Like my socks drawer. No change in years.', 'BOTH: Play on!'],
    ['BAM: Case closed. The tea towel agrees.', 'RUDY: The tea towel always agrees --', 'BOTH: Back to work!'],
  ],
  end: [
    ['BOTH: Full time!', 'RUDY: I need to lie down in a drawer --', 'BAM: Move over. I live there.'],
    ['RUDY: That is it, the final whistle in the kitchen --', 'BAM: That was the kettle.', 'BOTH: Full time!'],
    ['BAM: What a night. I am fluffier than when we started.', 'RUDY: I am wetter --', 'BOTH: Thank you, kitchen!'],
    ['RUDY: It is all over and the house is clean --', 'BAM: Cleaner. Let us not exaggerate.', 'BOTH: Full time!'],
    ['BOTH: Full time!', 'RUDY: Somebody bring the toilet brush trophy --', 'BAM: Carefully. It is golden.'],
    ['BAM: We will remember this one.', 'RUDY: Until next Sunday --', 'BAM: Until next Sunday.'],
    ['RUDY: Hands up if you need a sit down --', 'BAM: I have no hands. I am already sitting.', 'BOTH: Goodnight!'],
    ['BAM: The bins are waiting. They are always waiting.', 'RUDY: That is the saddest thing you have said --', 'BOTH: Full time!'],
    ['RUDY: What a match, what a sink, what a family --', 'BAM: What a sponge.', 'BOTH: Full time!'],
    ['BAM: The clock has stopped. I hear the fridge humming.', 'RUDY: It is humming our song --', 'BOTH: Full time!'],
    ['RUDY: Podium time, everybody --', 'BAM: I will stand on the bottom step. I am a sock.', 'BOTH: Celebrate!'],
    ['BOTH: That is the match!', 'RUDY: I said it first --', 'BAM: Every week. Every single week.'],
  ],
  idle: [
    ['RUDY: It has gone quiet in the kitchen --', 'BAM: Quiet is when the real scrubbing happens.', 'BOTH: Keep going!'],
    ['BAM: {p}, how is {i} looking?', 'RUDY: Shout it when it is done --', 'BOTH: We are listening!'],
    ['RUDY: Bam, tell the people a sock fact --', 'BAM: Socks travel alone more than you think.', 'RUDY: That was sad!'],
    ['BAM: I have counted the bubbles. There are many.', 'RUDY: That is not a number --', 'BAM: It is my number.'],
    ['RUDY: Somebody is very close to something --', 'BAM: That is true of everyone, always.', 'BOTH: Come on!'],
    ['BAM: {p} is on {i}. Concentration face.', 'RUDY: I can hear the concentration --', 'BOTH: Go on!'],
    ['RUDY: While we wait, a slow motion replay of a sponge --', 'BAM: It is just a sponge sitting there.', 'RUDY: Majestic!'],
    ['BAM: I would like to say hello to the drawer.', 'RUDY: You cannot say hello on live television --', 'BAM: Hello, drawer.'],
    ['RUDY: The tension, the steam, the smell of lemon --', 'BAM: That is the washing up liquid.', 'BOTH: Lovely!'],
    ['BAM: {p}, we believe in {i}.', 'RUDY: We believe very loudly --', 'BOTH: Shout when it is done!'],
    ['RUDY: Bet you a button the next shout comes soon --', 'BAM: I bet two buttons.', 'BOTH: Deal!'],
    ['BAM: I am resting my eyes. I do not have eyes.', 'RUDY: Then what are you resting --', 'BAM: My heel.'],
  ],
};

const cnt = {};
// pick the next recorded line set for this kind, filling in names
function pool(kind, d = {}) {
  const a = X[kind] || X.idle;
  cnt[kind] = ((cnt[kind] ?? Math.floor(Math.random() * a.length)) + 1) % a.length;
  const item = (d.i || 'it').toLowerCase();
  return a[cnt[kind]].map(t => t
    .replace(/\{(\w)\}/g, (_, q) => ({ p: d.p || 'Everyone', i: item, o: d.o || 'the other player' })[q] ?? '')
    .replace(/(: )([a-z])/, (_, a, b) => a + b.toUpperCase()));
}

module.exports = { X, pool };
