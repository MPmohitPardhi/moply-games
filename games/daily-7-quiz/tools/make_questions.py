#!/usr/bin/env python3
"""Creates my_questions.json from hand-written fact tables. Each fact is used once.
Entry format: [category, difficulty, question, [correct, wrong, wrong, wrong], explanation]
Categories: 0 General, 1 Science, 2 History, 3 Geography, 4 Sports, 5 Technology, 6 Entertainment"""
import ast, json, random, re, sys
rnd = random.Random(11)
OUT = []

def add(cat, diff, q, right, wrong, expl=''):
    right = str(right); wrong = [str(w) for w in wrong]
    assert len(set([right] + wrong)) == 4, q
    OUT.append([cat, diff, q, [right] + wrong, expl or f'The correct answer is {right}.'])

def table(s): return [p.split(':') for p in s.split(';')]
def others(pool, right, n=3): return rnd.sample([x for x in pool if x != right], n)
def level(i, a, b): return 'easy' if i < a else 'medium' if i < b else 'hard'
def numwrong(a, offs=(-10, -5, -3, -2, -1, 1, 2, 3, 5, 10), cap=None):
    w = []
    for o in rnd.sample(offs, len(offs)):
        x = a + o
        if x > 0 and x != a and x not in w and (cap is None or x <= cap): w.append(x)
        if len(w) == 3: break
    return w
def mcq(cat, diff, rows):          # rows: (question, right, [wrong x3])
    for q, r, w in rows: add(cat, diff, q, r, w)

CAPS = ("France:Paris;Germany:Berlin;Italy:Rome;Spain:Madrid;United Kingdom:London;Russia:Moscow;China:Beijing;India:New Delhi;"
 "United States:Washington, D.C.;Canada:Ottawa;Brazil:Brasília;Egypt:Cairo;Mexico:Mexico City;South Korea:Seoul;Argentina:Buenos Aires;"
 "Turkey:Ankara;Greece:Athens;Portugal:Lisbon;Ireland:Dublin;Norway:Oslo;Sweden:Stockholm;Thailand:Bangkok;Pakistan:Islamabad;Nepal:Kathmandu;"
 "New Zealand:Wellington;Kenya:Nairobi;Nigeria:Abuja;Poland:Warsaw;Austria:Vienna;Belgium:Brussels;Finland:Helsinki;Denmark:Copenhagen;"
 "Hungary:Budapest;Czech Republic:Prague;Ukraine:Kyiv;Iran:Tehran;Iraq:Baghdad;Saudi Arabia:Riyadh;Bangladesh:Dhaka;Bhutan:Thimphu;"
 "Vietnam:Hanoi;Philippines:Manila;Chile:Santiago;Peru:Lima;Colombia:Bogotá;Cuba:Havana;Ghana:Accra;Ethiopia:Addis Ababa;Morocco:Rabat;"
 "Algeria:Algiers;Afghanistan:Kabul;Mongolia:Ulaanbaatar;Cambodia:Phnom Penh;Laos:Vientiane;Jordan:Amman;Lebanon:Beirut;Syria:Damascus;"
 "Qatar:Doha;Kuwait:Kuwait City;Iceland:Reykjavik;Romania:Bucharest;Bulgaria:Sofia;Serbia:Belgrade;Croatia:Zagreb;Uganda:Kampala;"
 "Zimbabwe:Harare;Zambia:Lusaka;Senegal:Dakar;Libya:Tripoli;Tunisia:Tunis;Sudan:Khartoum;Angola:Luanda;Mozambique:Maputo;"
 "Madagascar:Antananarivo;Ecuador:Quito;Uruguay:Montevideo;Paraguay:Asunción;Panama:Panama City;Jamaica:Kingston;Kazakhstan:Astana;"
 "Uzbekistan:Tashkent;Maldives:Malé;Estonia:Tallinn;Latvia:Riga;Lithuania:Vilnius;Slovakia:Bratislava;Slovenia:Ljubljana;Belarus:Minsk;"
 "Malta:Valletta;Cyprus:Nicosia")
