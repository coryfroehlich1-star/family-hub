'use strict';
/* Resources: one searchable list, plus the wild food field guide (December 2026). */
const WILD = {
 "metadata": {
  "title": "South-Central Pennsylvania Wild Food Field Guide",
  "location": "South-Central Pennsylvania | Lake Marburg (Codorus State Park)",
  "edition": "December 2026",
  "disclaimer": "Learning reference only—not a license, definitive ID key, or substitute for hands-on hunter education. Confirm current regulations and species ID before harvesting. Never eat unknown plants or animals. Wild food supplements stored food; it is not a dependable sole food supply."
 },
 "localRules": {
  "codorusStatePark": {
   "lakeAreaAcres": 1275,
   "huntableAcres": 2800,
   "authorizedImplements": [
    "shotgun",
    "air rifle",
    "muzzleloader",
    "archery"
   ],
   "notes": "Do not assume centerfire rifles are allowed; subject to species and season rules."
  },
  "boundariesAndZones": {
   "noHuntingAreas": [
    "marina",
    "swimming pool",
    "main launch",
    "designated day-use areas"
   ],
   "archeryOnlyAreas": [
    "some launch areas",
    "campground"
   ],
   "safetyZones": {
    "firearms": "150 yards from buildings",
    "archery": "50 yards from buildings",
    "traps": "At least 50 feet from designated trails, paths, sidewalks, roads, or parking lots"
   }
  },
  "licensesAndRestrictions": [
   "Obtain required hunting, fishing, and furtaker licenses, species tags, migratory bird permits, and federal duck stamp.",
   "Verify WMU, season, legal methods, reporting, bag limits, and private land permission.",
   "Migratory bird hunting is prohibited on Sundays at Codorus.",
   "Groundhog hunting is prohibited in PA state parks."
  ],
  "foragingAccess": {
   "stateParks": "Reasonable quantities of edible fruit, nuts, berries, and fungi for personal use (excluding protected species); other plant removal generally prohibited without permission.",
   "stateGameLands": "Berries and mushrooms allowed; other plant removal generally prohibited.",
   "privateProperty": "Requires landowner permission."
  }
 },
 "huntingAndTrapping": {
  "fundamentals": [
   "Complete PA hunter education; never shoot at movement, sound, or unidentified silhouettes.",
   "Know target and backstop; never shoot toward water, roads, homes, or trails.",
   "Wear required fluorescent orange; use a full-body fall-arrest harness in elevated stands.",
   "Do not pursue wounded game onto private land without permission; follow tagging and reporting rules before transport."
  ],
  "species": [
   {
    "name": "White-tailed Deer",
    "habitat": "Oak woods, brush, field edges, agricultural areas",
    "cookTempF": 160,
    "diseaseRisks": [
     "Chronic Wasting Disease (CWD) - not destroyed by cooking; check CWD management areas, testing, and carcass transport rules"
    ],
    "processingNotes": "Avoid cutting through brain or spinal column. Hang from rated support; remove shoulders, hindquarters, backstraps, tenderloins."
   },
   {
    "name": "Squirrel (Gray & Fox)",
    "habitat": "Mature hardwoods and mast-producing trees (gray); open woods (fox)",
    "cookTempF": 160,
    "diseaseRisks": [],
    "processingNotes": "Avoid unsafe skyline shots. Check for shot fragments; braise or stew until tender."
   },
   {
    "name": "Eastern Cottontail Rabbit",
    "habitat": "Brushy field margins, hedgerows, dense cover",
    "cookTempF": 160,
    "diseaseRisks": [
     "Tularemia - wear gloves; discard carcasses with abnormal organ lesions"
    ],
    "processingNotes": "Remove entrails without puncturing; divide into hind legs, forelegs, saddle."
   },
   {
    "name": "Groundhog",
    "habitat": "Burrows, open fields (prohibited in PA state parks)",
    "cookTempF": 160,
    "diseaseRisks": [
     "Parasites and disease - not a priority food"
    ],
    "processingNotes": "Lawful private land only; remove hide and viscera promptly."
   },
   {
    "name": "Game Birds (Turkey, Pheasant, Ducks, Geese, Doves)",
    "habitat": "Woods/openings (turkey), grassy cover (pheasant), Lake Marburg (waterfowl)",
    "cookTempF": 165,
    "diseaseRisks": [
     "Avian influenza - avoid ill/dead birds; keep away from domestic poultry, pets, and children; report unusual mortality"
    ],
    "processingNotes": "Codorus has special goose rules and a waterfowl blind lottery. Keep ID parts attached for transport where required."
   },
   {
    "name": "Furbearers (Raccoon, Fox, Beaver, Muskrat)",
    "habitat": "Woodlands/general (raccoon, fox); waterways (beaver, muskrat)",
    "cookTempF": 165,
    "diseaseRisks": [
     "Rabies",
     "Raccoon roundworm",
     "Tularemia (beaver/muskrat)",
     "Trichinella (freezing is not reliable protection)"
    ],
    "processingNotes": "Requires PA furtaker education. Avoid fox meat. Do not handle live trapped animals without training; never use improvised snares."
   }
  ],
  "fieldDressingSteps": [
   "1. Set up: Confirm lawful harvest/tagging, put on disposable gloves, avoid brain/spinal tissue/feces/fluids, skip abnormal or found-dead animals.",
   "2. Remove viscera: Make shallow abdominal cut lifting body wall away from organs; remove without puncturing stomach, intestines, or bladder.",
   "3. Skin and portion: Use shallow cuts, keep hair/dirt off meat, separate at natural joints, trim damaged/contaminated tissue.",
   "4. Chill: Cool promptly to <= 40°F using clean ice/refrigeration; keep meltwater off meat.",
   "5. Sanitize: Wash hands, tools, and surfaces; keep raw meat away from ready-to-eat food; use a thermometer; label packages with species, date, and location."
  ]
 },
 "fishing": {
  "lakeMarburgSpecies": [
   {
    "name": "Bluegill & Crappie",
    "method": "Small hooks, worms, small jigs with float near cover/depth changes (beginner-friendly)"
   },
   {
    "name": "Yellow Perch",
    "method": "Small jigs or worms near bottom"
   },
   {
    "name": "Largemouth Bass",
    "method": "Soft plastics or moving lures near vegetation/structure",
    "specialRules": "Big Bass Program: 15-inch minimum, 4 bass combined daily (recheck current rules)"
   },
   {
    "name": "Catfish",
    "method": "Bottom-fish with lawful bait and sinker"
   },
   {
    "name": "Pike & Muskellunge",
    "method": "Suitable tackle and long pliers for sharp teeth; higher contaminant concerns"
   }
  ],
  "paddleboardSafety": [
   "Wear a properly fitted life jacket, check launch permits and weather, stay close to shore.",
   "Avoid cold water, high winds, and boat traffic; never take a toddler on a fishing paddleboard in hazardous conditions.",
   "Never assume lake ice is safe; fish from shore when conditions are doubtful."
  ],
  "consumptionAdvisory": "PA general advisory: max 1 half-pound sport-fish meal per week; check current Lake Marburg species-specific advisories. Do not treat as an adult-sized allowance for children.",
  "cleaningAndCooking": {
   "cookTempF": 145,
   "storage": "Refrigerate at <= 40°F and use within 1-2 days, or freeze.",
   "safetyNotes": "Avoid puncturing gallbladder. Remove all bones before serving children. Trimming skin/fat reduces some PCBs but does not remove mercury."
  }
 },
 "foraging": {
  "identificationRule": "Confirm multiple features (leaves, stems, fruit, habitat, season) using a regional field guide and experienced local forager. Never rely on an app alone. Never taste to identify.",
  "berriesAndFruits": [
   {
    "name": "Blackberries & Raspberries",
    "season": "Summer",
    "notes": "Raspberries detach hollow; blackberries retain core."
   },
   {
    "name": "Mulberries",
    "season": "Early summer",
    "notes": "Confirm tree; avoid unripe fruit and sap."
   },
   {
    "name": "Wild Strawberries",
    "season": "Late spring",
    "notes": "White flowers, seeds on surface; distinguish from mock strawberry."
   },
   {
    "name": "Pawpaw & American Persimmon",
    "season": "Fall",
    "notes": "Eat only confirmed ripe pulp; discard seeds and pawpaw skin."
   },
   {
    "name": "Wild Grapes",
    "season": "Fall",
    "notes": "Caution: toxic moonseed resembles grapes (crescent-shaped seed). Skip uncertain vines."
   }
  ],
  "nutsAndGreens": [
   {
    "name": "Acorns",
    "season": "Fall",
    "notes": "Shell, grind, and leach tannins with repeated potable water changes until bitterness is gone before cooking/drying."
   },
   {
    "name": "Black Walnuts & Hickories",
    "season": "Fall",
    "notes": "Wear gloves for walnut husks; discard moldy/rancid kernels. Choking hazard for toddlers."
   },
   {
    "name": "Dandelion & Broadleaf Plantain",
    "season": "Spring",
    "notes": "Wash and cook young leaves; harvest only where leaf removal is allowed."
   },
   {
    "name": "Garlic Mustard & True Violets",
    "season": "Spring",
    "notes": "Confirm ID; avoid roadside, sprayed, or contaminated areas."
   }
  ],
  "avoidWithoutExpertTraining": [
   "wild onions",
   "wild carrots",
   "aquatic roots",
   "mushrooms"
  ],
  "poisonousLookAlikes": [
   "Poison hemlock & water hemlock (carrot family look-alikes - fatal)",
   "Death camas (edible bulb look-alike)",
   "Pokeweed, jimsonweed, nightshade, yew",
   "Deadly Amanita and other toxic PA mushrooms (can cause delayed symptoms)"
  ],
  "avoidSites": [
   "roadsides",
   "industrial land",
   "treated lawns",
   "agricultural spray drift",
   "flood deposits",
   "sewage",
   "animal feces areas"
  ],
  "emergencyContacts": {
   "poisonControlUS": "1-800-222-1222",
   "emergency": "911 (collapse, breathing issues, seizures, severe symptoms)",
   "guidance": "Do not induce vomiting unless instructed. Save a specimen or photo safely."
  }
 },
 "seasonalCalendar": {
  "marchToMay": "Learn spring greens on permitted land; watch for ticks; fish warming waters; turkey/trout per regulations.",
  "juneToAugust": "Berries/mulberries ripen; fish early/late in heat with ice; avoid algal blooms and heat illness; study waterfowl ID.",
  "septemberToNovember": "Acorns, walnuts, hickories, grapes, fall fruits; major hunting seasons; prep coolers, tags, freezer, canning gear.",
  "decemberToFebruary": "Rely on stored food; some deer/small-game/furbearer seasons open; safe shore fishing only; avoid unsafe ice and cold water.",
  "planningRule": "Biological windows only—not legal season dates. Weather and mast crops vary yearly."
 },
 "preservationAndWater": {
  "coldStorage": {
   "fridgeMaxF": 40,
   "freezerMaxF": 0,
   "outageRetention": "Unopened fridge ~4 hrs; full unopened freezer ~48 hrs (24 hrs half-full). Safe to refreeze if ice crystals remain or temp <= 40°F."
  },
  "pressureCanning": "Required for low-acid foods (meat, fish, most vegetables) using a tested USDA/NCHFP recipe. Boiling-water baths and ordinary pressure cookers are NOT substitutes.",
  "dryingAndSmoking": "Use tested jerky methods with a pathogen-killing heat step. Smoking alone is not shelf-stable. Improper salt curing, vacuum sealing, or oil packing risks botulism.",
  "waterTreatment": "Filter cloudy water, then rolling boil for 1 minute (3 minutes above 6,500 ft). Boiling does not remove chemical pollution or algal toxins—avoid bloom-affected water.",
  "offGridCooking": "Use outdoor-rated camp stoves outdoors away from openings. Never use charcoal grills or generators indoors/garages. Maintain CO alarms and fire extinguishers."
 },
 "familySafetyAndKit": {
  "foodPriorities": "Base calories on stored staples (rice, beans, fats). Game/fish supplement protein; lean meat alone is nutritionally inadequate.",
  "youngChildren": "No survival rations for toddlers. Remove all fish bones; avoid whole nuts, hard pieces, and whole grapes. Follow pediatric fish/mercury limits. Keep raw game, knives, and firearms inaccessible.",
  "fieldKit": [
   "Licenses and tags",
   "Offline map and compass",
   "Binoculars",
   "Fluorescent orange clothing",
   "First aid kit",
   "Charged phone",
   "Headlamp",
   "Disposable gloves",
   "Clean knife",
   "Game bags",
   "Cooler and ice",
   "Food thermometer",
   "Potable water and soap",
   "Tick repellent",
   "Life jacket",
   "Fishing pliers and measuring board"
  ],
  "ticksAndExposure": "Use repellent, check skin after outings, remove ticks with fine-tipped tweezers. Seek medical care for fever/rash after bites or animal handling; wash wounds and get urgent care for potential rabies exposure.",
  "practicePlan": [
   "Start with shore fishing and safe filleting",
   "Complete PA hunter and furtaker education",
   "Process a deer with an experienced mentor",
   "Join a guided local plant ID walk",
   "Practice safe pressure canning before an outage"
  ]
 },
 "references": {
  "verifiedLocal": {
   "paDcnrCodorusHunting": "https://www.pa.gov/agencies/dcnr/recreation/where-to-go/state-parks/find-a-park/codorus-state-park/hunting",
   "paDcnrCodorusFishing": "https://www.pa.gov/agencies/dcnr/recreation/where-to-go/state-parks/find-a-park/codorus-state-park/fishing",
   "paDepFishAdvisories": "https://www.pa.gov/agencies/dep/programs-and-services/water/clean-water/water-quality/fish-consumption-advisories",
   "paStateParkRules": "https://www.pacodeandbulletin.gov/secure/pacode/data/017/chapter11/chap11toc.html"
  },
  "officialResources": {
   "paGameCommission": "https://www.pgc.pa.gov",
   "paFishAndBoatCommission": "https://www.fishandboat.com",
   "pennStateExtension": "https://extension.psu.edu",
   "nchfp": "https://nchfp.uga.edu",
   "cdc": "https://www.cdc.gov",
   "foodSafetyGov": "https://www.foodsafety.gov"
  }
 }
};

