#!/usr/bin/env python3
"""Builds the game's database: data/questions.json and data/questions.js (same content).
Needs my_questions.json (from make_questions.py). Run: python3 build_database.py"""
import json, os, random, re
from collections import Counter
rnd = random.Random(2026)
CATS = ['General Knowledge', 'Science', 'History', 'Geography', 'Sports', 'Technology', 'Entertainment']
PFX = ['gk', 'sci', 'his', 'geo', 'spo', 'tec', 'ent']
TARGET = 2640
NEW = []

def add(cat, diff, q, right, wrong, expl=''):
    right = str(right); wrong = [str(w) for w in wrong]
    assert len(set([right] + wrong)) == 4, q
    NEW.append([cat, diff, q, [right] + wrong, expl or f'The correct answer is {right}.'])
def table(s): return [p.split(':') for p in s.split(';')]
def others(pool, right, n=3): return rnd.sample([x for x in pool if x != right], n)
def numwrong(a, offs=(-10, -5, -3, -2, -1, 1, 2, 3, 5, 10), cap=None):
    w = []
    for o in rnd.sample(offs, len(offs)):
        x = a + o
        if x > 0 and x != a and x not in w and (cap is None or x <= cap): w.append(x)
        if len(w) == 3: break
    return w
def emoji_round(cat, prompt, data, diff='easy'):
    items = table(data); pool = [n for _, n in items]
    for e, n in items: add(cat, diff, f'{prompt}\n{e}', n, others(pool, n), f'{e} is {n.lower()}.')