caps = table(CAPS); pool = [c for _, c in caps]
for i, (k, v) in enumerate(caps):
    add(3, level(i, 25, 60), f'What is the capital of {k}?', v, others(pool, v), f'{v} is the capital of {k}.')

STATES = ("Assam:Dispur;Bihar:Patna;Chhattisgarh:Raipur;Goa:Panaji;Gujarat:Gandhinagar;Himachal Pradesh:Shimla;Jharkhand:Ranchi;"
 "Karnataka:Bengaluru;Kerala:Thiruvananthapuram;Madhya Pradesh:Bhopal;Maharashtra:Mumbai;Manipur:Imphal;Meghalaya:Shillong;Mizoram:Aizawl;"
 "Nagaland:Kohima;Odisha:Bhubaneswar;Rajasthan:Jaipur;Sikkim:Gangtok;Tamil Nadu:Chennai;Telangana:Hyderabad;Tripura:Agartala;"
 "Uttar Pradesh:Lucknow;West Bengal:Kolkata;Arunachal Pradesh:Itanagar")
st = table(STATES); pool = [c for _, c in st]
for i, (k, v) in enumerate(st):
    add(3, level(i, 8, 18), f'What is the capital of the Indian state of {k}?', v, others(pool, v), f'{v} is the capital of {k}.')

LM = ("the Eiffel Tower:France;the Taj Mahal:India;the Colosseum:Italy;the Statue of Liberty:United States;Big Ben:United Kingdom;"
 "the Great Wall:China;Machu Picchu:Peru;Christ the Redeemer:Brazil;the Sydney Opera House:Australia;the Burj Khalifa:United Arab Emirates;"
 "Angkor Wat:Cambodia;Petra:Jordan;Mount Fuji:Japan;the Parthenon:Greece;the Brandenburg Gate:Germany;the CN Tower:Canada;"
 "the Kremlin:Russia;the Hagia Sophia:Turkey;the Sagrada Família:Spain;Table Mountain:South Africa;Borobudur:Indonesia;the Golden Temple:India")
lm = table(LM); pool = sorted(set(c for _, c in lm))
for i, (k, v) in enumerate(lm):
    add(3, level(i, 10, 18), f'In which country is {k} located?', v, others(pool, v))

CUR = ("Japan:yen;the United Kingdom:pound sterling;India:rupee;the United States:US dollar;China:yuan;Russia:rouble;Switzerland:Swiss franc;"
 "Brazil:real;Mexico:peso;South Korea:won;Thailand:baht;Turkey:lira;Saudi Arabia:riyal;Poland:zloty;Sweden:krona;Vietnam:dong;"
 "South Africa:rand;Nigeria:naira;Germany:euro")
cu = table(CUR); pool = [c for _, c in cu]
for i, (k, v) in enumerate(cu):
    add(0, level(i, 5, 14), f'What is the official currency of {k}?', v, others(pool, v))

EL = ("Hydrogen:H;Helium:He;Carbon:C;Nitrogen:N;Oxygen:O;Sodium:Na;Iron:Fe;Gold:Au;Silver:Ag;Copper:Cu;Potassium:K;Calcium:Ca;"
 "Mercury:Hg;Lead:Pb;Tin:Sn;Zinc:Zn;Neon:Ne;Chlorine:Cl;Sulfur:S;Aluminium:Al;Magnesium:Mg;Silicon:Si;Phosphorus:P;Lithium:Li;"
 "Nickel:Ni;Platinum:Pt;Uranium:U;Iodine:I;Fluorine:F;Argon:Ar")
el = table(EL); pool = [c for _, c in el]
for i, (k, v) in enumerate(el):
    add(1, level(i, 8, 20), f'What is the chemical symbol for {k.lower()}?', v, others(pool, v), f'The symbol for {k.lower()} is {v}.')