const wildText = v => typeof v === 'string' ? v : v && typeof v === 'object' ? Object.values(v).map(wildText).join(' ') : String(v);
const wBullets = list => card(...list.map(x => p('• ' + x)));
const wTitled = (title, ...kids) => [h('h2', title), ...kids];
const wFold = (title, ...kids) => el('details', {}, el('summary', { textContent: title }), ...kids.filter(Boolean));
const { localRules: wRules, huntingAndTrapping: wHunt, fishing: wFish, foraging: wForage, preservationAndWater: wKeep, familySafetyAndKit: wFamily, seasonalCalendar: wCal } = WILD;
const wZones = wRules.boundariesAndZones, wAccess = wRules.foragingAccess;
// [key, title, note, source text for search, page builder]
const WILD_PAGES = [
  ['rules', 'Local rules', 'Codorus limits, safety zones, licenses', wRules, () => [
    ...wTitled('Codorus State Park', card(p(`Lake ${wRules.codorusStatePark.lakeAreaAcres} acres · huntable ${wRules.codorusStatePark.huntableAcres} acres`), p('Allowed: ' + wRules.codorusStatePark.authorizedImplements.join(', ')), p(wRules.codorusStatePark.notes, 'dim'))),
    ...wTitled('No hunting', wBullets(wZones.noHuntingAreas)), ...wTitled('Archery only', wBullets(wZones.archeryOnlyAreas)),
    ...wTitled('Safety zones', card(p('Firearms: ' + wZones.safetyZones.firearms), p('Archery: ' + wZones.safetyZones.archery), p('Traps: ' + wZones.safetyZones.traps))),
    ...wTitled('Licenses and limits', wBullets(wRules.licensesAndRestrictions)),
    ...wTitled('Where you can forage', card(p('State parks: ' + wAccess.stateParks), p('State game lands: ' + wAccess.stateGameLands), p('Private property: ' + wAccess.privateProperty)))]],
  ['hunting', 'Hunting and field dressing', 'Deer, small game, birds, safe butchering', wHunt, () => [
    ...wTitled('Safety first', wBullets(wHunt.fundamentals)),
    ...wTitled('Animals', ...wHunt.species.map(s => wFold(s.name, p('Where: ' + s.habitat), p(`Cook to ${s.cookTempF}°F`), ...s.diseaseRisks.map(x => p('' + x)), p(s.processingNotes)))),
    ...wTitled('Field dressing', card(...wHunt.fieldDressingSteps.map(x => p(x))))]],
  ['fishing', 'Fishing Lake Marburg', 'What to catch, how, and how much is safe to eat', wFish, () => [
    card(h('h3', 'Eating limit'), p(wFish.consumptionAdvisory)),
    ...wTitled('Fish', ...wFish.lakeMarburgSpecies.map(f => card(h('h3', f.name), p(f.method), f.specialRules && p(f.specialRules, 'dim')))),
    ...wTitled('Cleaning and cooking', card(p(`Cook to ${wFish.cleaningAndCooking.cookTempF}°F`), p(wFish.cleaningAndCooking.storage), p(wFish.cleaningAndCooking.safetyNotes))),
    ...wTitled('Paddleboard and ice safety', wBullets(wFish.paddleboardSafety))]],
  ['foraging', 'Foraging', 'Berries, nuts, greens and what to avoid', wForage, () => [
    card(h('h3', 'Before you pick anything'), p(wForage.identificationRule)),
    ...wTitled('Deadly look-alikes', wBullets(wForage.poisonousLookAlikes)),
    ...wTitled('Leave alone without expert training', wBullets(wForage.avoidWithoutExpertTraining)),
    ...wTitled('Berries and fruit', ...wForage.berriesAndFruits.map(x => wFold(x.name + ' · ' + x.season, p(x.notes)))),
    ...wTitled('Nuts and greens', ...wForage.nutsAndGreens.map(x => wFold(x.name + ' · ' + x.season, p(x.notes)))),
    ...wTitled('Do not pick at', wBullets(wForage.avoidSites)),
    ...wTitled('Poisoning', card(p(wForage.emergencyContacts.guidance)), el('a', { className: 'send', href: 'tel:18002221222', textContent: 'Poison Control: 1-800-222-1222' }), el('a', { className: 'send help', href: 'tel:911', textContent: 'Call 911' }), p(wForage.emergencyContacts.emergency, 'dim'))]],
  ['seasons', 'Season by season', 'What to do each part of the year', wCal, () => [
    card(h('h3', 'March to May'), p(wCal.marchToMay)), card(h('h3', 'June to August'), p(wCal.juneToAugust)),
    card(h('h3', 'September to November'), p(wCal.septemberToNovember)), card(h('h3', 'December to February'), p(wCal.decemberToFebruary)), p(wCal.planningRule, 'dim')]],
  ['preserving', 'Keeping food and water safe', 'Power outage, canning, boiling water', wKeep, () => [
    card(h('h3', 'Fridge and freezer'), p(`Fridge ${wKeep.coldStorage.fridgeMaxF}°F or colder, freezer ${wKeep.coldStorage.freezerMaxF}°F.`), p(wKeep.coldStorage.outageRetention)),
    card(h('h3', 'Water'), p(wKeep.waterTreatment)), card(h('h3', 'Cooking without power'), p(wKeep.offGridCooking)),
    card(h('h3', 'Canning'), p(wKeep.pressureCanning)), card(h('h3', 'Drying and smoking'), p(wKeep.dryingAndSmoking))]],
  ['kit', 'Field kit and family safety', 'Packing list, kids, ticks, practice plan', wFamily, () => [
    card(h('h3', 'Young children'), p(wFamily.youngChildren)), card(h('h3', 'Food first'), p(wFamily.foodPriorities)),
    ...wTitled('Field kit', wBullets(wFamily.fieldKit)), ...wTitled('Ticks and bites', card(p(wFamily.ticksAndExposure))), ...wTitled('Practice plan', wBullets(wFamily.practicePlan))]],
];
// ---- more on food ----
const stepCard = (title, list) => card(h('h3', title), ...list.map((x, i) => p((i + 1) + '. ' + x)));
const lineCard = (title, list) => card(h('h3', title), ...list.map(x => p('• ' + x)));
WILD_PAGES.splice(1, 0,
  ['outage-food', 'What to eat first', 'Fridge, freezer, then pantry', 'power outage fridge freezer pantry water toddler no-cook throw out', () => [
    stepCard('Eat in this order', ['Fridge food, in the first 4 hours.', 'Freezer food, while it still has ice crystals or is 40°F or colder.', 'Shelf food: cans, peanut butter, crackers, cereal, dried fruit.']),
    lineCard('How long cold lasts, door closed', ['Fridge: about 4 hours.', 'Full freezer: about 48 hours.', 'Half-full freezer: about 24 hours.']),
    lineCard('Throw it out', ['Meat, fish, eggs or leftovers above 40°F for 2 hours or more.', 'Never taste food to see if it is still good.']),
    lineCard('No-cook meals', ['Peanut butter on crackers or bread.', 'Canned beans, tuna or chicken.', 'Cereal or oats with shelf-stable milk.', 'Canned fruit and vegetables.']),
    lineCard('Water', ['Plan 1 gallon per person per day, for drinking and washing up.']),
    lineCard('Young children', ['Soft, small pieces. No whole nuts, whole grapes or hard chunks.'])]],
  ['cooking', 'Cooking temperatures and jerky', 'Use a food thermometer', 'venison deer rabbit squirrel turkey duck goose fish temperature thermometer jerky dry', () => [
    lineCard('Cook to at least', ['Deer, rabbit, squirrel: 160°F.', 'Ground meat: 160°F.', 'Turkey, duck, goose and other birds: 165°F.', 'Raccoon, beaver and other furbearers: 165°F.', 'Fish: 145°F.', 'Leftovers: 165°F.']),
    stepCard('Jerky', ['Slice thin and keep cold until you cook it.', 'Heat first: 160°F for meat, 165°F for birds.', 'Then dry at a steady 130 to 140°F.', 'Heating kills germs that drying alone can miss. It does not protect against CWD.'])]],
  ['fillet', 'Cleaning a fish', 'Step by step', 'fillet bluegill crappie perch bass catfish', () => [
    stepCard('Fillet', ['Keep the fish on ice until you clean it.', 'Lay it on its side. Cut down behind the gill to the backbone.', 'Run the knife along the backbone toward the tail.', 'Flip and repeat on the other side.', 'Cut away the rib bones and belly meat.', 'Skin it, trim the fat, and feel for pin bones.', 'Chill right away. Wash hands, knife and board.']),
    lineCard('Watch out', ['Catfish have sharp spines. Wear a glove.', 'Check fish advisories before you eat your catch.'])]],
);