# ---------------- countries: code|name|continent|capital (blank = skip that question) ----------------
C = ("AL|Albania|Europe|Tirana;AD|Andorra|Europe|Andorra la Vella;AT|Austria|Europe|Vienna;BY|Belarus|Europe|Minsk;BE|Belgium|Europe|Brussels;"
"BA|Bosnia and Herzegovina|Europe|Sarajevo;BG|Bulgaria|Europe|Sofia;HR|Croatia|Europe|Zagreb;CZ|Czech Republic|Europe|Prague;DK|Denmark|Europe|Copenhagen;"
"EE|Estonia|Europe|Tallinn;FI|Finland|Europe|Helsinki;FR|France|Europe|Paris;DE|Germany|Europe|Berlin;GR|Greece|Europe|Athens;HU|Hungary|Europe|Budapest;"
"IS|Iceland|Europe|Reykjavik;IE|Ireland|Europe|Dublin;IT|Italy|Europe|Rome;LV|Latvia|Europe|Riga;LI|Liechtenstein|Europe|Vaduz;LT|Lithuania|Europe|Vilnius;"
"LU|Luxembourg|Europe|Luxembourg City;MT|Malta|Europe|Valletta;MD|Moldova|Europe|Chișinău;ME|Montenegro|Europe|Podgorica;NL|Netherlands|Europe|;"
"MK|North Macedonia|Europe|Skopje;NO|Norway|Europe|Oslo;PL|Poland|Europe|Warsaw;PT|Portugal|Europe|Lisbon;RO|Romania|Europe|Bucharest;RS|Serbia|Europe|Belgrade;"
"SK|Slovakia|Europe|Bratislava;SI|Slovenia|Europe|Ljubljana;ES|Spain|Europe|Madrid;SE|Sweden|Europe|Stockholm;CH|Switzerland|Europe|;UA|Ukraine|Europe|Kyiv;"
"GB|United Kingdom|Europe|London;RU|Russia||Moscow;TR|Turkey||Ankara;CY|Cyprus||Nicosia;GE|Georgia||Tbilisi;AM|Armenia||Yerevan;AZ|Azerbaijan||Baku;KZ|Kazakhstan||Astana;"
"AF|Afghanistan|Asia|Kabul;BH|Bahrain|Asia|Manama;BD|Bangladesh|Asia|Dhaka;BT|Bhutan|Asia|Thimphu;BN|Brunei|Asia|Bandar Seri Begawan;KH|Cambodia|Asia|Phnom Penh;"
"CN|China|Asia|Beijing;IN|India|Asia|New Delhi;ID|Indonesia|Asia|;IR|Iran|Asia|Tehran;IQ|Iraq|Asia|Baghdad;IL|Israel|Asia|;JP|Japan|Asia|Tokyo;JO|Jordan|Asia|Amman;"
"KW|Kuwait|Asia|Kuwait City;KG|Kyrgyzstan|Asia|Bishkek;LA|Laos|Asia|Vientiane;LB|Lebanon|Asia|Beirut;MY|Malaysia|Asia|Kuala Lumpur;MV|Maldives|Asia|Malé;"
"MN|Mongolia|Asia|Ulaanbaatar;MM|Myanmar|Asia|Naypyidaw;NP|Nepal|Asia|Kathmandu;KP|North Korea|Asia|Pyongyang;OM|Oman|Asia|Muscat;PK|Pakistan|Asia|Islamabad;"
"PH|Philippines|Asia|Manila;QA|Qatar|Asia|Doha;SA|Saudi Arabia|Asia|Riyadh;SG|Singapore|Asia|;KR|South Korea|Asia|Seoul;LK|Sri Lanka|Asia|;SY|Syria|Asia|Damascus;"
"TJ|Tajikistan|Asia|Dushanbe;TH|Thailand|Asia|Bangkok;TL|Timor-Leste|Asia|Dili;TM|Turkmenistan|Asia|Ashgabat;AE|United Arab Emirates|Asia|Abu Dhabi;"
"UZ|Uzbekistan|Asia|Tashkent;VN|Vietnam|Asia|Hanoi;YE|Yemen|Asia|;"
"DZ|Algeria|Africa|Algiers;AO|Angola|Africa|Luanda;BJ|Benin|Africa|;BW|Botswana|Africa|Gaborone;BF|Burkina Faso|Africa|Ouagadougou;BI|Burundi|Africa|;"
"CM|Cameroon|Africa|Yaoundé;CV|Cape Verde|Africa|Praia;CF|Central African Republic|Africa|Bangui;TD|Chad|Africa|N’Djamena;KM|Comoros|Africa|Moroni;"
"CD|DR Congo|Africa|Kinshasa;CG|Republic of the Congo|Africa|Brazzaville;CI|Côte d’Ivoire|Africa|;DJ|Djibouti|Africa|Djibouti;EG|Egypt|Africa|Cairo;"
"GQ|Equatorial Guinea|Africa|;ER|Eritrea|Africa|Asmara;SZ|Eswatini|Africa|;ET|Ethiopia|Africa|Addis Ababa;GA|Gabon|Africa|Libreville;GM|Gambia|Africa|Banjul;"
"GH|Ghana|Africa|Accra;GN|Guinea|Africa|Conakry;GW|Guinea-Bissau|Africa|Bissau;KE|Kenya|Africa|Nairobi;LS|Lesotho|Africa|Maseru;LR|Liberia|Africa|Monrovia;"
"LY|Libya|Africa|Tripoli;MG|Madagascar|Africa|Antananarivo;MW|Malawi|Africa|Lilongwe;ML|Mali|Africa|Bamako;MR|Mauritania|Africa|Nouakchott;MU|Mauritius|Africa|Port Louis;"
"MA|Morocco|Africa|Rabat;MZ|Mozambique|Africa|Maputo;NA|Namibia|Africa|Windhoek;NE|Niger|Africa|Niamey;NG|Nigeria|Africa|Abuja;RW|Rwanda|Africa|Kigali;"
"SN|Senegal|Africa|Dakar;SC|Seychelles|Africa|Victoria;SL|Sierra Leone|Africa|Freetown;SO|Somalia|Africa|Mogadishu;ZA|South Africa|Africa|;SS|South Sudan|Africa|Juba;"
"SD|Sudan|Africa|Khartoum;TZ|Tanzania|Africa|;TG|Togo|Africa|Lomé;TN|Tunisia|Africa|Tunis;UG|Uganda|Africa|Kampala;ZM|Zambia|Africa|Lusaka;ZW|Zimbabwe|Africa|Harare;"
"AG|Antigua and Barbuda|North America|Saint John’s;BS|Bahamas|North America|Nassau;BB|Barbados|North America|Bridgetown;BZ|Belize|North America|Belmopan;"
"CA|Canada|North America|Ottawa;CR|Costa Rica|North America|San José;CU|Cuba|North America|Havana;DM|Dominica|North America|Roseau;"
"DO|Dominican Republic|North America|Santo Domingo;SV|El Salvador|North America|San Salvador;GD|Grenada|North America|Saint George’s;GT|Guatemala|North America|Guatemala City;"
"HT|Haiti|North America|Port-au-Prince;HN|Honduras|North America|Tegucigalpa;JM|Jamaica|North America|Kingston;MX|Mexico|North America|Mexico City;"
"NI|Nicaragua|North America|Managua;PA|Panama|North America|Panama City;LC|Saint Lucia|North America|Castries;TT|Trinidad and Tobago|North America|Port of Spain;"
"US|United States|North America|Washington, D.C.;"
"AR|Argentina|South America|Buenos Aires;BO|Bolivia|South America|;BR|Brazil|South America|Brasília;CL|Chile|South America|Santiago;CO|Colombia|South America|Bogotá;"
"EC|Ecuador|South America|Quito;GY|Guyana|South America|Georgetown;PY|Paraguay|South America|Asunción;PE|Peru|South America|Lima;SR|Suriname|South America|Paramaribo;"
"UY|Uruguay|South America|Montevideo;VE|Venezuela|South America|Caracas;"
"AU|Australia|Oceania|Canberra;FJ|Fiji|Oceania|Suva;KI|Kiribati|Oceania|Tarawa;MH|Marshall Islands|Oceania|Majuro;FM|Micronesia|Oceania|Palikir;NR|Nauru|Oceania|;"
"NZ|New Zealand|Oceania|Wellington;PW|Palau|Oceania|Ngerulmud;PG|Papua New Guinea|Oceania|Port Moresby;WS|Samoa|Oceania|Apia;SB|Solomon Islands|Oceania|Honiara;"
"TO|Tonga|Oceania|Nukuʻalofa;TV|Tuvalu|Oceania|;VU|Vanuatu|Oceania|Port Vila")
ctry = [r.split('|') for r in C.split(';')]
THE = {'United States', 'United Kingdom', 'United Arab Emirates', 'Netherlands', 'Philippines', 'Bahamas', 'Gambia', 'Czech Republic',
       'Maldives', 'Marshall Islands', 'Seychelles', 'Solomon Islands', 'Comoros', 'Central African Republic', 'Dominican Republic'}