mcq(1, 'easy', [
 ('Which is the largest planet in our Solar System?', 'Jupiter', ['Saturn', 'Neptune', 'Earth']),
 ('Which planet is closest to the Sun?', 'Mercury', ['Venus', 'Mars', 'Earth']),
 ('How many planets are in our Solar System?', '8', ['7', '9', '10']),
 ('Which planet is best known for its bright, prominent rings?', 'Saturn', ['Mars', 'Mercury', 'Venus']),
 ('Which force pulls objects towards the Earth?', 'Gravity', ['Magnetism', 'Friction', 'Inertia']),
 ('Which vitamin does our skin make from sunlight?', 'Vitamin D', ['Vitamin A', 'Vitamin C', 'Vitamin K']),
 ('At what temperature in °C does water boil at sea level?', '100', ['90', '80', '120']),
 ('At what temperature in °C does water freeze?', '0', ['10', '-10', '32']),
 ('Which blood cells carry oxygen around the body?', 'Red blood cells', ['White blood cells', 'Platelets', 'Nerve cells']),
 ('Which is the largest mammal in the world?', 'Blue whale', ['African elephant', 'Giraffe', 'Hippopotamus']),
 ('Which is the fastest land animal?', 'Cheetah', ['Lion', 'Horse', 'Leopard']),
 ('Which is the tallest living animal?', 'Giraffe', ['Elephant', 'Ostrich', 'Camel']),
 ('How many legs does a spider have?', '8', ['6', '10', '4']),
 ('What is a baby kangaroo called?', 'Joey', ['Cub', 'Pup', 'Calf']),
 ('Which is the closest star to Earth?', 'The Sun', ['Proxima Centauri', 'Sirius', 'Polaris']),
 ('How many natural satellites does Earth have?', '1', ['2', '0', '4']),
 ('Which organ pumps blood around the body?', 'Heart', ['Liver', 'Lungs', 'Kidney']),
 ('What do we call animals that eat only plants?', 'Herbivores', ['Carnivores', 'Omnivores', 'Insectivores']),
 ('Which part of a plant absorbs water from the soil?', 'Roots', ['Leaves', 'Flowers', 'Stem'])])
mcq(1, 'medium', [
 ('What is the centre of an atom called?', 'Nucleus', ['Electron', 'Orbit', 'Molecule']),
 ('How many bones does an adult human body have?', '206', ['106', '306', '256']),
 ('Which is the largest living bird?', 'Ostrich', ['Eagle', 'Emu', 'Albatross']),
 ('Which gas makes up most of Earth’s atmosphere?', 'Nitrogen', ['Oxygen', 'Carbon dioxide', 'Hydrogen']),
 ('What is it called when water vapour turns into liquid water?', 'Condensation', ['Evaporation', 'Freezing', 'Sublimation']),
 ('Which unit measures electric current?', 'Ampere', ['Volt', 'Watt', 'Ohm']),
 ('Which planet has the hottest surface in the Solar System?', 'Venus', ['Mercury', 'Mars', 'Jupiter'])])

rnd2 = random.Random(5); seen = set()
pairs = [(a, b) for a in range(6, 16) for b in range(a, 16)]
for a, b in rnd2.sample(pairs, 30):
    p = a * b; add(0, 'easy' if p <= 100 else 'medium', f'What is {a} × {b}?', p, numwrong(p))
for n in rnd2.sample(range(11, 26), 10): add(0, 'medium', f'What is {n} squared?', n * n, numwrong(n * n))
for r in rnd2.sample(range(4, 16), 10): add(0, 'medium', f'What is the square root of {r * r}?', r, numwrong(r, (-3, -2, -1, 1, 2, 3, 4)))
combos = [(p, n) for p in (10, 20, 25, 50, 75) for n in (40, 80, 120, 160, 200, 240, 360, 400)]
for p, n in rnd2.sample(combos, 10):
    v = p * n // 100; add(0, 'medium', f'What is {p}% of {n}?', v, numwrong(v, (-10, -5, -4, -2, 2, 4, 5, 10)))