// ---- need it now ----
// [key, button, what to do right now, more pages]
const NEEDS = [
  ['shelter', 'Shelter', ['Leave if there is fire, a gas smell, flooding or damage. Call 911 from outside.', 'If home is safe, stay. Gather everyone in one room.', 'If you must go, take medicine, water, warm layers and phones.', 'Tell family where you are going.'], [['Make a shelter', 'Tarp, debris hut and snow shelter drawings', 'survival/3'], ['Go to the meeting place', 'Directions and plan', 'first'], ['Shelter', 'When home isn’t safe', 'survival/3']]],
  ['water', 'Water', ['Use bottled or stored water first.', 'Plan 1 gallon per person per day.', 'Unsure water: filter if cloudy, then rolling boil for 1 minute.', 'Boiling does not remove chemicals or algae poisons.'], [['Water', 'Finding, storing and making it safe', 'survival/1'], ['Supplies', 'What we have', 'supplies']]],
  ['food', 'Food', ['Eat fridge food first, then freezer, then shelf food.', 'Fridge food is good about 4 hours without power.', 'When in doubt, throw it out.'], [['What to eat first', 'Outage meals and timing', 'wild/outage-food'], ['Cooking temperatures and jerky', 'Use a thermometer', 'wild/cooking'], ['Wild food guide', 'Hunting, fishing, foraging', 'wild'], ['Supplies', 'What we have', 'supplies']]],
  ['warmth', 'Warmth', ['Pick one small room. Close the door and cover windows.', 'Dry layers, hats and blankets. Huddle together.', 'Never run a grill, camp stove or generator indoors or in a garage.', 'Headache, dizziness or sleepiness: get outside and call 911.'], [['Staying warm', 'Layers, dry clothes, one room', 'survival/2'], ['Fire', 'Outdoors only, safely', 'survival/4']]],
  ['aid', 'First aid', ['Call 911 first.', 'Heavy bleeding: press hard and don’t let up.', 'Poison: call 1-800-222-1222.'], [['Emergency cards', 'CPR, choking, bleeding, with pictures', 'cards'], ['No doctor nearby', 'Home care when help is far', 'doctor']]],
  ['contact', 'Reach family', ['Text first. Texts can get through when calls don’t.', 'No signal: go by the check-in times and leave a note.'], [['No signal plan', 'Check-in times, radio, notes', 'nosignal']]],
];
// Three more needs, placed before Reach family.
NEEDS.splice(5, 0,
  ['power', 'Power out', ['Flashlights, not candles.', 'Keep fridge and freezer closed. Note the time.', 'Turn on battery saver on every phone.', 'Unplug electronics. Leave one light switched on to show power is back.'], [['Outage plan', 'Track the days and what to do', 'outage'], ['What to eat first', 'Fridge and freezer timing', 'wild/outage-food'], ['Supplies', 'What we have', 'supplies']]],
  ['toilet', 'Toilet and clean', ['If water or sewer is out, don’t keep flushing.', 'Line a bucket with two trash bags. Cover each use with litter or sawdust.', 'Tie bags closed and keep them away from food, water and children.', 'Wash hands with soap after. Sanitizer if there is no water.'], [['Staying healthy', 'Most sickness can be prevented', 'doctor/6']]],
  ['medicine', 'Medicine', ['Gather everyone’s medicine and a written list with doses.', 'Running low: call the pharmacy or doctor before you run out.', 'Someone needs powered medical equipment: go where there is power, or call 911.', 'Wrong or extra dose: call 1-800-222-1222.'], [['My medical card', 'Stays on your phone', 'card/medical'], ['Medicines', 'Use less, use right', 'doctor/5']]],
);
// What else to know under each one.
const NEED_DETAIL = {
  shelter: [['Go bag', ['Water and food for a day.', 'Medicine and glasses.', 'Flashlight, charger, cash.', 'Warm layers, sturdy shoes.', 'Copies of ID. Diapers or child items.']], ['Stuck in a car', ['Stay with the car.', 'Run the engine about 10 minutes an hour, with the exhaust pipe clear of snow.', 'Turn on the inside light so you can be seen.']]],
  water: [['No way to boil: use bleach', ['Plain, unscented household bleach only.', '6% bleach: 8 drops per gallon. 8.25% bleach: 6 drops.', 'Cloudy or very cold water: double it.', 'Stir and wait 30 minutes.']], ['Water already in the house', ['Water heater tank.', 'Ice in the freezer.', 'Toilet tank (not the bowl), only if no cleaners are in it, and treat it first.']]],
  food: [['Feeding young children', ['Soft, small pieces.', 'No whole nuts, whole grapes or hard chunks.', 'Mix formula only with safe water.']]],
  warmth: [['Cold emergency signs: call 911', ['Shivering, very tired, confused, fumbling hands, slurred speech.', 'Babies: bright red, cold skin and very low energy.', 'Get them warm and dry. Warm the chest and middle first.']], ['Frostbite', ['Numb, white or grayish skin.', 'Do not rub it. Do not walk on frostbitten feet if you can avoid it.']], ['Generator', ['Outdoors only, at least 20 feet from doors, windows and vents.']]],
  aid: [['Heavy bleeding', ['Press hard with cloth, without lifting to look.', 'Arm or leg that won’t stop: tourniquet 2 to 3 inches above the wound, not on a joint. Note the time.']], ['Burns', ['Cool running water for 20 minutes.', 'No ice, butter or creams. Cover loosely.']], ['Not breathing normally', ['Call 911 on speaker and start CPR.', 'Open Emergency cards below for the steps.']]],
  power: [['Carbon monoxide', ['Never run a generator, grill or camp stove indoors or in a garage.', 'Generator at least 20 feet from doors, windows and vents.', 'Headache, dizziness, nausea or sleepiness: get out and call 911.']], ['Downed lines', ['Stay far away. Treat every line as live. Call 911.']]],
  toilet: [['Keep well', ['Wash before cooking and eating.', 'Keep one person’s cup and towel their own.', 'Vomiting or diarrhea: give small, frequent sips of safe water.']]],
  medicine: [['Do ahead of time', ['Keep extra medicine when the pharmacy allows.', 'Write down allergies, conditions and doctors on each medical card.']]],
  contact: [['Make the message count', ['Say who you are with, where you are, what you need.', 'One text to the out-of-area contact.', 'Keep calls short to save battery.']]],
};
// Drawn pictures for the need pages. Plain SVG, so they work with no signal.
const sT = (x, y, t, size = 14, fill = '#edeef0', anchor = 'middle') => `<text x="${x}" y="${y}" font-size="${size}" font-weight="700" fill="${fill}" text-anchor="${anchor}">${t}</text>`;
const sR = (x, y, w, hh, fill, extra = '') => `<rect x="${x}" y="${y}" width="${w}" height="${hh}" rx="6" fill="${fill}" ${extra}/>`;
const sL = (d, stroke = '#edeef0', w = 3, fill = 'none') => `<path d="${d}" stroke="${stroke}" stroke-width="${w}" fill="${fill}" stroke-linecap="round" stroke-linejoin="round"/>`;
const viz = (title, height, parts) => {
  const box = el('div', { className: 'card' });
  box.innerHTML = `<svg viewBox="0 0 320 ${height}" role="img" aria-label="${title}" style="width:100%;height:auto;display:block">${parts.join('')}</svg>`;
  box.prepend(h('h3', title));
  return box;
};
const jug = (x, pct, drops) => [sL(`M${x + 34} 12h22v14l18 18v76H${x + 16}V44l18-18z`, '#8fc0f0', 3, '#8fc0f022'),
  sT(x + 45, 80, drops, 30), sT(x + 45, 100, 'drops', 13), sT(x + 45, 140, pct + ' bleach', 14, '#f0b350')];