nm = lambda n: ('the ' + n) if n in THE else n
flag = lambda c: ''.join(chr(0x1F1E6 + ord(x) - 65) for x in c)
names = [r[1] for r in ctry]
FAMOUS = set('IN US GB FR DE IT JP CN BR CA AU RU ES MX ZA EG PK BD NP LK TH KR AR NL SE CH TR SA AE NZ ID'.split())
NOFLAG = {'TD', 'CI'}
CONT = ['Africa', 'Asia', 'Europe', 'North America', 'South America', 'Oceania']
for code, n, cont, cap in ctry:
    if code not in NOFLAG:
        add(3, 'easy' if code in FAMOUS else 'medium', f'Which country’s flag is this?\n{flag(code)}', n, others(names, n), f'That is the flag of {n}.')
    if cont:
        add(3, 'easy' if code in FAMOUS else 'medium', f'Which continent is {nm(n)} in?', cont, others(CONT, cont), f'{n} is in {cont}.')
    if cap:
        add(3, 'easy' if code in FAMOUS else 'medium', f'What is the capital of {nm(n)}?', cap, others([r[3] for r in ctry if r[3]], cap), f'{cap} is the capital of {n}.')

USC = ("Alabama:Montgomery;Alaska:Juneau;Arizona:Phoenix;Arkansas:Little Rock;California:Sacramento;Colorado:Denver;Connecticut:Hartford;Delaware:Dover;"
"Florida:Tallahassee;Georgia:Atlanta;Hawaii:Honolulu;Idaho:Boise;Illinois:Springfield;Indiana:Indianapolis;Iowa:Des Moines;Kansas:Topeka;Kentucky:Frankfort;"
"Louisiana:Baton Rouge;Maine:Augusta;Maryland:Annapolis;Massachusetts:Boston;Michigan:Lansing;Minnesota:Saint Paul;Mississippi:Jackson;Missouri:Jefferson City;"
"Montana:Helena;Nebraska:Lincoln;Nevada:Carson City;New Hampshire:Concord;New Jersey:Trenton;New Mexico:Santa Fe;New York:Albany;North Carolina:Raleigh;"
"North Dakota:Bismarck;Ohio:Columbus;Oklahoma:Oklahoma City;Oregon:Salem;Pennsylvania:Harrisburg;Rhode Island:Providence;South Carolina:Columbia;South Dakota:Pierre;"
"Tennessee:Nashville;Texas:Austin;Utah:Salt Lake City;Vermont:Montpelier;Virginia:Richmond;Washington:Olympia;West Virginia:Charleston;Wisconsin:Madison;Wyoming:Cheyenne")
us = table(USC); pool = [c for _, c in us]
for k, v in us: add(3, 'hard', f'What is the capital of the US state of {k}?', v, others(pool, v), f'{v} is the capital of {k}.')