mcq(0, 'easy', [
 ('What is the national animal of India?', 'Tiger', ['Lion', 'Elephant', 'Leopard']),
 ('What is the national bird of India?', 'Peacock', ['Parrot', 'Sparrow', 'Eagle']),
 ('What is the national flower of India?', 'Lotus', ['Rose', 'Marigold', 'Jasmine']),
 ('What is the national fruit of India?', 'Mango', ['Banana', 'Apple', 'Guava']),
 ('What is the national tree of India?', 'Banyan', ['Peepal', 'Neem', 'Teak']),
 ('Which river is India’s national river?', 'Ganga', ['Yamuna', 'Brahmaputra', 'Godavari']),
 ('Who wrote India’s national anthem, Jana Gana Mana?', 'Rabindranath Tagore', ['Bankim Chandra Chatterjee', 'Sarojini Naidu', 'Subramania Bharati']),
 ('Who wrote the national song Vande Mataram?', 'Bankim Chandra Chatterjee', ['Rabindranath Tagore', 'Muhammad Iqbal', 'Sarojini Naidu']),
 ('How many spokes are there in the Ashoka Chakra on India’s flag?', '24', ['12', '16', '32']),
 ('Which colour is at the top of the Indian flag?', 'Saffron', ['Green', 'White', 'Blue'])])

HIST = [("the Titanic sink", 1912), ("Apollo 11 land the first humans on the Moon", 1969), ("the French Revolution begin", 1789),
 ("World War I begin", 1914), ("World War II begin", 1939), ("India gain independence", 1947), ("Columbus first reach the Americas", 1492),
 ("Constantinople fall to the Ottomans", 1453), ("the United States declare independence", 1776), ("Mahatma Gandhi lead the Dandi Salt March", 1930),
 ("the Indian Constitution come into effect", 1950), ("the Battle of Plassey take place", 1757), ("the First Battle of Panipat take place", 1526),
 ("the Magna Carta get sealed", 1215), ("the Russian Revolution take place", 1917), ("the Wright brothers make their first powered flight", 1903),
 ("Alexander Fleming discover penicillin", 1928), ("the Soviet Union dissolve", 1991), ("Napoleon lose at Waterloo", 1815),
 ("the American Civil War begin", 1861), ("the Quit India Movement begin", 1942), ("the Jallianwala Bagh massacre take place", 1919),
 ("the Indian Rebellion against the East India Company begin", 1857), ("Mangalyaan reach Mars orbit", 2014),
 ("Chandrayaan-3 land near the Moon’s south pole", 2023), ("Nelson Mandela become President of South Africa", 1994),
 ("Mahatma Gandhi get assassinated", 1948), ("India launch its first Moon mission, Chandrayaan-1", 2008)]
YO = (-30, -20, -15, -12, -10, -8, -6, -5, -4, -3, 3, 4, 5, 6, 8, 10, 12, 15, 20, 30)
for i, (k, y) in enumerate(HIST):
    add(2, level(i, 6, 20), f'In which year did {k}?', y, numwrong(y, YO, 2026))
mcq(2, 'easy', [
 ('On which date is India’s Independence Day celebrated?', '15 August', ['26 January', '2 October', '14 November']),
 ('On which date is India’s Republic Day celebrated?', '26 January', ['15 August', '2 October', '14 November']),
 ('Who was the first President of India?', 'Rajendra Prasad', ['S. Radhakrishnan', 'Zakir Husain', 'Jawaharlal Nehru']),
 ('Who was the first woman Prime Minister of India?', 'Indira Gandhi', ['Sarojini Naidu', 'Pratibha Patil', 'Sonia Gandhi']),
 ('Who commissioned the Taj Mahal?', 'Shah Jahan', ['Akbar', 'Aurangzeb', 'Humayun'])])
mcq(2, 'medium', [
 ('Who is known as the Iron Man of India?', 'Sardar Vallabhbhai Patel', ['Jawaharlal Nehru', 'Subhas Chandra Bose', 'Bal Gangadhar Tilak']),
 ('Who is regarded as the chief architect of the Indian Constitution?', 'B. R. Ambedkar', ['Jawaharlal Nehru', 'Rajendra Prasad', 'Sardar Patel']),
 ('Which empire did the emperor Ashoka rule?', 'Maurya Empire', ['Gupta Empire', 'Mughal Empire', 'Chola Empire'])])