const coldBar = (y, label, hours, width, color) => [sT(4, y + 15, label, 13, '#edeef0', 'start'), sR(112, y, width, 22, color), sT(118 + width, y + 16, hours, 13, '#edeef0', 'start')];
const flow = (x, a, b) => [sR(x, 14, 88, 64, '#ffffff14', 'stroke="#8fc0f0" stroke-width="2"'), sT(x + 44, 42, a), sT(x + 44, 62, b)];
const generator = () => viz('Generator: far from the house', 170, [
  sL('M14 128V66l46-38 46 38v62z', '#edeef0', 3, '#ffffff14'), sR(30, 82, 22, 20, '#8fc0f0'), sR(70, 86, 22, 42, '#8a8f99'),
  sR(246, 98, 58, 30, '#f0b350'), sL('M254 98v-10h40v10'), sL('M306 108c10 0 6-12 14-14', '#a9afb8'),
  sL('M112 112h128M120 104l-8 8 8 8M232 104l8 8-8 8', '#7ddc9a'), sT(176, 98, '20 feet or more', 15, '#7ddc9a'),
  sT(160, 156, 'Never indoors or in a garage', 14, '#ff7a80')]);
const drawn = {
  shelter: () => [
    viz('One warm room', 170, [sL('M20 150V60l140-46 140 46v90z', '#edeef0', 3, '#ffffff0d'), sL('M160 150V78h120', '#f0b350', 4),
      sL('M186 96h40v30h-40zM186 111h40M206 96v30', '#8fc0f0'), sL('M186 92c8 12 4 26-2 38M226 92c-8 12-4 26 2 38', '#f0b350'),
      sT(220, 144, 'Door shut', 13), sT(90, 116, 'Close off', 13, '#a9afb8'), sT(90, 134, 'the rest', 13, '#a9afb8')]),
    viz('Stuck in a car: clear the pipe', 150, [sL('M60 100V78h36l26-30h88l30 30h38v22z', '#edeef0', 3, '#ffffff14'), sL('M128 54h38v24h-58zM176 54h28l22 24h-50z', '#8fc0f0'),
      '<circle cx="104" cy="102" r="17" fill="#22242a" stroke="#edeef0" stroke-width="4"/><circle cx="234" cy="102" r="17" fill="#22242a" stroke="#edeef0" stroke-width="4"/>',
      sL('M60 96H40', '#f0b350', 6), sL('M4 118q8-20 22-10 14-6 20 10z', '#ffffff', 2, '#ffffff'), sT(70, 140, 'Snow away from pipe', 13, '#f0b350'), sT(250, 140, '10 min an hour', 13)])],
  water: () => [
    viz('Best: boil it', 130, [sL('M110 46h100v46H110zM96 56h14M210 56h14', '#edeef0', 3, '#8fc0f033'), sL('M140 34q-8-10 0-20M160 34q-8-10 0-20M180 34q-8-10 0-20', '#a9afb8'),
      sL('M134 118q-6-12 6-20 0 12 8 20zM160 118q-6-12 6-20 0 12 8 20z', '#f0b350', 2, '#f0b350'), sT(52, 66, '1 minute', 16), sT(52, 86, 'rolling boil', 13), sT(268, 74, 'then cool', 13)]),
    viz('No boiling: drops per gallon', 172, [...jug(30, '6%', 8), ...jug(200, '8.25%', 6), sT(160, 74, 'or', 15, '#a9afb8'), sT(160, 166, 'Stir. Wait 30 minutes. Cloudy: double.', 13)])],
  food: () => [viz('How long it stays cold, door shut', 124, [...coldBar(8, 'Fridge', '4 hr', 16, '#ff7a80'), ...coldBar(46, 'Freezer, half', '24 hr', 82, '#f0b350'), ...coldBar(84, 'Freezer, full', '48 hr', 164, '#7ddc9a')])],
  warmth: () => [generator()],
  power: () => [generator()],
  toilet: () => [viz('Bucket toilet', 180, [sL('M86 40l12 128h84l12-128', '#edeef0', 3, '#ffffff10'), sL('M80 40h120', '#edeef0', 7),
      sL('M90 46l12 112h76l12-112', '#8fc0f0'), sL('M96 46l11 104h66l11-104', '#8fc0f0'), sR(108, 122, 64, 24, '#a8895c'),
      sT(46, 80, '2 bags', 14, '#8fc0f0'), sL('M66 90l28 8', '#8fc0f0', 2), sT(266, 120, 'Litter or', 13), sT(266, 138, 'sawdust', 13), sL('M234 128h-60', '#edeef0', 2)])],
  medicine: () => [viz('Grab these together', 130, [sR(34, 40, 56, 66, '#f0b350'), sR(40, 24, 44, 16, '#edeef0'), sL('M62 58v30M47 73h30', '#22242a', 7),
      sR(132, 24, 56, 82, '#edeef0'), sL('M142 44h36M142 58h36M142 72h36M142 86h22', '#22242a'), '<g fill="none" stroke="#8fc0f0" stroke-width="3"><circle cx="244" cy="66" r="18"/><circle cx="292" cy="66" r="18"/><path d="M262 62q6-6 12 0"/></g>',
      sT(62, 124, 'Medicine', 13), sT(160, 124, 'List + doses', 13), sT(268, 124, 'Glasses', 13)])],
  contact: () => [viz('One text goes a long way', 100, [...flow(4, 'You', 'text'), ...flow(116, 'Out-of-area', 'contact'), ...flow(228, 'Rest of', 'family'),
      sL('M96 46h16M106 40l6 6-6 6M208 46h16M218 40l6 6-6 6', '#7ddc9a'), sT(160, 96, 'Who · where · what you need', 13, '#a9afb8')])],
  aid: () => [['Not breathing: CPR', 'cpr', 'cards/0'], ['Heavy bleeding: tourniquet', 'bleed', 'cards/2'], ['Breathing but passed out: on their side', 'side', 'cards/6']]
    .map(([title, pic, to]) => el('div', { className: 'card' }, h('h3', title), picture(pic), button('Show the steps', () => show(to), 'ecard'))),
};
const needGrid = () => el('div', {}, el('h2', { textContent: 'Need it now' }), el('div', { className: 'tiles', style: 'grid-template-columns:repeat(3,1fr);margin-top:8px' },
  ...NEEDS.map(([key, name]) => el('button', { type: 'button', className: 'tile', style: 'min-height:64px;padding:8px;text-align:center', onclick: () => show('need/' + key) }, el('b', { textContent: name, style: 'font-size:14px' })))));