CITY = ("Mysuru:Karnataka;Pune:Maharashtra;Nagpur:Maharashtra;Nashik:Maharashtra;Surat:Gujarat;Ahmedabad:Gujarat;Vadodara:Gujarat;Rajkot:Gujarat;Udaipur:Rajasthan;"
"Jodhpur:Rajasthan;Pushkar:Rajasthan;Amritsar:Punjab;Ludhiana:Punjab;Kochi:Kerala;Thrissur:Kerala;Kozhikode:Kerala;Madurai:Tamil Nadu;Coimbatore:Tamil Nadu;Ooty:Tamil Nadu;"
"Visakhapatnam:Andhra Pradesh;Vijayawada:Andhra Pradesh;Warangal:Telangana;Varanasi:Uttar Pradesh;Agra:Uttar Pradesh;Kanpur:Uttar Pradesh;Indore:Madhya Pradesh;"
"Gwalior:Madhya Pradesh;Cuttack:Odisha;Puri:Odisha;Darjeeling:West Bengal;Siliguri:West Bengal;Guwahati:Assam;Jamshedpur:Jharkhand;Dhanbad:Jharkhand;"
"Mangaluru:Karnataka;Hubballi:Karnataka;Nainital:Uttarakhand;Haridwar:Uttarakhand;Rishikesh:Uttarakhand;Manali:Himachal Pradesh;Gaya:Bihar")
ci = table(CITY); pool = sorted(set(s for _, s in ci))
for k, v in ci: add(3, 'medium', f'In which Indian state is the city of {k}?', v, others(pool, v))

# ---------------- emoji picture rounds (kids) ----------------
emoji_round(1, 'Which animal is this?',
"🐶:Dog;🐱:Cat;🐭:Mouse;🐹:Hamster;🐰:Rabbit;🦊:Fox;🐻:Bear;🐼:Panda;🐨:Koala;🐯:Tiger;🦁:Lion;🐮:Cow;🐷:Pig;🐸:Frog;🐵:Monkey;🐔:Chicken;🐧:Penguin;🦆:Duck;"
"🦅:Eagle;🦉:Owl;🦇:Bat;🐺:Wolf;🐴:Horse;🐝:Bee;🐛:Caterpillar;🦋:Butterfly;🐌:Snail;🐞:Ladybird;🐜:Ant;🦂:Scorpion;🐢:Turtle;🐍:Snake;🦎:Lizard;🐙:Octopus;"
"🦀:Crab;🐬:Dolphin;🐳:Whale;🦈:Shark;🐊:Crocodile;🐆:Leopard;🦓:Zebra;🦍:Gorilla;🐘:Elephant;🦏:Rhinoceros;🦛:Hippopotamus;🐪:Camel;🦒:Giraffe;🦘:Kangaroo;"
"🐑:Sheep;🐐:Goat;🦌:Deer;🦃:Turkey;🦚:Peacock;🦜:Parrot;🦢:Swan;🦩:Flamingo;🦔:Hedgehog;🦦:Otter;🦥:Sloth;🐿️:Squirrel;🦙:Llama;🦬:Bison")
emoji_round(0, 'What food is this?',
"🍎:Apple;🍌:Banana;🍇:Grapes;🍓:Strawberry;🍉:Watermelon;🍊:Orange;🍋:Lemon;🍍:Pineapple;🥭:Mango;🍑:Peach;🍒:Cherries;🥥:Coconut;🥝:Kiwi;🍅:Tomato;"
"🍆:Brinjal (aubergine);🥕:Carrot;🌽:Corn;🥔:Potato;🥦:Broccoli;🍄:Mushroom;🥜:Peanuts;🍞:Bread;🧀:Cheese;🥚:Egg;🍕:Pizza;🍔:Burger;🍟:French fries;"
"🌭:Hot dog;🍩:Doughnut;🍪:Cookie;🎂:Birthday cake;🍫:Chocolate;🍿:Popcorn;🍦:Ice cream;🥛:Milk;🍯:Honey")
emoji_round(5, 'Which vehicle is this?',
"🚗:Car;🚌:Bus;🚑:Ambulance;🚒:Fire engine;🚓:Police car;🚚:Truck;🚜:Tractor;🏍️:Motorcycle;🚲:Bicycle;🛴:Kick scooter;🚂:Steam train;🚁:Helicopter;"
"✈️:Aeroplane;🚀:Rocket;🚢:Ship;⛵:Sailboat;🛶:Canoe;🚇:Metro;🚡:Cable car;🛺:Auto rickshaw")
emoji_round(5, 'Which gadget is this?',
"💻:Laptop;📱:Mobile phone;⌚:Wrist watch;📷:Camera;📺:Television;🔋:Battery;💡:Light bulb;🖨️:Printer;🎧:Headphones;⌨️:Keyboard;🖱️:Computer mouse;🔦:Torch;📻:Radio;☎️:Telephone;🖥️:Desktop computer")
emoji_round(4, 'Which sport is this?',
"⚽:Football;🏏:Cricket;🏀:Basketball;🏸:Badminton;🎾:Tennis;🏐:Volleyball;🏑:Field hockey;🏒:Ice hockey;🏓:Table tennis;🥊:Boxing;⛳:Golf;🏹:Archery;🏊:Swimming;"
"🚴:Cycling;🏋️:Weightlifting;🤸:Gymnastics;🏄:Surfing;⛸️:Ice skating;🎳:Bowling;🏉:Rugby;⚾:Baseball")
emoji_round(6, 'Which musical instrument is this?', "🎸:Guitar;🎹:Piano;🥁:Drum;🎺:Trumpet;🎷:Saxophone;🎻:Violin;🪕:Banjo;🪗:Accordion;🎤:Microphone")
CNT = [('🍎', 'apples'), ('⭐', 'stars'), ('🐟', 'fish'), ('🎈', 'balloons'), ('🚗', 'cars'), ('🌸', 'flowers'), ('🐱', 'cats'), ('⚽', 'footballs'),
       ('🍪', 'cookies'), ('🦋', 'butterflies'), ('🍌', 'bananas'), ('🐝', 'bees')]