OL = ['Sydney', 'Athens', 'Beijing', 'London', 'Rio de Janeiro', 'Paris', 'Tokyo', 'Los Angeles', 'Barcelona', 'Atlanta', 'Moscow']
for y, c in [(2000, 'Sydney'), (2004, 'Athens'), (2008, 'Beijing'), (2012, 'London'), (2016, 'Rio de Janeiro'), (2024, 'Paris')]:
    add(4, 'medium', f'Which city hosted the {y} Summer Olympics?', c, others(OL, c))
FW = ['France', 'Brazil', 'Italy', 'Spain', 'Germany', 'Argentina', 'Netherlands', 'England']
for y, c in [(1998, 'France'), (2002, 'Brazil'), (2006, 'Italy'), (2010, 'Spain'), (2014, 'Germany'), (2022, 'Argentina')]:
    add(4, 'medium', f'Which country won the FIFA World Cup in {y}?', c, others(FW, c))
CW = ['India', 'Australia', 'England', 'Pakistan', 'Sri Lanka', 'West Indies', 'New Zealand']
for y, c in [(1983, 'India'), (1992, 'Pakistan'), (1996, 'Sri Lanka'), (2003, 'Australia'), (2007, 'Australia'), (2011, 'India'), (2015, 'Australia'), (2019, 'England'), (2023, 'Australia')]:
    add(4, 'hard' if y < 2000 else 'medium', f'Which team won the men’s Cricket World Cup in {y}?', c, others(CW, c))
for k, n in [('a cricket team on the field', 11), ('a field hockey team on the field', 11), ('a basketball team on the court', 5),
             ('a volleyball team on the court', 6), ('a baseball team in the field', 9), ('a rugby union team on the field', 15), ('a kabaddi team on the mat', 7)]:
    add(4, 'medium', f'How many players are there in {k}?', n, numwrong(n, (-4, -3, -2, -1, 1, 2, 3, 4)))
mcq(4, 'easy', [
 ('In which sport would you perform a slam dunk?', 'Basketball', ['Volleyball', 'Tennis', 'Handball']),
 ('How many rings are on the Olympic flag?', '5', ['4', '6', '7']),
 ('In which sport is a shuttlecock used?', 'Badminton', ['Tennis', 'Squash', 'Table tennis']),
 ('Which cricketer is known as the “Master Blaster”?', 'Sachin Tendulkar', ['Virat Kohli', 'Rahul Dravid', 'Sourav Ganguly']),
 ('Which sport is Mary Kom famous for?', 'Boxing', ['Wrestling', 'Judo', 'Archery']),
 ('Which sport is Neeraj Chopra famous for?', 'Javelin throw', ['Shot put', 'Discus throw', 'Long jump'])])

AC = ("RAM:Random Access Memory;USB:Universal Serial Bus;URL:Uniform Resource Locator;GPS:Global Positioning System;PDF:Portable Document Format;"
 "LED:Light Emitting Diode;ROM:Read-Only Memory;AI:Artificial Intelligence;OS:Operating System;CSS:Cascading Style Sheets;SQL:Structured Query Language;"
 "HTTP:HyperText Transfer Protocol;GUI:Graphical User Interface;LAN:Local Area Network;DNS:Domain Name System;SSD:Solid State Drive;"
 "VPN:Virtual Private Network;ISP:Internet Service Provider;IP:Internet Protocol")
ac = table(AC); pool = [c for _, c in ac]
for i, (k, v) in enumerate(ac): add(5, level(i, 8, 14), f'What does {k} stand for?', v, others(pool, v))
NM = ['Bill Gates', 'Steve Jobs', 'Elon Musk', 'Sundar Pichai', 'Satya Nadella']
for q, a in [('Who founded Facebook?', 'Mark Zuckerberg'), ('Who founded Amazon?', 'Jeff Bezos'), ('Who created the Linux kernel?', 'Linus Torvalds'),
             ('Who invented the World Wide Web?', 'Tim Berners-Lee'), ('Who created the Python programming language?', 'Guido van Rossum')]:
    add(5, 'medium', q, a, rnd.sample(NM, 3))