function needPage(key) {
  const [, name, now, more] = NEEDS.find(x => x[0] === key) || NEEDS[0];
  return [header(name), stepCard('Do this now', now), ...(key === 'aid' || key === 'shelter' ? [el('a', { className: 'send help', href: 'tel:911', textContent: 'Call 911' })] : []), ...(drawn[key] ? drawn[key]() : []), ...(NEED_DETAIL[key] || []).map(([t, list]) => lineCard(t, list)), h('h2', 'More'), ...more.map(x => row(...x))];
}

const WILD_LINKS = { paDcnrCodorusHunting: 'Codorus hunting', paDcnrCodorusFishing: 'Codorus fishing', paDepFishAdvisories: 'PA fish advisories', paStateParkRules: 'State park rules',
  paGameCommission: 'PA Game Commission', paFishAndBoatCommission: 'PA Fish and Boat Commission', pennStateExtension: 'Penn State Extension', nchfp: 'Home food preservation (NCHFP)', cdc: 'CDC', foodSafetyGov: 'FoodSafety.gov' };

function wildPage(key) {
  const found = WILD_PAGES.find(x => x[0] === key);
  if (found) return [header(found[1]), ...found[4](), p(WILD.metadata.disclaimer, 'dim')];
  const links = Object.entries({ ...WILD.references.verifiedLocal, ...WILD.references.officialResources })
    .map(([k, url]) => el('a', { className: 'send', href: url, target: '_blank', rel: 'noopener', textContent: WILD_LINKS[k] || k }));
  return [header('Wild food guide'), p(WILD.metadata.disclaimer, 'dim'), ...WILD_PAGES.map(x => row(x[1], x[2], 'wild/' + x[0])),
    h('h2', 'Official websites (need internet)'), ...links];
}