for e, pl in CNT:
    for n in range(2, 13): add(0, 'easy', f'How many {pl} are there?\n{e * n}', n, numwrong(n, (-3, -2, -1, 1, 2, 3)), 'Count them one by one.')

# ---------------- kids: language, numbers, time ----------------
AL = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
for i in range(25): add(0, 'easy', f'Which letter comes right after {AL[i]} in the alphabet?', AL[i + 1], rnd.sample([x for x in AL if x != AL[i + 1]], 3))
for i in range(1, 26): add(0, 'easy', f'Which letter comes right before {AL[i]} in the alphabet?', AL[i - 1], rnd.sample([x for x in AL if x != AL[i - 1]], 3))
ON = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split()
TN = 'x x twenty thirty forty fifty sixty seventy eighty ninety'.split()
words = lambda n: ON[n] if n < 20 else TN[n // 10] + ('' if n % 10 == 0 else '-' + ON[n % 10])
for n in rnd.sample(range(21, 100), 60):
    add(0, 'easy', f'Which number is written as “{words(n)}”?', n, numwrong(n, (-10, -1, 1, 10, -9, 9, -11, 11)))
def roman(n):
    s = ''
    for v, r in [(10, 'X'), (9, 'IX'), (5, 'V'), (4, 'IV'), (1, 'I')]:
        while n >= v: s += r; n -= v
    return s
for n in range(4, 40): add(0, 'medium', f'Which number is the Roman numeral {roman(n)}?', n, numwrong(n, (-5, -3, -2, -1, 1, 2, 3, 5, 10, -10)))
DY = 'Monday Tuesday Wednesday Thursday Friday Saturday Sunday'.split()
MO = 'January February March April May June July August September October November December'.split()
for L, nm_ in ((DY, 'day'), (MO, 'month')):
    for i, x in enumerate(L):
        add(0, 'easy', f'Which {nm_} comes right after {x}?', L[(i + 1) % len(L)], others(L, L[(i + 1) % len(L)]))
        add(0, 'easy', f'Which {nm_} comes right before {x}?', L[i - 1], others(L, L[i - 1]))
for i, m in enumerate(MO):
    if m != 'February':
        d = 31 if m in ('January', 'March', 'May', 'July', 'August', 'October', 'December') else 30
        add(0, 'medium', f'How many days are there in {m}?', d, [x for x in (28, 29, 30, 31) if x != d])
    add(0, 'easy', f'Which month is number {i + 1} of the year?', m, others(MO, m))
for s, n in [('triangle', 3), ('square', 4), ('rectangle', 4), ('pentagon', 5), ('hexagon', 6), ('heptagon', 7), ('octagon', 8), ('nonagon', 9), ('decagon', 10)]:
    add(1, 'easy', f'How many sides does {"an" if s[0] in "aeiou" else "a"} {s} have?', n, numwrong(n, (-2, -1, 1, 2, 3)))
PL = 'Mercury Venus Earth Mars Jupiter Saturn Uranus Neptune'.split()
for i, p in enumerate(PL): add(1, 'medium', f'Which planet is number {i + 1} from the Sun?', p, others(PL, p))
OPP = table("hot:cold;big:small;up:down;day:night;happy:sad;fast:slow;full:empty;open:close;young:old;rich:poor;long:short;in:out;early:late;clean:dirty;strong:weak;wet:dry;"
"thick:thin;heavy:light;sweet:sour;near:far;win:lose;push:pull;buy:sell;come:go;give:take;love:hate;laugh:cry;always:never;remember:forget;increase:decrease;"
"expensive:cheap;brave:cowardly;polite:rude;noisy:quiet;smooth:rough;easy:difficult"); pool = [b for _, b in OPP]
for a, b in OPP: add(0, 'easy', f'What is the opposite of “{a}”?', b, others(pool, b))
SND = table("cow:moo;dog:woof;cat:meow;sheep:baa;duck:quack;horse:neigh;lion:roar;pig:oink;frog:ribbit;owl:hoot;bee:buzz;snake:hiss;donkey:hee-haw;crow:caw"); pool = [a for a, _ in SND]
for a, s in SND: add(1, 'easy', f'Which animal makes the sound “{s}”?', a.capitalize(), [x.capitalize() for x in others(pool, a)])
BB = table("cow:calf;dog:puppy;cat:kitten;sheep:lamb;horse:foal;pig:piglet;duck:duckling;goat:kid;frog:tadpole;lion:cub;chicken:chick;deer:fawn;swan:cygnet"); pool = [b for _, b in BB]
for a, b in BB: add(1, 'easy', f'What is a baby {a} called?', b.capitalize(), [x.capitalize() for x in others(pool, b)])
HM = table("bee:hive;bird:nest;dog:kennel;spider:web;fox:den;rabbit:burrow;horse:stable;pig:sty"); pool = [b for _, b in HM]
for a, b in HM: add(1, 'medium', f'What do we call the home of a {a}?', b.capitalize(), [x.capitalize() for x in others(pool, b)])
AN = table("Hydrogen:1;Helium:2;Lithium:3;Carbon:6;Nitrogen:7;Oxygen:8;Fluorine:9;Neon:10;Sodium:11;Magnesium:12;Aluminium:13;Silicon:14;Phosphorus:15;Sulfur:16;"
"Chlorine:17;Argon:18;Potassium:19;Calcium:20;Copper:29;Zinc:30;Nickel:28;Iron:26;Silver:47;Tin:50;Iodine:53;Platinum:78;Gold:79;Mercury:80;Lead:82;Uranium:92")
for k, v in AN: add(1, 'hard', f'What is the atomic number of {k.lower()}?', v, numwrong(int(v), (-3, -2, -1, 1, 2, 3, 5, -5)))

def mcq(cat, diff, rows):
    for q, r, w in rows: add(cat, diff, q, r, w)
mcq(1, 'easy', [
 ('Which is the only mammal that can truly fly?', 'Bat', ['Flying squirrel', 'Sugar glider', 'Penguin']),
 ('Which animal is called the Ship of the Desert?', 'Camel', ['Horse', 'Donkey', 'Elephant']),
 ('How many hearts does an octopus have?', '3', ['1', '2', '4']),
 ('What is the largest organ of the human body?', 'Skin', ['Liver', 'Heart', 'Brain']),
 ('Which fruit has its seeds on the outside?', 'Strawberry', ['Apple', 'Banana', 'Orange']),
 ('What do giant pandas mostly eat?', 'Bamboo', ['Grass', 'Fish', 'Berries']),
 ('Which planet spins on its side?', 'Uranus', ['Mars', 'Venus', 'Jupiter']),
 ('Which bird is famous for being able to fly backwards?', 'Hummingbird', ['Eagle', 'Sparrow', 'Crow']),
 ('What do you call a group of lions?', 'Pride', ['Herd', 'Pack', 'Flock']),
 ('How many colours are there in a rainbow?', '7', ['5', '6', '8']),
 ('How many legs does an insect have?', '6', ['4', '8', '10']),
 ('Which sense do we use our nose for?', 'Smell', ['Taste', 'Hearing', 'Touch']),
 ('Which organ helps us breathe?', 'Lungs', ['Heart', 'Stomach', 'Liver']),
 ('Which part of a plant makes food using sunlight?', 'Leaves', ['Roots', 'Stem', 'Seeds']),
 ('What is frozen water called?', 'Ice', ['Steam', 'Dew', 'Mist']),
 ('What is the name of the galaxy we live in?', 'Milky Way', ['Andromeda', 'Whirlpool', 'Sombrero'])])
mcq(0, 'easy', [
 ('Which colour do you get by mixing red and white?', 'Pink', ['Orange', 'Purple', 'Brown']),
 ('Which colour do you get by mixing red and yellow?', 'Orange', ['Green', 'Purple', 'Pink']),
 ('Which colour do you get by mixing blue and red?', 'Purple', ['Green', 'Orange', 'Brown']),
 ('How many hours are there in one day?', '24', ['12', '60', '48']),
 ('How many minutes are there in one hour?', '60', ['30', '100', '24']),
 ('How many months are there in a year?', '12', ['10', '11', '13']),
 ('How many letters are there in the English alphabet?', '26', ['24', '25', '28']),
 ('How many wheels does a bicycle have?', '2', ['1', '3', '4'])])
mcq(2, 'medium', [
 ('Who proposed the theory of relativity?', 'Albert Einstein', ['Isaac Newton', 'Galileo Galilei', 'Stephen Hawking']),
 ('Who discovered the laws of motion and gravity?', 'Isaac Newton', ['Albert Einstein', 'Galileo Galilei', 'Nikola Tesla']),
 ('Who proposed the theory of evolution by natural selection?', 'Charles Darwin', ['Gregor Mendel', 'Louis Pasteur', 'Isaac Newton']),
 ('Who invented the telephone?', 'Alexander Graham Bell', ['Thomas Edison', 'Nikola Tesla', 'Guglielmo Marconi']),
 ('Who developed the first polio vaccine?', 'Jonas Salk', ['Edward Jenner', 'Louis Pasteur', 'Alexander Fleming']),
 ('Who created the first periodic table of elements?', 'Dmitri Mendeleev', ['Marie Curie', 'Niels Bohr', 'John Dalton']),
 ('Who discovered the elements radium and polonium?', 'Marie Curie', ['Rosalind Franklin', 'Ada Lovelace', 'Lise Meitner']),
 ('Who developed the smallpox vaccine?', 'Edward Jenner', ['Louis Pasteur', 'Jonas Salk', 'Robert Koch']),
 ('Who is known as the Father of the Computer?', 'Charles Babbage', ['Alan Turing', 'Bill Gates', 'Steve Jobs']),
 ('Who is known as the Missile Man of India?', 'A. P. J. Abdul Kalam', ['Homi Bhabha', 'Vikram Sarabhai', 'C. V. Raman']),
 ('Who is known as the Father of the Indian Space Programme?', 'Vikram Sarabhai', ['A. P. J. Abdul Kalam', 'C. V. Raman', 'Homi Bhabha']),
 ('Who is known as the Father of the Nation in India?', 'Mahatma Gandhi', ['Jawaharlal Nehru', 'Sardar Patel', 'B. R. Ambedkar']),
 ('Who was the first man to walk on the Moon?', 'Neil Armstrong', ['Buzz Aldrin', 'Yuri Gagarin', 'Michael Collins']),
 ('Who was the first woman to travel into space?', 'Valentina Tereshkova', ['Sally Ride', 'Kalpana Chawla', 'Sunita Williams']),
 ('Who was the first Indian to travel in space?', 'Rakesh Sharma', ['Kalpana Chawla', 'Ravish Malhotra', 'Sunita Williams']),
 ('Who climbed Mount Everest with Tenzing Norgay in 1953?', 'Edmund Hillary', ['George Mallory', 'Reinhold Messner', 'Junko Tabei']),
 ('Which Indian woman was the first to climb Mount Everest?', 'Bachendri Pal', ['Santosh Yadav', 'Arunima Sinha', 'Kalpana Chawla']),
 ('Who is known as the Flying Sikh?', 'Milkha Singh', ['Kapil Dev', 'Dhyan Chand', 'P. T. Usha'])])
mcq(6, 'easy', [
 ('What is the name of the boy who never grows up?', 'Peter Pan', ['Pinocchio', 'Mowgli', 'Tarzan']),
 ('Which cartoon character lives in a pineapple under the sea?', 'SpongeBob SquarePants', ['Patrick Star', 'Squidward Tentacles', 'Mr. Krabs']),
 ('Which fairy-tale character lost a glass slipper at a ball?', 'Cinderella', ['Snow White', 'Rapunzel', 'Belle']),
 ('What colour is Pikachu?', 'Yellow', ['Red', 'Blue', 'Green']),
 ('Which cartoon cat chases a mouse named Jerry?', 'Tom', ['Garfield', 'Sylvester', 'Felix']),
 ('In The Jungle Book, what is the name of the friendly bear?', 'Baloo', ['Bagheera', 'Shere Khan', 'Kaa']),
 ('Which green ogre stars in his own animated film series?', 'Shrek', ['Grinch', 'Gru', 'Fiona']),
 ('Which superhero is bitten by a radioactive spider?', 'Spider-Man', ['Batman', 'Superman', 'Thor'])])

# ---------------- merge with the earlier 455, fix grammar, drop repeats ----------------
base = json.load(open('my_questions.json', encoding='utf-8'))
ALL = base + NEW
for x in ALL:
    for n in THE: x[2] = x[2].replace(f'capital of {n}?', f'capital of the {n}?')
key = lambda q: re.sub(r'[\s.,?!’\'"“”]+', ' ', q.lower()).strip()
seen, final = set(), []
for x in ALL:
    k = key(x[2])
    if k not in seen: seen.add(k); final.append(x)

# ---------------- filler: easy school maths, only as many as needed ----------------
def maths():
    P = []
    ad = [(a, b) for a in range(12, 99) for b in range(a, 99)]; rnd.shuffle(ad)
    P.append([(0, 'easy' if a + b < 100 else 'medium', f'What is {a} + {b}?', a + b) for a, b in ad])
    sb = [(a, b) for a in range(20, 100) for b in range(11, a - 9)]; rnd.shuffle(sb)
    P.append([(0, 'easy' if a < 60 else 'medium', f'What is {a} − {b}?', a - b) for a, b in sb])
    ml = [(a, b) for a in range(3, 21) for b in range(a, 21)]; rnd.shuffle(ml)
    P.append([(0, 'medium', f'What is {a} × {b}?', a * b) for a, b in ml])
    dv = [(q * d, d, q) for d in range(2, 13) for q in range(2, 16)]; rnd.shuffle(dv)
    P.append([(0, 'medium', f'What is {p} ÷ {d}?', q) for p, d, q in dv])
    P.append([(1, 'easy', f'What is double {n}?', 2 * n) for n in rnd.sample(range(6, 100), 90)])
    P.append([(1, 'easy', f'What is half of {n}?', n // 2) for n in rnd.sample(range(10, 200, 2), 90)])
    pt = [(s, d) for s in range(1, 21) for d in range(2, 10)]; rnd.shuffle(pt)
    P.append([(1, 'medium', 'What comes next? ' + ', '.join(str(s + d * i) for i in range(4)) + ', ?', s + 4 * d) for s, d in pt])
    return P
P = maths(); i = 0
while len(final) < TARGET:
    lst = P[i % len(P)]
    if lst:
        cat, diff, q, a = lst.pop(); 
        if key(q) not in seen:
            seen.add(key(q)); final.append([cat, diff, q, [str(a)] + [str(w) for w in numwrong(a)], f'The answer is {a}.'])
    i += 1
    if not any(P): break

# ---------------- write database ----------------
cnt, db = Counter(), []
for cat, diff, q, opts, expl in final:
    assert len(opts) == 4 and len(set(opts)) == 4, q
    right = opts[0]; o = opts[:]; rnd.shuffle(o); cnt[cat] += 1
    db.append({'id': f'{PFX[cat]}_{cnt[cat]:04d}', 'category': CATS[cat], 'difficulty': diff, 'question': q, 'options': o,
               'correctAnswer': o.index(right), 'explanation': expl, 'language': 'en'})
os.makedirs('data', exist_ok=True)
json.dump(db, open('data/questions.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
open('data/questions.js', 'w', encoding='utf-8').write('window.D7_DB=' + json.dumps(db, ensure_ascii=False, separators=(',', ':')) + ';')
print(len(db), 'questions', {CATS[c]: n for c, n in sorted(cnt.items())}, 'maths filler:', len(db) - len(base) - len(NEW))