add(5, 'medium', 'In which year was the first iPhone released?', 2007, numwrong(2007, (-3, -2, -1, 1, 2, 3, 4), 2026))
mcq(5, 'easy', [
 ('Which company makes the Android operating system?', 'Google', ['Apple', 'Microsoft', 'Samsung']),
 ('Which of these is a web browser?', 'Chrome', ['Python', 'Excel', 'Windows']),
 ('Which device is used to point and click on a computer screen?', 'Mouse', ['Keyboard', 'Monitor', 'Speaker'])])

AU = ("Hamlet:William Shakespeare;Pride and Prejudice:Jane Austen;Oliver Twist:Charles Dickens;The Jungle Book:Rudyard Kipling;"
 "Alice’s Adventures in Wonderland:Lewis Carroll;Harry Potter and the Philosopher’s Stone:J. K. Rowling;Gitanjali:Rabindranath Tagore;"
 "The Discovery of India:Jawaharlal Nehru;Wings of Fire:A. P. J. Abdul Kalam;Malgudi Days:R. K. Narayan;The Hobbit:J. R. R. Tolkien;"
 "Don Quixote:Miguel de Cervantes;War and Peace:Leo Tolstoy;Treasure Island:Robert Louis Stevenson;The Little Prince:Antoine de Saint-Exupéry;"
 "The Alchemist:Paulo Coelho;Charlie and the Chocolate Factory:Roald Dahl;The Adventures of Tom Sawyer:Mark Twain")
au = table(AU); pool = sorted(set(c for _, c in au))
for i, (k, v) in enumerate(au): add(6, level(i, 7, 14), f'Who wrote {k}?', v, others(pool, v))
PA = ("the Mona Lisa:Leonardo da Vinci;Starry Night:Vincent van Gogh;Guernica:Pablo Picasso;The Persistence of Memory:Salvador Dalí;"
 "The Scream:Edvard Munch;Girl with a Pearl Earring:Johannes Vermeer;The Night Watch:Rembrandt;The Last Supper:Leonardo da Vinci;"
 "Water Lilies:Claude Monet;The Birth of Venus:Sandro Botticelli")
pa = table(PA); pool = sorted(set(c for _, c in pa))
for i, (k, v) in enumerate(pa): add(6, level(i, 3, 7), f'Who painted {k}?', v, others(pool, v))
mcq(6, 'easy', [
 ('Who is known as the “King of Pop”?', 'Michael Jackson', ['Elvis Presley', 'Prince', 'Freddie Mercury']),
 ('Which Disney film features the character Elsa?', 'Frozen', ['Tangled', 'Moana', 'Brave']),
 ('What is the name of the toy cowboy in Toy Story?', 'Woody', ['Buzz', 'Rex', 'Slinky']),
 ('Which superhero is known as the Caped Crusader?', 'Batman', ['Superman', 'Spider-Man', 'Iron Man']),
 ('Which city is known as the home of Hollywood?', 'Los Angeles', ['New York', 'San Francisco', 'Chicago'])])
mcq(6, 'medium', [('Which was India’s first sound film (talkie), released in 1931?', 'Alam Ara', ['Raja Harishchandra', 'Mother India', 'Sholay'])])

# add the 42 questions already inside the game, then drop repeats by question text
if len(sys.argv) > 1:
    t = open(sys.argv[1], encoding='utf-8').read()
    base = ast.literal_eval('[' + re.search(r'const Q=\[\n(.*?)\n\];', t, re.S).group(1) + ']')
    OUT = base + OUT
key = lambda q: re.sub(r'\W+', ' ', q.lower()).strip()
seen, final = set(), []
for x in OUT:
    if key(x[2]) not in seen: seen.add(key(x[2])); final.append(x)
json.dump(final, open('my_questions.json', 'w'), ensure_ascii=False)
from collections import Counter
print(len(final), 'questions', dict(sorted(Counter(x[0] for x in final).items())))