let looking = '';
function resourcesPage() {
  // [title, note, page, extra words to find it by]
  const groups = [
    ['In an emergency', [['Well and pump', 'Safety and how it works, with pictures', 'wellguide', 'water breaker tank pressure generator'], ['Pit toilet', 'Where and how deep, with pictures', 'pittoilet', 'bathroom sanitation waste dig'], ['Emergency cards', 'CPR, choking, bleeding, with pictures', 'cards', 'first aid burn'], ['No signal plan', 'Check-in times, radio, notes', 'nosignal', 'cell tower offline'],
      ['No doctor nearby', 'Home care when help is far', 'doctor', 'sick fever medicine'], ['Survival basics', 'Priorities, water, warmth, rescue', 'survival', 'shelter fire cold'], ['Threat watch', 'Calm, Watch or Act', 'threat', 'alerts news']]],
    ['Wild food guide', WILD_PAGES.map(x => [x[1], x[2], 'wild/' + x[0], wildText(x[3])])],
    ['Learn and print', [['Educate yourself', 'CPR, fire, water and more', 'learn', 'training'], ['Printable guide', 'For the fridge and go-bags', 'guide', 'print paper'], ['Maps', 'Saved on your phone', 'maps', 'directions'], ['Links and videos', 'How-to video and trusted sites', 'links', 'websites']]],
  ];
  const list = el('div', { className: 'stack' });
  const find = el('input', { type: 'text', className: 'find', placeholder: 'Search: fishing, water, ticks…', value: looking, autocomplete: 'off', ariaLabel: 'Search resources' });
  const draw = () => {
    looking = find.value;
    const q = looking.trim().toLowerCase();
    const out = groups.flatMap(([name, items]) => {
      const hits = items.filter(x => !q || [x[0], x[1], x[3]].join(' ').toLowerCase().includes(q));
      return hits.length ? [h('h2', name), ...hits.map(x => row(x[0], x[1], x[2]))] : [];
    });
    list.replaceChildren(...(out.length ? out : [p('Nothing matches. Try one word.', 'dim')]));
  };
  find.oninput = draw;
  draw();
  return [header('Resources'), needGrid(), find, list];
}
const resourcesButton = () => el('button', { type: 'button', className: 'send big more', onclick: () => show('resources'), textContent: 'Resources' });
