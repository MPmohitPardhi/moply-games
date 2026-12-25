# game-player/ — गेम खुलने वाला POKI जैसा पेज

इस फ़ोल्डर में वह पूरा पेज है जो किसी भी गेम को खोलने पर दिखता है: बीच में गेम की स्क्रीन, बाईं तरफ़ और
दाईं तरफ़ और नीचे कई सारे सुझाए गए गेम, विज्ञापन की जगहें, और नीचे गेम की जानकारी।

| फ़ाइल | काम |
|---|---|
| `play.html` | टेम्पलेट + पुराना लिंक `game-player/play.html?id=<game-id>`; `play/<id>.html` इसी से `sync-site.js` बनाता है |
| `player.css` | पूरा डिज़ाइन (ग्रिड, टाइल, प्लेयर, जानकारी) |
| `player.js` | JSON पढ़कर पेज भरता है, ग्रिड बनाता है, fullscreen/restart चलाता है |
| `recommendations.js` | सुझाव का क्रम तय करता है |
| `player-config.js` | सेटिंग: विज्ञापन चालू/बंद, कितने गेम दिखें |
| `game.template.json` | **नमूना JSON - इसे कॉपी करके भरना है** |

## नया गेम जोड़ने का तरीका (कोड में कुछ नहीं बदलना)
1. `games/<id>/` फ़ोल्डर बनाइए: गेम की फ़ाइलें + `thumbnail.png` (960x540) + `icon.png` (चौकोर, 512x512)।
2. `game.template.json` का कंटेंट कॉपी करके उस फ़ोल्डर की `game.json` में चिपकाइए और भर दीजिए।
   `entry` = गेम की मुख्य फ़ाइल का नाम (जैसे `index.html` या `game.html`)।
3. वही कंटेंट मुख्य `games.json` में `"games": [ ... ]` के अंदर एक नई एंट्री की तरह चिपका दीजिए। (`thumbnail` में सिर्फ़ `thumbnail.png`
   लिखा हो तब भी चलेगा।)

4. `node tools/sync-site.js` चलाइए: यह हर गेम का अपना SEO पेज `play/<id>.html` बनाता है और `sitemap.xml` अपडेट करता है।
   (न चलाएँ तो भी गेम `game-player/play.html?id=<id>` से चलेगा।)

बस। गेम होम पर दिखेगा और खोलने पर POKI जैसा पेज दिखेगा।

## सुझाव (recommendations) कैसे चुने जाते हैं
`recommendedGames` में लिखे गेम पहले, फिर वही category, फिर लोकप्रिय/featured, फिर बाकी। मौजूदा गेम कभी नहीं दिखता, कोई गेम दोबारा नहीं,
गलत id को छोड़ दिया जाता है।

## ध्यान रखें
- `tools/build.js` अब बंद है (वह आपके गेम ओवरराइट कर सकता था)। उसकी जगह `tools/sync-site.js` इस्तेमाल करें।
- `category` इनमें से एक: Action, Adventure, Racing, Shooting, Puzzle, Sports, Arcade, Strategy, Multiplayer, Simulation, Casual.
- rating / rank / releaseDate सिर्फ़ तब लिखें जब असली हों।
