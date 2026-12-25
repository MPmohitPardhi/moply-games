/* Country database. Flags are SVGs from the site's own assets/flags folder (see FD.detectFlagBase). Territories and disputed entries carry a status and note.
   standard ISO flags). Territories / disputed entries carry a `status` and `note` instead of being presented as settled. */
(function () {
  const FD = (window.FD = window.FD || {});
  /* Flags come from the Moply site's own assets/flags/<iso>.svg folder (nothing is bundled here).
     flagBase is auto-detected at start-up (see FD.detectFlagBase) from the candidates below; override with window.FD_CONFIG.flagBase. */
  FD.config = Object.assign({ flagBase: '../../assets/flags/', flagExt: '.svg', serverUrl: '', flagCandidates: ['../../assets/flags/', '../assets/flags/', '/assets/flags/', 'assets/flags/'] }, FD.config || {});
  FD.detectFlagBase = () => new Promise((resolve) => {
    const list = FD.config.flagCandidates.slice();
    (function next() {
      if (!list.length) return resolve(false);
      const base = list.shift(), im = new Image();
      im.onload = () => { FD.config.flagBase = base; resolve(true); };
      im.onerror = next;
      im.src = base + 'fr' + FD.config.flagExt;
    })();
  });

  const C = { AS: 'Asia', EU: 'Europe', AF: 'Africa', NA: 'North America', SA: 'South America', OC: 'Oceania' };
  // [code, name, capital, continent, currency, populationMillions, languages, landmark, fact]
  const RAW = [
    ['af', 'Afghanistan', 'Kabul', 'AS', 'Afghan afghani', 42, 'Pashto, Dari', 'Band-e Amir lakes', 'The Hindu Kush mountains run through the country.'],
    ['al', 'Albania', 'Tirana', 'EU', 'Albanian lek', 2.7, 'Albanian', 'Butrint', 'Its flag shows a double-headed eagle.'],
    ['dz', 'Algeria', 'Algiers', 'AF', 'Algerian dinar', 46, 'Arabic, Tamazight', 'Casbah of Algiers', 'It is the largest country in Africa by area.'],
    ['ad', 'Andorra', 'Andorra la Vella', 'EU', 'Euro', 0.08, 'Catalan', 'Madriu-Perafita-Claror Valley', 'Andorra la Vella is one of the highest capitals in Europe.'],
    ['ao', 'Angola', 'Luanda', 'AF', 'Angolan kwanza', 37, 'Portuguese', 'Kalandula Falls', 'Its flag shows a machete and part of a cogwheel.'],
    ['ag', 'Antigua and Barbuda', "Saint John's", 'NA', 'East Caribbean dollar', 0.1, 'English', "Nelson's Dockyard", 'Its flag features a rising sun.'],
    ['ar', 'Argentina', 'Buenos Aires', 'SA', 'Argentine peso', 46, 'Spanish', 'Iguazú Falls', 'Its flag carries the Sun of May.'],
    ['am', 'Armenia', 'Yerevan', 'AS', 'Armenian dram', 3, 'Armenian', 'Khor Virap monastery', 'Mount Ararat is visible from Yerevan.'],
    ['au', 'Australia', 'Canberra', 'OC', 'Australian dollar', 27, 'English', 'Sydney Opera House', 'Canberra, not Sydney, is the capital.'],
    ['at', 'Austria', 'Vienna', 'EU', 'Euro', 9.1, 'German', 'Schönbrunn Palace', 'Vienna is famous for its classical music heritage.'],
    ['az', 'Azerbaijan', 'Baku', 'AS', 'Azerbaijani manat', 10.1, 'Azerbaijani', 'Flame Towers', 'Baku lies on the shore of the Caspian Sea.'],
    ['bs', 'Bahamas', 'Nassau', 'NA', 'Bahamian dollar', 0.4, 'English', "Queen's Staircase", 'The country consists of around 700 islands.'],
    ['bh', 'Bahrain', 'Manama', 'AS', 'Bahraini dinar', 1.5, 'Arabic', "Qal'at al-Bahrain", 'It is an island country in the Persian Gulf.'],
    ['bd', 'Bangladesh', 'Dhaka', 'AS', 'Taka', 173, 'Bengali', 'Sundarbans', 'The Sundarbans mangrove forest is home to Bengal tigers.'],
    ['bb', 'Barbados', 'Bridgetown', 'NA', 'Barbadian dollar', 0.28, 'English', 'Bridgetown Garrison', 'Its flag shows a broken trident.'],
    ['by', 'Belarus', 'Minsk', 'EU', 'Belarusian ruble', 9.1, 'Belarusian, Russian', 'Mir Castle', 'Mir Castle is a UNESCO World Heritage Site.'],
    ['be', 'Belgium', 'Brussels', 'EU', 'Euro', 11.8, 'Dutch, French, German', 'Atomium', 'Brussels hosts major institutions of the European Union.'],
    ['bz', 'Belize', 'Belmopan', 'NA', 'Belize dollar', 0.4, 'English', 'Great Blue Hole', 'Its flag includes a coat of arms with two figures.'],
    ['bj', 'Benin', 'Porto-Novo', 'AF', 'West African CFA franc', 14, 'French', 'Royal Palaces of Abomey', 'Porto-Novo is the official capital; Cotonou is the largest city.'],
    ['bt', 'Bhutan', 'Thimphu', 'AS', 'Ngultrum', 0.8, 'Dzongkha', "Tiger's Nest Monastery", 'Its flag shows a dragon.'],
    ['bo', 'Bolivia', 'Sucre', 'SA', 'Boliviano', 12.4, 'Spanish and Indigenous languages', 'Salar de Uyuni', 'Sucre is the constitutional capital; La Paz is the seat of government.'],
    ['ba', 'Bosnia and Herzegovina', 'Sarajevo', 'EU', 'Convertible mark', 3.2, 'Bosnian, Croatian, Serbian', 'Mostar Old Bridge', 'Its flag shows a triangle and a diagonal line of stars.'],
    ['bw', 'Botswana', 'Gaborone', 'AF', 'Pula', 2.7, 'English, Setswana', 'Okavango Delta', 'Its currency, the pula, means rain.'],
    ['br', 'Brazil', 'Brasília', 'SA', 'Brazilian real', 212, 'Portuguese', 'Christ the Redeemer', 'It is the largest country in South America.'],
    ['bn', 'Brunei', 'Bandar Seri Begawan', 'AS', 'Brunei dollar', 0.45, 'Malay', 'Omar Ali Saifuddien Mosque', 'It is located on the island of Borneo.'],
    ['bg', 'Bulgaria', 'Sofia', 'EU', 'Euro', 6.4, 'Bulgarian', 'Rila Monastery', 'Bulgaria is among the oldest countries in Europe by continuous name.'],
    ['bf', 'Burkina Faso', 'Ouagadougou', 'AF', 'West African CFA franc', 23, 'French', 'Ruins of Loropéni', 'Its name is often translated as land of upright people.'],
    ['bi', 'Burundi', 'Gitega', 'AF', 'Burundian franc', 13, 'Kirundi, French, English', 'Source of the Nile at Rutovu', 'Gitega is the political capital; Bujumbura is the largest city.'],
    ['cv', 'Cabo Verde', 'Praia', 'AF', 'Cape Verdean escudo', 0.6, 'Portuguese', 'Pico do Fogo', 'It is an island nation in the Atlantic Ocean.'],
    ['kh', 'Cambodia', 'Phnom Penh', 'AS', 'Riel', 17, 'Khmer', 'Angkor Wat', 'Angkor Wat appears on its national flag.'],
    ['cm', 'Cameroon', 'Yaoundé', 'AF', 'Central African CFA franc', 28, 'French, English', 'Mount Cameroon', 'Cameroon is often called Africa in miniature.'],
    ['ca', 'Canada', 'Ottawa', 'NA', 'Canadian dollar', 40, 'English, French', 'CN Tower', 'Its flag features a red maple leaf.'],
    ['cf', 'Central African Republic', 'Bangui', 'AF', 'Central African CFA franc', 5.5, 'French, Sango', 'Dzanga-Sangha Reserve', 'Sango is one of its national languages.'],
    ['td', 'Chad', "N'Djamena", 'AF', 'Central African CFA franc', 18, 'French, Arabic', 'Lake Chad', 'The country is named after Lake Chad.'],
    ['cl', 'Chile', 'Santiago', 'SA', 'Chilean peso', 19.6, 'Spanish', 'Moai of Easter Island', 'It is a very long and narrow country.'],
    ['cn', 'China', 'Beijing', 'AS', 'Renminbi (yuan)', 1410, 'Mandarin', 'Great Wall of China', 'The Great Wall stretches for thousands of kilometres.'],
    ['co', 'Colombia', 'Bogotá', 'SA', 'Colombian peso', 52, 'Spanish', 'Cartagena Old Town', 'It is famous for its coffee.'],
    ['km', 'Comoros', 'Moroni', 'AF', 'Comorian franc', 0.85, 'Comorian, Arabic, French', 'Mount Karthala', 'Mount Karthala is an active volcano.'],
    ['cg', 'Republic of the Congo', 'Brazzaville', 'AF', 'Central African CFA franc', 6.1, 'French', 'Odzala-Kokoua National Park', 'Brazzaville faces Kinshasa across the Congo River.'],
    ['cd', 'DR Congo', 'Kinshasa', 'AF', 'Congolese franc', 105, 'French', 'Virunga National Park', 'Virunga is home to mountain gorillas.'],
    ['cr', 'Costa Rica', 'San José', 'NA', 'Costa Rican colón', 5.2, 'Spanish', 'Arenal Volcano', 'It abolished its army in 1948.'],
    ['ci', "Côte d'Ivoire", 'Yamoussoukro', 'AF', 'West African CFA franc', 29, 'French', 'Basilica of Our Lady of Peace', 'Yamoussoukro is the political capital; Abidjan is the largest city.'],
    ['hr', 'Croatia', 'Zagreb', 'EU', 'Euro', 3.9, 'Croatian', 'Walls of Dubrovnik', 'Croatia adopted the euro in 2023.'],
    ['cu', 'Cuba', 'Havana', 'NA', 'Cuban peso', 11, 'Spanish', 'Old Havana', 'Cuba is the largest island in the Caribbean.'],
    ['cy', 'Cyprus', 'Nicosia', 'EU', 'Euro', 1.3, 'Greek, Turkish', 'Tombs of the Kings', 'Its flag shows the outline of the island.'],
    ['cz', 'Czechia', 'Prague', 'EU', 'Czech koruna', 10.9, 'Czech', 'Prague Castle', 'Prague Castle is one of the largest castle complexes in the world.'],
    ['dk', 'Denmark', 'Copenhagen', 'EU', 'Danish krone', 5.9, 'Danish', 'Nyhavn', 'Its Dannebrog flag is often called one of the oldest in continuous use.'],
    ['dj', 'Djibouti', 'Djibouti', 'AF', 'Djiboutian franc', 1.1, 'French, Arabic', 'Lake Assal', 'Lake Assal is one of the saltiest lakes on Earth.'],
    ['dm', 'Dominica', 'Roseau', 'NA', 'East Caribbean dollar', 0.07, 'English', 'Boiling Lake', 'Its flag features a parrot.'],
    ['do', 'Dominican Republic', 'Santo Domingo', 'NA', 'Dominican peso', 11.3, 'Spanish', 'Colonial Zone of Santo Domingo', 'It shares an island with Haiti.'],
    ['ec', 'Ecuador', 'Quito', 'SA', 'US dollar', 18, 'Spanish', 'Galápagos Islands', 'The equator runs through the country.'],
    ['eg', 'Egypt', 'Cairo', 'AF', 'Egyptian pound', 114, 'Arabic', 'Pyramids of Giza', 'The Nile flows through Egypt.'],
    ['sv', 'El Salvador', 'San Salvador', 'NA', 'US dollar', 6.3, 'Spanish', 'Joya de Cerén', 'It is the smallest country on the Central American mainland by area.'],
    ['gq', 'Equatorial Guinea', 'Malabo', 'AF', 'Central African CFA franc', 1.7, 'Spanish, French, Portuguese', 'Pico Basilé', 'It is the only African country with Spanish as an official language.'],
    ['er', 'Eritrea', 'Asmara', 'AF', 'Nakfa', 3.7, 'Tigrinya, Arabic, English', 'Asmara modernist architecture', 'Asmara is a UNESCO World Heritage city.'],
    ['ee', 'Estonia', 'Tallinn', 'EU', 'Euro', 1.4, 'Estonian', 'Tallinn Old Town', 'Estonia is known for its digital government services.'],
    ['sz', 'Eswatini', 'Mbabane', 'AF', 'Lilangeni', 1.2, 'Swazi, English', 'Mlilwane Wildlife Sanctuary', 'It was formerly called Swaziland.'],
    ['et', 'Ethiopia', 'Addis Ababa', 'AF', 'Ethiopian birr', 126, 'Amharic', 'Rock-hewn churches of Lalibela', 'Addis Ababa hosts the headquarters of the African Union.'],
    ['fj', 'Fiji', 'Suva', 'OC', 'Fijian dollar', 0.93, 'English, Fijian, Fiji Hindi', 'Sigatoka Sand Dunes', 'Fiji consists of more than 300 islands.'],
    ['fi', 'Finland', 'Helsinki', 'EU', 'Euro', 5.6, 'Finnish, Swedish', 'Suomenlinna', 'Finland has many thousands of lakes.'],
    ['fr', 'France', 'Paris', 'EU', 'Euro', 68, 'French', 'Eiffel Tower', 'Its flag is known as the Tricolore.'],
    ['ga', 'Gabon', 'Libreville', 'AF', 'Central African CFA franc', 2.4, 'French', 'Loango National Park', 'Large parts of Gabon are covered by rainforest.'],
    ['gm', 'Gambia', 'Banjul', 'AF', 'Dalasi', 2.8, 'English', 'Kunta Kinteh Island', 'It is the smallest country on mainland Africa.'],
    ['ge', 'Georgia', 'Tbilisi', 'AS', 'Lari', 3.7, 'Georgian', 'Gergeti Trinity Church', 'Its flag shows five crosses.'],
    ['de', 'Germany', 'Berlin', 'EU', 'Euro', 84, 'German', 'Brandenburg Gate', 'Its flag is black, red and gold.'],
    ['gh', 'Ghana', 'Accra', 'AF', 'Ghanaian cedi', 34, 'English', 'Cape Coast Castle', 'Ghana became independent in 1957.'],
    ['gr', 'Greece', 'Athens', 'EU', 'Euro', 10.4, 'Greek', 'Acropolis of Athens', 'The Olympic Games originated in ancient Greece.'],
    ['gd', 'Grenada', "Saint George's", 'NA', 'East Caribbean dollar', 0.12, 'English', 'Underwater Sculpture Park', 'It is known as the Spice Isle.'],
    ['gt', 'Guatemala', 'Guatemala City', 'NA', 'Quetzal', 18, 'Spanish', 'Tikal', 'Its currency is named after a bird.'],
    ['gn', 'Guinea', 'Conakry', 'AF', 'Guinean franc', 14, 'French', 'Mount Nimba', 'The Niger River begins in Guinea.'],
    ['gw', 'Guinea-Bissau', 'Bissau', 'AF', 'West African CFA franc', 2.2, 'Portuguese', 'Bijagós Archipelago', 'It includes the Bijagós island group.'],
    ['gy', 'Guyana', 'Georgetown', 'SA', 'Guyanese dollar', 0.8, 'English', 'Kaieteur Falls', 'It is the only English-speaking country in South America.'],
    ['ht', 'Haiti', 'Port-au-Prince', 'NA', 'Haitian gourde', 11.7, 'Haitian Creole, French', 'Citadelle Laferrière', 'Haiti declared independence in 1804.'],
    ['hn', 'Honduras', 'Tegucigalpa', 'NA', 'Lempira', 10.6, 'Spanish', 'Copán', 'Copán is a major Maya archaeological site.'],
    ['hu', 'Hungary', 'Budapest', 'EU', 'Forint', 9.6, 'Hungarian', 'Hungarian Parliament Building', 'The Danube flows through Budapest.'],
    ['is', 'Iceland', 'Reykjavik', 'EU', 'Icelandic króna', 0.39, 'Icelandic', 'Gullfoss waterfall', 'It is often called the land of fire and ice.'],
    ['in', 'India', 'New Delhi', 'AS', 'Indian rupee', 1430, 'Hindi, English', 'Taj Mahal', 'India is the most populous country in the world.'],
    ['id', 'Indonesia', 'Jakarta', 'AS', 'Indonesian rupiah', 280, 'Indonesian', 'Borobudur', 'It consists of thousands of islands.'],
    ['ir', 'Iran', 'Tehran', 'AS', 'Iranian rial', 89, 'Persian', 'Persepolis', 'Persepolis was a ceremonial capital of the ancient Persian Empire.'],
    ['iq', 'Iraq', 'Baghdad', 'AS', 'Iraqi dinar', 46, 'Arabic, Kurdish', 'Ancient Babylon', 'The Tigris and Euphrates rivers flow through Iraq.'],
    ['ie', 'Ireland', 'Dublin', 'EU', 'Euro', 5.3, 'Irish, English', 'Cliffs of Moher', 'Its flag is green, white and orange.'],
    ['il', 'Israel', 'Jerusalem', 'AS', 'New shekel', 9.8, 'Hebrew, Arabic', 'Masada', 'The Dead Sea lies along its border.'],
    ['it', 'Italy', 'Rome', 'EU', 'Euro', 59, 'Italian', 'Colosseum', 'Italy has among the most UNESCO World Heritage Sites in the world.'],
    ['jm', 'Jamaica', 'Kingston', 'NA', 'Jamaican dollar', 2.8, 'English', "Dunn's River Falls", 'Reggae music originated in Jamaica.'],
    ['jp', 'Japan', 'Tokyo', 'AS', 'Japanese yen', 124, 'Japanese', 'Mount Fuji', 'Its flag shows a red sun disc.'],
    ['jo', 'Jordan', 'Amman', 'AS', 'Jordanian dinar', 11.5, 'Arabic', 'Petra', 'Petra is carved into rose-coloured rock.'],
    ['kz', 'Kazakhstan', 'Astana', 'AS', 'Tenge', 20, 'Kazakh, Russian', 'Bayterek Tower', 'It is the largest landlocked country in the world.'],
    ['ke', 'Kenya', 'Nairobi', 'AF', 'Kenyan shilling', 56, 'Swahili, English', 'Maasai Mara', 'The Great Migration crosses the Maasai Mara.'],
    ['ki', 'Kiribati', 'Tarawa', 'OC', 'Australian dollar', 0.13, 'English, Gilbertese', 'Phoenix Islands Protected Area', 'Its islands are spread across a vast area of the Pacific.'],
    ['kp', 'North Korea', 'Pyongyang', 'AS', 'North Korean won', 26, 'Korean', 'Juche Tower', 'It occupies the northern half of the Korean Peninsula.'],
    ['kr', 'South Korea', 'Seoul', 'AS', 'South Korean won', 51.7, 'Korean', 'Gyeongbokgung Palace', 'Its flag is called the Taegukgi.'],
    ['kw', 'Kuwait', 'Kuwait City', 'AS', 'Kuwaiti dinar', 4.9, 'Arabic', 'Kuwait Towers', 'The Kuwaiti dinar is among the highest-valued currencies.'],
    ['kg', 'Kyrgyzstan', 'Bishkek', 'AS', 'Kyrgyzstani som', 7, 'Kyrgyz, Russian', 'Issyk-Kul lake', 'Most of the country is mountainous.'],
    ['la', 'Laos', 'Vientiane', 'AS', 'Lao kip', 7.7, 'Lao', 'Pha That Luang', 'It is the only landlocked country in Southeast Asia.'],
    ['lv', 'Latvia', 'Riga', 'EU', 'Euro', 1.9, 'Latvian', 'Riga Art Nouveau district', 'Riga is known for its Art Nouveau architecture.'],
    ['lb', 'Lebanon', 'Beirut', 'AS', 'Lebanese pound', 5.8, 'Arabic', 'Baalbek', 'Its flag features a cedar tree.'],
    ['ls', 'Lesotho', 'Maseru', 'AF', 'Loti', 2.3, 'Sesotho, English', 'Maletsunyane Falls', 'It is entirely surrounded by South Africa.'],
    ['lr', 'Liberia', 'Monrovia', 'AF', 'Liberian dollar', 5.4, 'English', 'Sapo National Park', 'Its flag resembles the flag of the United States.'],
    ['ly', 'Libya', 'Tripoli', 'AF', 'Libyan dinar', 7, 'Arabic', 'Leptis Magna', 'Most of its land is part of the Sahara.'],
    ['li', 'Liechtenstein', 'Vaduz', 'EU', 'Swiss franc', 0.04, 'German', 'Vaduz Castle', 'It is one of the smallest countries in the world.'],
    ['lt', 'Lithuania', 'Vilnius', 'EU', 'Euro', 2.9, 'Lithuanian', "Gediminas' Tower", 'It is the largest of the three Baltic states.'],
    ['lu', 'Luxembourg', 'Luxembourg City', 'EU', 'Euro', 0.67, 'Luxembourgish, French, German', 'Bock Casemates', 'It is a grand duchy.'],
    ['mg', 'Madagascar', 'Antananarivo', 'AF', 'Malagasy ariary', 31, 'Malagasy, French', 'Avenue of the Baobabs', 'Lemurs are native to Madagascar.'],
    ['mw', 'Malawi', 'Lilongwe', 'AF', 'Malawian kwacha', 21, 'English, Chichewa', 'Lake Malawi', 'Lake Malawi covers a large part of the country.'],
    ['my', 'Malaysia', 'Kuala Lumpur', 'AS', 'Malaysian ringgit', 34, 'Malay', 'Petronas Towers', 'Its territory is split between the mainland and Borneo.'],
    ['mv', 'Maldives', 'Malé', 'AS', 'Maldivian rufiyaa', 0.52, 'Dhivehi', 'Coral atolls', 'It is the lowest-lying country in the world by average elevation.'],
    ['ml', 'Mali', 'Bamako', 'AF', 'West African CFA franc', 23, 'French', 'Great Mosque of Djenné', 'Timbuktu is in Mali.'],
    ['mt', 'Malta', 'Valletta', 'EU', 'Euro', 0.54, 'Maltese, English', 'Valletta', 'Its flag includes the George Cross.'],
    ['mh', 'Marshall Islands', 'Majuro', 'OC', 'US dollar', 0.04, 'Marshallese, English', 'Bikini Atoll', 'It consists of coral atolls and islands.'],
    ['mr', 'Mauritania', 'Nouakchott', 'AF', 'Mauritanian ouguiya', 5, 'Arabic', 'Richat Structure', 'Its flag shows a crescent and a star.'],
    ['mu', 'Mauritius', 'Port Louis', 'AF', 'Mauritian rupee', 1.3, 'English, French', 'Le Morne Brabant', 'The dodo once lived on Mauritius.'],
    ['mx', 'Mexico', 'Mexico City', 'NA', 'Mexican peso', 130, 'Spanish', 'Chichén Itzá', 'Its flag shows an eagle on a cactus.'],
    ['fm', 'Micronesia', 'Palikir', 'OC', 'US dollar', 0.11, 'English', 'Nan Madol', 'Nan Madol is a ruined city built on coral reefs.'],
    ['md', 'Moldova', 'Chișinău', 'EU', 'Moldovan leu', 2.4, 'Romanian', 'Orheiul Vechi', 'Moldova is known for its enormous wine cellars.'],
    ['mc', 'Monaco', 'Monaco', 'EU', 'Euro', 0.04, 'French', 'Monte Carlo Casino', 'It is the second-smallest country in the world by area.'],
    ['mn', 'Mongolia', 'Ulaanbaatar', 'AS', 'Mongolian tögrög', 3.5, 'Mongolian', 'Genghis Khan Statue Complex', 'Ulaanbaatar is one of the coldest capital cities.'],
    ['me', 'Montenegro', 'Podgorica', 'EU', 'Euro', 0.62, 'Montenegrin', 'Bay of Kotor', 'Its name means black mountain.'],
    ['ma', 'Morocco', 'Rabat', 'AF', 'Moroccan dirham', 37, 'Arabic, Tamazight', 'Hassan II Mosque', 'Its flag features a green pentagram.'],
    ['mz', 'Mozambique', 'Maputo', 'AF', 'Mozambican metical', 34, 'Portuguese', 'Island of Mozambique', 'Its flag includes a rifle and a book.'],
    ['mm', 'Myanmar', 'Naypyidaw', 'AS', 'Kyat', 54, 'Burmese', 'Shwedagon Pagoda', 'Naypyidaw became the capital in 2006.'],
    ['na', 'Namibia', 'Windhoek', 'AF', 'Namibian dollar', 3, 'English', 'Sossusvlei', 'The Namib is one of the oldest deserts in the world.'],
    ['nr', 'Nauru', 'Yaren (de facto)', 'OC', 'Australian dollar', 0.01, 'Nauruan, English', 'Anibare Bay', 'It is the smallest island nation in the world.'],
    ['np', 'Nepal', 'Kathmandu', 'AS', 'Nepalese rupee', 30, 'Nepali', 'Mount Everest', 'Its flag is the only non-rectangular national flag.'],
    ['nl', 'Netherlands', 'Amsterdam', 'EU', 'Euro', 18, 'Dutch', 'Windmills of Kinderdijk', 'Much of the land lies below sea level.'],
    ['nz', 'New Zealand', 'Wellington', 'OC', 'New Zealand dollar', 5.2, 'English, Māori', 'Milford Sound', 'Its flag shows the Southern Cross.'],
    ['ni', 'Nicaragua', 'Managua', 'NA', 'Córdoba', 7, 'Spanish', 'Masaya Volcano', 'It is the largest country in Central America by area.'],
    ['ne', 'Niger', 'Niamey', 'AF', 'West African CFA franc', 27, 'French', 'Aïr Mountains', 'It is named after the Niger River.'],
    ['ng', 'Nigeria', 'Abuja', 'AF', 'Nigerian naira', 224, 'English', 'Zuma Rock', 'It is the most populous country in Africa.'],
    ['mk', 'North Macedonia', 'Skopje', 'EU', 'Macedonian denar', 1.8, 'Macedonian, Albanian', 'Lake Ohrid', 'Lake Ohrid is one of the oldest lakes in Europe.'],
    ['no', 'Norway', 'Oslo', 'EU', 'Norwegian krone', 5.5, 'Norwegian', 'Geirangerfjord', 'It is famous for its deep fjords.'],
    ['om', 'Oman', 'Muscat', 'AS', 'Omani rial', 5.2, 'Arabic', 'Sultan Qaboos Grand Mosque', 'Frankincense has long been produced in Oman.'],
    ['pk', 'Pakistan', 'Islamabad', 'AS', 'Pakistani rupee', 245, 'Urdu, English', 'Badshahi Mosque', 'K2, the second-highest mountain on Earth, lies on its border.'],
    ['pw', 'Palau', 'Ngerulmud', 'OC', 'US dollar', 0.02, 'Palauan, English', 'Rock Islands', 'Jellyfish Lake is a famous site in Palau.'],
    ['pa', 'Panama', 'Panama City', 'NA', 'Balboa and US dollar', 4.5, 'Spanish', 'Panama Canal', 'The Panama Canal links the Atlantic and Pacific oceans.'],
    ['pg', 'Papua New Guinea', 'Port Moresby', 'OC', 'Kina', 10.3, 'English, Tok Pisin, Hiri Motu', 'Kokoda Track', 'It is among the most linguistically diverse countries on Earth.'],
    ['py', 'Paraguay', 'Asunción', 'SA', 'Guaraní', 6.9, 'Spanish, Guaraní', 'Jesuit Missions of La Santísima Trinidad', 'Its flag has different designs on its two sides.'],
    ['pe', 'Peru', 'Lima', 'SA', 'Sol', 34, 'Spanish, Quechua, Aymara', 'Machu Picchu', 'The Inca Empire was centred in Peru.'],
    ['ph', 'Philippines', 'Manila', 'AS', 'Philippine peso', 115, 'Filipino, English', 'Chocolate Hills', 'It has more than 7,000 islands.'],
    ['pl', 'Poland', 'Warsaw', 'EU', 'Złoty', 37, 'Polish', 'Wawel Castle', 'Poland is home to the Wieliczka Salt Mine.'],
    ['pt', 'Portugal', 'Lisbon', 'EU', 'Euro', 10.4, 'Portuguese', 'Belém Tower', 'Lisbon is one of the oldest cities in Europe.'],
    ['qa', 'Qatar', 'Doha', 'AS', 'Qatari riyal', 2.7, 'Arabic', 'Museum of Islamic Art', 'It hosted the 2022 FIFA World Cup.'],
    ['ro', 'Romania', 'Bucharest', 'EU', 'Romanian leu', 19, 'Romanian', 'Bran Castle', 'The Carpathian Mountains cross Romania.'],
    ['ru', 'Russia', 'Moscow', 'EU', 'Russian ruble', 144, 'Russian', "Saint Basil's Cathedral", 'It is the largest country in the world by area.'],
    ['rw', 'Rwanda', 'Kigali', 'AF', 'Rwandan franc', 14, 'Kinyarwanda, French, English, Swahili', 'Volcanoes National Park', 'It is known as the land of a thousand hills.'],
    ['kn', 'Saint Kitts and Nevis', 'Basseterre', 'NA', 'East Caribbean dollar', 0.05, 'English', 'Brimstone Hill Fortress', 'It is the smallest country in the Americas by area and population.'],
    ['lc', 'Saint Lucia', 'Castries', 'NA', 'East Caribbean dollar', 0.18, 'English', 'The Pitons', 'The Pitons are twin volcanic peaks.'],
    ['vc', 'Saint Vincent and the Grenadines', 'Kingstown', 'NA', 'East Caribbean dollar', 0.1, 'English', 'La Soufrière volcano', 'It includes a chain of small islands called the Grenadines.'],
    ['ws', 'Samoa', 'Apia', 'OC', 'Samoan tālā', 0.22, 'Samoan, English', 'To Sua Ocean Trench', 'Samoa skipped a day in 2011 by moving across the International Date Line.'],
    ['sm', 'San Marino', 'San Marino', 'EU', 'Euro', 0.034, 'Italian', 'Three Towers of San Marino', 'It is among the oldest republics in the world.'],
    ['st', 'São Tomé and Príncipe', 'São Tomé', 'AF', 'Dobra', 0.23, 'Portuguese', 'Pico Cão Grande', 'It is one of the smallest countries in Africa.'],
    ['sa', 'Saudi Arabia', 'Riyadh', 'AS', 'Saudi riyal', 36, 'Arabic', 'Hegra (Mada\'in Salih)', 'Its flag carries the Arabic shahada and a sword.'],
    ['sn', 'Senegal', 'Dakar', 'AF', 'West African CFA franc', 18, 'French', 'Gorée Island', 'Dakar is on the westernmost point of mainland Africa.'],
    ['rs', 'Serbia', 'Belgrade', 'EU', 'Serbian dinar', 6.6, 'Serbian', 'Belgrade Fortress', 'Belgrade sits where the Sava meets the Danube.'],
    ['sc', 'Seychelles', 'Victoria', 'AF', 'Seychellois rupee', 0.1, 'Seychellois Creole, English, French', 'Vallée de Mai', 'It is the smallest African country by area.'],
    ['sl', 'Sierra Leone', 'Freetown', 'AF', 'Leone', 8.6, 'English', 'Bunce Island', 'Its name means lion mountains.'],
    ['sg', 'Singapore', 'Singapore', 'AS', 'Singapore dollar', 6, 'English, Malay, Mandarin, Tamil', 'Marina Bay Sands', 'It is a city-state.'],
    ['sk', 'Slovakia', 'Bratislava', 'EU', 'Euro', 5.4, 'Slovak', 'Bratislava Castle', 'Bratislava borders both Austria and Hungary.'],
    ['si', 'Slovenia', 'Ljubljana', 'EU', 'Euro', 2.1, 'Slovene', 'Lake Bled', 'More than half of Slovenia is covered by forest.'],
    ['sb', 'Solomon Islands', 'Honiara', 'OC', 'Solomon Islands dollar', 0.8, 'English', 'Marovo Lagoon', 'It consists of hundreds of islands.'],
    ['so', 'Somalia', 'Mogadishu', 'AF', 'Somali shilling', 18, 'Somali, Arabic', 'Laas Geel cave paintings', 'Laas Geel is famous for ancient cave art.'],
    ['za', 'South Africa', 'Pretoria (executive)', 'AF', 'South African rand', 63, '12 official languages', 'Table Mountain', 'It has three capital cities.'],
    ['ss', 'South Sudan', 'Juba', 'AF', 'South Sudanese pound', 11, 'English', 'Boma National Park', 'It became independent in 2011.'],
    ['es', 'Spain', 'Madrid', 'EU', 'Euro', 48, 'Spanish', 'Sagrada Família', 'The La Tomatina tomato festival is held in Spain.'],
    ['lk', 'Sri Lanka', 'Sri Jayawardenepura Kotte', 'AS', 'Sri Lankan rupee', 22, 'Sinhala, Tamil', 'Sigiriya', 'Colombo is the largest city and commercial hub.'],
    ['sd', 'Sudan', 'Khartoum', 'AF', 'Sudanese pound', 49, 'Arabic, English', 'Pyramids of Meroë', 'Sudan has more pyramids than Egypt.'],
    ['sr', 'Suriname', 'Paramaribo', 'SA', 'Surinamese dollar', 0.62, 'Dutch', 'Central Suriname Nature Reserve', 'It is the only Dutch-speaking country in South America.'],
    ['se', 'Sweden', 'Stockholm', 'EU', 'Swedish krona', 10.6, 'Swedish', 'Vasa Museum', 'The Nobel Prize ceremony takes place in Stockholm.'],
    ['ch', 'Switzerland', 'Bern', 'EU', 'Swiss franc', 9, 'German, French, Italian, Romansh', 'Matterhorn', 'Its flag is one of only two square national flags.'],
    ['sy', 'Syria', 'Damascus', 'AS', 'Syrian pound', 24, 'Arabic', 'Palmyra', 'Damascus is among the oldest continuously inhabited cities.'],
    ['tj', 'Tajikistan', 'Dushanbe', 'AS', 'Somoni', 10, 'Tajik', 'Pamir Highway', 'Most of the country is mountainous.'],
    ['tz', 'Tanzania', 'Dodoma', 'AF', 'Tanzanian shilling', 67, 'Swahili, English', 'Mount Kilimanjaro', 'Dodoma is the official capital; Dar es Salaam is the largest city.'],
    ['th', 'Thailand', 'Bangkok', 'AS', 'Thai baht', 71, 'Thai', 'Grand Palace', 'It was never colonised by a European power.'],
    ['tl', 'Timor-Leste', 'Dili', 'AS', 'US dollar', 1.4, 'Tetum, Portuguese', 'Cristo Rei of Dili', 'It became independent in 2002.'],
    ['tg', 'Togo', 'Lomé', 'AF', 'West African CFA franc', 9.5, 'French', 'Koutammakou', 'Lomé lies close to the border with Ghana.'],
    ['to', 'Tonga', 'Nukuʻalofa', 'OC', 'Paʻanga', 0.1, 'Tongan, English', "Ha'amonga 'a Maui", 'It is a Polynesian kingdom.'],
    ['tt', 'Trinidad and Tobago', 'Port of Spain', 'NA', 'Trinidad and Tobago dollar', 1.5, 'English', 'Pitch Lake', 'It is the birthplace of the steelpan.'],
    ['tn', 'Tunisia', 'Tunis', 'AF', 'Tunisian dinar', 12, 'Arabic', 'Ruins of Carthage', 'The ruins of ancient Carthage are near Tunis.'],
    ['tr', 'Türkiye', 'Ankara', 'AS', 'Turkish lira', 85, 'Turkish', 'Hagia Sophia', 'Istanbul spans two continents.'],
    ['tm', 'Turkmenistan', 'Ashgabat', 'AS', 'Turkmen manat', 7.5, 'Turkmen', 'Darvaza gas crater', 'Its flag includes a vertical carpet-pattern stripe.'],
    ['tv', 'Tuvalu', 'Funafuti', 'OC', 'Australian dollar', 0.011, 'Tuvaluan, English', 'Funafuti Atoll', 'It is one of the smallest countries in the world.'],
    ['ug', 'Uganda', 'Kampala', 'AF', 'Ugandan shilling', 49, 'English, Swahili', 'Bwindi Impenetrable Forest', 'The source of the Nile is near Jinja.'],
    ['ua', 'Ukraine', 'Kyiv', 'EU', 'Ukrainian hryvnia', 38, 'Ukrainian', 'Saint Sophia Cathedral, Kyiv', 'Its flag is blue and yellow.'],
    ['ae', 'United Arab Emirates', 'Abu Dhabi', 'AS', 'UAE dirham', 10, 'Arabic', 'Burj Khalifa', 'It is a federation of seven emirates.'],
    ['gb', 'United Kingdom', 'London', 'EU', 'Pound sterling', 69, 'English', 'Big Ben', 'Its flag is known as the Union Jack.'],
    ['us', 'United States', 'Washington, D.C.', 'NA', 'US dollar', 340, 'English', 'Statue of Liberty', 'Its flag has 50 stars.'],
    ['uy', 'Uruguay', 'Montevideo', 'SA', 'Uruguayan peso', 3.4, 'Spanish', 'Colonia del Sacramento', 'It hosted and won the first FIFA World Cup in 1930.'],
    ['uz', 'Uzbekistan', 'Tashkent', 'AS', 'Uzbekistani soʻm', 36, 'Uzbek', 'Registan, Samarkand', 'Samarkand lay on the ancient Silk Road.'],
    ['vu', 'Vanuatu', 'Port Vila', 'OC', 'Vatu', 0.33, 'Bislama, English, French', 'Mount Yasur', 'Mount Yasur is an easily accessible active volcano.'],
    ['va', 'Vatican City', 'Vatican City', 'EU', 'Euro', 0.0008, 'Italian, Latin', "St. Peter's Basilica", 'It is the smallest country in the world by area.', 'observer', 'Vatican City is a UN non-member observer state.'],
    ['ve', 'Venezuela', 'Caracas', 'SA', 'Venezuelan bolívar', 28, 'Spanish', 'Angel Falls', "Angel Falls is the world's tallest uninterrupted waterfall."],
    ['vn', 'Vietnam', 'Hanoi', 'AS', 'Vietnamese dong', 101, 'Vietnamese', 'Ha Long Bay', 'Its flag shows a yellow star on a red field.'],
    ['ye', 'Yemen', "Sana'a", 'AS', 'Yemeni rial', 35, 'Arabic', "Old City of Sana'a", 'Socotra is home to unique dragon blood trees.'],
    ['zm', 'Zambia', 'Lusaka', 'AF', 'Zambian kwacha', 21, 'English', 'Victoria Falls', 'Victoria Falls is on the Zambezi River.'],
    ['zw', 'Zimbabwe', 'Harare', 'AF', 'Zimbabwe Gold (ZiG)', 17, 'English, Shona, Ndebele', 'Great Zimbabwe', 'Its flag features the Zimbabwe Bird.'],
    // Observer / disputed entries – kept separate and clearly labelled
    ['ps', 'Palestine', 'Ramallah (seat of government)', 'AS', 'Israeli shekel', 5.4, 'Arabic', 'Church of the Nativity, Bethlehem', 'Palestine is a UN non-member observer state.', 'observer', 'Recognition varies; the status of Jerusalem is disputed.'],
    ['tw', 'Taiwan', 'Taipei', 'AS', 'New Taiwan dollar', 23.4, 'Mandarin', 'Taipei 101', 'Taipei 101 was once the tallest building in the world.', 'disputed', "Taiwan's political status is disputed; it is not a UN member."],
    ['xk', 'Kosovo', 'Pristina', 'EU', 'Euro', 1.6, 'Albanian, Serbian', 'Gračanica Monastery', 'Pristina is one of the youngest capitals in Europe.', 'disputed', "Kosovo's independence is recognised by many, but not all, countries."]
  ];

  const ME = new Set(['ae', 'bh', 'iq', 'ir', 'il', 'jo', 'kw', 'lb', 'om', 'ps', 'qa', 'sa', 'sy', 'tr', 'ye', 'eg']);
  const T1 = new Set('us gb fr de it es jp cn in br ca au ru mx za eg kr tr ar gr se no ch nl pt ie sa ng pk id th ua pl dk fi be cu jm nz ke'.split(' '));
  const T2 = new Set('at cz hu ro bg hr rs ir iq il jo lb ae qa kw vn ph my sg bd lk np co pe cl ve ec uy bo py ma dz tn et gh tz sn ci cm is ee lv lt sk si kp af mm kz cr pa do ht gt tw ug zm zw ao mz ly sy ye'.split(' '));
  const T5 = new Set('va sm mc li ad mt nr tv pw mh fm ki km st sc cv gw gq dj er ss bi ls sz bz bs bb ag dm gd kn lc vc tl bt bn mv xk ps tm tj kg la td cf vu sb to ws mr gm'.split(' '));

  // Groups of flags that are easy to confuse – used to build "hard" answer options.
  const SIM = [
    ['id', 'mc', 'pl', 'sg'], ['fr', 'it', 'ie', 'be', 'ci', 'ml', 'gn', 'ro', 'td', 'ad', 'md', 'nl', 'lu'],
    ['ru', 'sk', 'si', 'hr', 'rs', 'sl', 'nl', 'lu', 'cz', 'py'], ['dk', 'se', 'no', 'fi', 'is'], ['us', 'lr', 'my', 'cu'],
    ['au', 'nz', 'fj', 'tv'], ['eg', 'ye', 'iq', 'sy', 'sd', 'ly', 'ps', 'jo', 'kw', 'ae'], ['co', 'ec', 've'],
    ['ni', 'hn', 'sv', 'gt'], ['bo', 'gh', 'et', 'lt', 'gn', 'sn', 'ml', 'cm'], ['ch', 'ge', 'tg'], ['at', 'lv', 'pe'],
    ['bd', 'jp', 'pw'], ['cn', 'vn', 'ma'], ['tr', 'tn', 'pk', 'sg'], ['ar', 'uy', 'gt'], ['bf', 'st'], ['gw', 'mz', 'gq']
  ];
  const ALIASES = {
    us: ['usa', 'america', 'united states of america'], gb: ['uk', 'britain', 'great britain', 'england'],
    ae: ['uae', 'emirates'], cd: ['drc', 'congo kinshasa', 'democratic republic of the congo'], cg: ['congo', 'congo brazzaville'],
    cz: ['czech republic'], tr: ['turkey'], cv: ['cape verde'], sz: ['swaziland'], mk: ['macedonia'], ci: ['ivory coast'],
    mm: ['burma'], tl: ['east timor'], va: ['vatican', 'holy see'], kr: ['korea', 'republic of korea'], kp: ['dprk'],
    bs: ['the bahamas'], gm: ['the gambia'], ba: ['bosnia'], pg: ['png'], vc: ['st vincent'], kn: ['st kitts', 'saint kitts'],
    lc: ['st lucia'], st: ['sao tome'], tt: ['trinidad', 'tobago'], sa: ['ksa'], nz: ['aotearoa'], nl: ['holland']
  };

  const norm = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();

  const simOf = {};
  SIM.forEach((g) => g.forEach((c) => { (simOf[c] = simOf[c] || new Set()); g.forEach((o) => o !== c && simOf[c].add(o)); }));

  FD.COUNTRIES = RAW.map((r) => {
    const code = r[0];
    const tier = T1.has(code) ? 1 : T2.has(code) ? 2 : T5.has(code) ? 5 : simOf[code] ? 4 : 3;
    return {
      code, name: r[1], capital: r[2], continent: C[r[3]], currency: r[4], pop: r[5], languages: r[6],
      landmark: r[7], fact: r[8], status: r[9] || 'un', note: r[10] || '', tier, me: ME.has(code),
      aliases: ALIASES[code] || [], search: norm(r[1])
    };
  });
  FD.byCode = {};
  FD.COUNTRIES.forEach((c) => (FD.byCode[c.code] = c));
  FD.CONTINENTS = Object.values(C);
  FD.TIER_NAMES = ['', 'Beginner', 'Easy', 'Medium', 'Hard', 'Expert'];
  FD.norm = norm;
  FD.simGroup = (code) => simOf[code] || new Set();
  FD.flagUrl = (code) => FD.config.flagBase + code + FD.config.flagExt;
  FD.flagAlt = (c) => 'Flag of ' + c.name;
  FD.fmtPop = (m) => (m >= 1000 ? (m / 1000).toFixed(2) + ' billion' : m >= 1 ? (m < 10 ? m.toFixed(1) : Math.round(m)) + ' million' : Math.round(m * 1e6).toLocaleString('en') + ' people');
  FD.capitalOk = (c) => c.status === 'un' && c.code !== 'il' && norm(c.capital) !== norm(c.name) && !norm(c.capital).includes(norm(c.name));
  FD.searchCountries = (q) => {
    q = norm(q);
    if (!q) return [];
    const res = [];
    FD.COUNTRIES.forEach((c) => {
      let s = -1;
      if (c.search === q || c.aliases.some((a) => norm(a) === q)) s = 0;
      else if (c.search.startsWith(q)) s = 1;
      else if (c.aliases.some((a) => norm(a).startsWith(q))) s = 2;
      else if (c.search.split(' ').some((w) => w.startsWith(q))) s = 3;
      else if (c.search.includes(q)) s = 4;
      if (s >= 0) res.push([s, c]);
    });
    return res.sort((a, b) => a[0] - b[0] || a[1].name.localeCompare(b[1].name)).map((x) => x[1]);
  };
})();
