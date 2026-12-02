/*
  CHARACTER FILES, shown on the Characters page in the same layout as the character sheets.
  Update these from "TMVS Manual (Redone)\Character Sheets". Keep spoilers OUT of this file:
  anything written here can be read by anyone who opens the site's files.
  Stats are out of 100.
  "action" = the animated pose shown in the action view (tap the picture on the Characters page).
*/
var CHARACTERS = [
  {
    "id": "rin",
    "no": "01",
    "name": "Rin Tomura",
    "tagline": "Age 9 · MetaVerse [Z] main protagonist",
    "role": "The boy who wants to be a superhero",
    "quote": "“Cool. Cool cool cool. Add ‘lamp’ to the list.”",
    "quoteBy": "Rin, when the lamp dies too",
    "action": "img/action-rin.webp",
    "pose": {
      "src": "img/pose-rin.webp",
      "width": 567,
      "height": 1280,
      "alt": "Rin Tomura flashing a peace sign, one hand in his hoodie pocket"
    },
    "profile": [
      [
        "Full name",
        "Rin Tomura"
      ],
      [
        "Nicknames",
        "“Zack” (what the bullies call him, from zako, “small fry”)"
      ],
      [
        "Age",
        "9 (turning 9 at the start of Chapter 01)"
      ],
      [
        "Height / weight",
        "1.35 m (a little shorter than O-ji-san) / 25 kg"
      ],
      [
        "Hair",
        "Chestnut-brown, wild and spiky, sticking out in every direction"
      ],
      [
        "Eyes",
        "Amber-gold; big and round, under thick, determined eyebrows"
      ],
      [
        "Complexion",
        "Fair, lightly sun-kissed, usually with a dirt smudge somewhere"
      ],
      [
        "Blood type",
        "AB"
      ],
      [
        "Physique",
        "Skinny and scrappy; small, but surprisingly resilient"
      ],
      [
        "Outfit",
        "Oversized black pullover hoodie (hood down, white drawstrings, kangaroo pocket, sleeves a little long), grey knee-length shorts with scuffs, a plaster on his right knee, scuffed high-top sneakers with white laces"
      ],
      [
        "Guardian",
        "Kigiraya Sakura (“O-ji-san”)"
      ],
      [
        "Best friend",
        "Eira Kuro (“Nedi-chan”)"
      ],
      [
        "Teacher",
        "Kurosaki Hashirama (“Hashi-san”)"
      ],
      [
        "Dream",
        "To become the world’s first superhero"
      ]
    ],
    "personality": [
      "Rin is a stubborn optimist in a world that has given him every reason not to be. He gets frustrated, loudly and often, at how broken everything around him is, but he never accepts that it has to stay that way. Deep down, he believes the world can change as long as someone is crazy enough to change it, and he’s already decided that someone is going to be him. His dream of becoming a superhero gets laughed at by almost everyone, but he means every word of it.",
      "He also has a completely unhinged sense of humour. He cracks dark jokes about how miserable life is with a grin on his face, talks straight to the reader whenever he feels like it, overreacts wildly to tiny things while staying weirdly calm about terrible ones, and has absolutely no filter: whatever he’s thinking flies out of his mouth at the worst possible moment. He hates being called “-chan”, hates bullies even more, and has a soft spot for anyone being picked on.",
      "Underneath the chaos, Rin is curious, defiant and fiercely loyal. He’ll charge headfirst into trouble for the people he cares about, especially Eira, his partner in crime, and he bickers with Kigiraya like they’re the same age. He still flashes a peace sign at the worst possible times. And he’s obsessed with anime. Like, really obsessed."
    ],
    "appearance": [
      "His hair is perpetually messy, sticking out in every direction.",
      "His default face is stubborn, a little grumpy and very determined; the big toothy grin comes out for jokes and wins.",
      "The hoodie and shorts are practical for a boy who’s always climbing, running or getting into trouble.",
      "Dirt smudges, small scrapes, a bruise on his cheek and a plaster on his right knee are permanent features."
    ],
    "stats": [
      {
        "key": "HP",
        "label": "Health Points",
        "value": 10,
        "note": "Very low; one fall or illness tires him out quickly"
      },
      {
        "key": "EP",
        "label": "Energy Points",
        "value": 1,
        "note": "Extremely limited stamina; easily fatigued"
      },
      {
        "key": "DEX",
        "label": "Dexterity",
        "value": 1,
        "note": "Minimal coordination; clumsy at times"
      },
      {
        "key": "STR",
        "label": "Strength",
        "value": 1,
        "note": "Physically weak; can’t lift heavy objects"
      },
      {
        "key": "SPD",
        "label": "Speed",
        "value": 1,
        "note": "Slow for his age compared to trained children"
      },
      {
        "key": "INT",
        "label": "Intelligence",
        "value": 1,
        "note": "Basic problem-solving; mostly runs on instinct"
      }
    ],
    "statsNote": "Every stat reflects Rin’s very early stage: a raw, untrained child. Rank: Level F (he doesn’t even know the system exists yet).",
    "relationships": [
      {
        "name": "Kigiraya Sakura",
        "id": "kigiraya",
        "text": "Guardian (hogosha) and grandpa figure. They bicker constantly; Rin calls him O-ji-san."
      },
      {
        "name": "Eira Kuro",
        "id": "eira",
        "text": "Best friend and partner in crime: she makes the plans, he charges in."
      },
      {
        "name": "Kurosaki Hashirama",
        "id": "kurosaki",
        "text": "Teacher → role model → sensei. She finds him hilarious."
      },
      {
        "name": "Classmate 1",
        "id": "",
        "text": "The bully who calls him “Zack”."
      }
    ]
  },
  {
    "id": "eira",
    "no": "02",
    "name": "Eira Kuro",
    "tagline": "Age 7 · Rin’s best friend and partner in crime",
    "role": "The inventor who logs everything",
    "quote": "“Mark One is when it works.”",
    "quoteBy": "Eira, on the Kuro-Tron Mark Zero",
    "action": "img/action-eira.webp",
    "pose": {
      "src": "img/pose-eira.webp",
      "width": 434,
      "height": 1280,
      "alt": "Eira Kuro hugging her notebook"
    },
    "profile": [
      [
        "Full name",
        "Eira Kuro"
      ],
      [
        "Nickname",
        "“Nedi-chan” (Rin’s nickname for her); she prefers “Kuro-kun” (businesslike, like a scientist)"
      ],
      [
        "Age",
        "7 (two years younger than Rin; a prodigy who skipped into his class)"
      ],
      [
        "Height / weight",
        "1.22 m (about a head shorter than Rin) / 22 kg"
      ],
      [
        "Hair",
        "Soft silver, shoulder-length, in two short twin tails at ear level, each tied with a small black bobble and ribbon"
      ],
      [
        "Eyes",
        "Pale blue, wide and constantly observing"
      ],
      [
        "Glasses",
        "Large, perfectly round, thin-rimmed; they flash opaque white when she’s calculating"
      ],
      [
        "Complexion",
        "Fair, smooth, almost porcelain-like"
      ],
      [
        "Physique",
        "Petite and delicate"
      ],
      [
        "Outfit",
        "White blouse with a rounded collar, an open cream cardigan (slightly oversized), a dark pinafore dress with a belted waist, white knee socks and black Mary Jane shoes; a small notebook always with her and a pencil tucked behind her ear"
      ],
      [
        "Dream",
        "To become the greatest inventor the world has ever seen"
      ]
    ],
    "personality": [
      "Eira is a pessimist with a calculator for a brain. She expects the worst from people, from the world and from her own inventions, and she usually has the numbers to prove it. Years of being mocked as the class nerd, in a city where nothing ever seems to work, taught her that hoping for the best is a good way to get hurt, so she plans for the worst instead.",
      "She’s sharp-tongued, blunt and brutally logical, and rarely bothers to sugar-coat anything, especially with Rin, whom she calls a “dumbass” or a “baka” several times a day. She thinks in odds, probabilities and backup plans, records everything in her notebook (including Rin: “Logged.”), and has an unmistakable mad-scientist streak: give her a willing (or unwilling) test subject and her eyes light up in a way that frightens everyone nearby.",
      "With Rin she’s a partner in crime: she makes the plans, he charges in, and she complains the whole way. She’d never admit it, but she cares about him more than almost anyone, and beneath all her pessimism hides a secret hope that this reckless boy who believes the world can change might actually prove her wrong. Her dream is the one thing she refuses to be pessimistic about, even if she calculates the odds at one in four million."
    ],
    "appearance": [
      "Her twin tails bounce when she moves.",
      "Behind the big round glasses, her eyes are always analysing; when she’s calculating, the lenses flash white and you can practically see the numbers running.",
      "Her neat, orderly clothes reflect how much she values structure and precision.",
      "The notebook is her constant companion, full of sketches, observations, experiments and an alarming number of notes about Rin."
    ],
    "stats": [
      {
        "key": "HP",
        "label": "Health Points",
        "value": 10,
        "note": "Physically fragile; easily exhausted"
      },
      {
        "key": "EP",
        "label": "Energy Points",
        "value": 2,
        "note": "Slightly more stamina than Rin, thanks to careful movement"
      },
      {
        "key": "DEX",
        "label": "Dexterity",
        "value": 2,
        "note": "Great at fine movements: writing, building, tinkering"
      },
      {
        "key": "STR",
        "label": "Strength",
        "value": 1,
        "note": "Physically weak"
      },
      {
        "key": "SPD",
        "label": "Speed",
        "value": 1,
        "note": "Slow and cautious; never moves recklessly"
      },
      {
        "key": "INT",
        "label": "Intelligence",
        "value": 5,
        "note": "Highly analytical for her age; excels at observation and planning"
      }
    ],
    "statsNote": "Her stats match the Scientist Sect pattern (INT highest).",
    "relationships": [
      {
        "name": "Rin Tomura",
        "id": "rin",
        "text": "Best friend, partner in crime, favourite test subject."
      },
      {
        "name": "Kurosaki Hashirama",
        "id": "kurosaki",
        "text": "Her teacher: “Dangerous. Laughs too loud. Possibly a genius.”"
      }
    ]
  },
  {
    "id": "kigiraya",
    "no": "03",
    "name": "Kigiraya Sakura",
    "tagline": "Age 58 · Rin’s guardian (hogosha)",
    "role": "Rin’s guardian",
    "quote": "“It is now. I just said it. Write it down.”",
    "quoteBy": "Kigiraya, on his fake proverbs",
    "action": "img/action-kigiraya.webp",
    "pose": {
      "src": "img/pose-kigiraya.webp",
      "width": 634,
      "height": 1280,
      "alt": "Kigiraya Sakura leaning on his walking stick, flashing a peace sign"
    },
    "profile": [
      [
        "Full name",
        "Kigiraya Sakura"
      ],
      [
        "Called",
        "“O-ji-san” (by Rin); “Kigiraya-san” (to others)"
      ],
      [
        "Age",
        "58"
      ],
      [
        "Height / weight",
        "About 1.4 m: a little taller than Rin, much shorter than Hashi-san"
      ],
      [
        "Hair",
        "Short, spiky and white, thinning a little on top"
      ],
      [
        "Eyes",
        "Silver, but usually closed in a happy, mischievous squint; they glow when he’s serious (rarely seen)"
      ],
      [
        "Complexion",
        "Round, deeply wrinkled face (forehead lines, crow’s feet, smile lines) with big ears"
      ],
      [
        "Physique",
        "Very short and stocky, with a round belly, sloping shoulders and big hands"
      ],
      [
        "At home",
        "A worn, baggy grey cardigan with holes and sewn-on patches, a white T-shirt, baggy creased trousers frayed at the ankles, flip-flops and a plain wooden walking stick. Thick black glasses are always pushed up on his forehead (while he looks for them)"
      ],
      [
        "Out in the world",
        "A masked jester: two-tone jester hat with bells, a cracked white porcelain mask with a painted grin, a long dark coat over a harlequin suit, and a silver-topped cane. Same short body underneath"
      ]
    ],
    "personality": [
      "Kigiraya has loads of experience and knowledge. He’s lived through wars, wandered the world and, if the rumours are true, once fought gods and survived. Unfortunately, he’s also a shameless, perverted old man. He wiggles his eyebrows at every attractive woman he meets, makes flirty comments that make Rin want to sink into the floor, and gets suspiciously interested in parent-teacher meetings whenever Rin mentions his (scary, smoking, bear-killing) teacher.",
      "For all his wisdom, he can be just as stupid as Rin. He forgets everything (Rin’s age, what day it is, the glasses on top of his own head), and the two of them bicker like kids of the same age, overreacting to the same silly things. He loves inventing proverbs that sound wise but mean absolutely nothing (“A frog in a well does not know the price of bread”). Every so often, though, he says something truly profound, and people remember who he really is.",
      "Behind the jokes, and the cracked jester mask he wears out in the world, Kigiraya cares about Rin more than anything. He rarely says it out loud. Instead he notices everything (the bump Rin tries to hide, the bad day on his face) and quietly fixes it with a warm meal (curry, every time), a terrible joke, or an ice pack slipped into Rin’s bag. When he’s scared, he calls Rin “Rin-kun” without noticing."
    ],
    "appearance": [
      "His big, expressive hands make every gesture theatrical.",
      "His thick black glasses live on his forehead, which is exactly why he can never find them.",
      "In jester form, the cracked mask hides his emotions, but glimpses of silver eyes give away a sharp, analytical mind.",
      "His movements are slow and deliberate, but every action carries hidden intent."
    ],
    "stats": [
      {
        "key": "HP",
        "label": "Health Points",
        "value": 80,
        "note": "Durable, though age has reduced his resilience"
      },
      {
        "key": "EP",
        "label": "Energy Points",
        "value": 60,
        "note": "High mental and spiritual stamina; moderate physical stamina"
      },
      {
        "key": "DEX",
        "label": "Dexterity",
        "value": 70,
        "note": "Still nimble; precise hands"
      },
      {
        "key": "STR",
        "label": "Strength",
        "value": 50,
        "note": "A small frame, never focused on brute force"
      },
      {
        "key": "SPD",
        "label": "Speed",
        "value": 55,
        "note": "Slower than his prime, but still unpredictable"
      },
      {
        "key": "INT",
        "label": "Intelligence",
        "value": 95,
        "note": "Extremely cunning, strategic and knowledgeable"
      }
    ],
    "statsNote": "",
    "relationships": [
      {
        "name": "Rin Tomura",
        "id": "rin",
        "text": "Raised him as his own. Calls him “Rin-chan” (on purpose) and “Rin-kun” (by accident)."
      }
    ]
  },
  {
    "id": "kurosaki",
    "no": "04",
    "name": "Kurosaki Hashirama",
    "tagline": "Age 32 · Rin’s teacher, role model and sensei",
    "role": "Hashi-san, the teacher nobody talks back to",
    "quote": "“Tomura. I can hear you.”",
    "quoteBy": "Hashi-san, without looking up",
    "action": "img/action-kurosaki.webp",
    "pose": {
      "src": "img/pose-kurosaki.webp",
      "width": 478,
      "height": 1280,
      "alt": "Kurosaki Hashirama standing with one hand in her pocket"
    },
    "profile": [
      [
        "Full name",
        "Kurosaki Hashirama"
      ],
      [
        "Called",
        "“Hashi-san”; “Miss Hashi” (old name); “Hashirama-san” (when she introduces herself)"
      ],
      [
        "Age",
        "32"
      ],
      [
        "Height / weight",
        "1.75 m (towers over Rin, Eira and Kigiraya) / 62 kg"
      ],
      [
        "Hair",
        "Long, glossy and jet-black, in a high ponytail past her shoulder blades, with side-swept bangs"
      ],
      [
        "Eyes",
        "Crimson red"
      ],
      [
        "Complexion",
        "Pale, with subtle warmth"
      ],
      [
        "Physique",
        "Tall and lean but sturdy: a martial artist’s build, strong without being bulky"
      ],
      [
        "Outfit",
        "A white collared shirt with the sleeves rolled to the elbows, a slim dark tie worn loose, a lanyard with her school ID card, a black belt, dark grey pleated slacks, a long dark grey overcoat worn open (below the knee) and polished black loafers. A battered pack of cigarettes is always in her coat pocket"
      ],
      [
        "Weapons",
        "None she’ll admit to. Her fists and her head are usually more than enough"
      ],
      [
        "Job",
        "Teacher at Rin’s school"
      ]
    ],
    "personality": [
      "Kurosaki Hashirama is a hothead with a short fuse, a loud mouth and a cigarette almost always hanging from her lips. She acts cocky about everything, swears without a second thought, and runs her classroom like a battlefield she’s already won.",
      "The arrogance is backed up. Beneath the attitude is a formidable battle IQ: she reads people in an instant, spots weaknesses at a glance (she’ll tell you your shoelace is untied without looking) and is always three moves ahead, which makes her as dangerous in a fight as she is in an argument. She beat five drunk men in nine seconds without dropping her cigarette, and then complained she was getting slow.",
      "She also has a vast sense of humour. Most of the time it’s bone-dry: she says outrageous things with a completely straight face and lets her students panic. (Whatever she pulled on a student in Chapter 01 had to be covered with a CENSORED box.) When something truly entertains her, though, she laughs loudly and without shame, and nothing entertains her more than chaos, a good fight, or a student brave (or stupid) enough to talk back. Rin falls firmly into that last category. She finds him hilarious and picks on him constantly."
    ],
    "appearance": [
      "Her high ponytail flows like a battle ribbon.",
      "Loose strands framing her face soften her otherwise intimidating look.",
      "The long overcoat always hangs open and swings behind her when she walks in.",
      "A cigarette almost always hangs from her lips. She lights a new one when she’s thinking and crushes it when she’s about to fight.",
      "Her half-lidded eyes look bored, right up until they don’t."
    ],
    "stats": [
      {
        "key": "HP",
        "label": "Health Points",
        "value": 95,
        "note": "Extremely durable; trained body and endurance"
      },
      {
        "key": "EP",
        "label": "Energy Points",
        "value": 85,
        "note": "Exceptional stamina and mental fortitude"
      },
      {
        "key": "DEX",
        "label": "Dexterity",
        "value": 90,
        "note": "Precise movement; masterful coordination in combat"
      },
      {
        "key": "STR",
        "label": "Strength",
        "value": 80,
        "note": "Strong enough to overpower opponents"
      },
      {
        "key": "SPD",
        "label": "Speed",
        "value": 85,
        "note": "Fast and agile; reacts to threats instantly"
      },
      {
        "key": "INT",
        "label": "Intelligence",
        "value": 95,
        "note": "Tactical genius; expert in combat strategy and teaching"
      }
    ],
    "statsNote": "She can’t see the stat system yet. These are the numbers the system would show.",
    "relationships": [
      {
        "name": "Rin Tomura",
        "id": "rin",
        "text": "Her student. She finds him openly hilarious."
      },
      {
        "name": "Eira Kuro",
        "id": "eira",
        "text": "A sharp student; mutual respect, mutual suspicion."
      }
    ]
  }
];
