/**
 * Content for the static information pages (About, Contact, Privacy, Terms, Disclaimer, Cookie Policy).
 * Edit the text here and run `node tools/sync-site.js` to regenerate /pages/*.html.
 *
 * PLACEHOLDERS: text written as <mark class="ph">[LIKE THIS]</mark> must be replaced with your real details
 * before launch (search for "class=\"ph\"" in this file). Nothing in these pages is invented company data.
 *
 * NOTE: the legal pages are general templates, NOT legal advice. Have them reviewed for your jurisdiction
 * before launching - especially before you switch on Google AdSense or any analytics.
 */
const UPDATED = 'December 2026';
const ph = t => `<mark class="ph">[${t}]</mark>`;

module.exports = [
  {
    file: 'about.html',
    title: 'About Moply Games',
    description: 'Moply Games is a free browser gaming platform. Discover and play HTML5 games instantly on desktop, tablet and mobile - no downloads, no sign-up.',
    body: `
<p class="lead">Moply Games is a free online gaming platform where you can discover, browse and play browser games instantly &mdash; no downloads, no installs, no sign-up.</p>
<h2>Our mission</h2>
<p>We believe great games should be one click away. Every game on Moply Games runs directly in your browser on desktop, tablet and mobile, so you can jump in whether you have two minutes or two hours.</p>
<h2>What you will find</h2>
<ul>
  <li>Racing, puzzle, arcade, action, strategy and many more categories.</li>
  <li>New games added regularly, with popular and recently added lists to help you discover them.</li>
  <li>Favorites saved in your own browser so you can find your best games again quickly.</li>
  <li>Fullscreen mode and touch-friendly controls on phones and tablets.</li>
</ul>
<h2>Who runs Moply Games</h2>
<p>Moply Games is operated by ${ph('YOUR NAME OR BUSINESS NAME')}. Contact details are on our <a href="contact.html">Contact page</a>.</p>
<h2>Play More. Explore More.</h2>
<p>Have a game suggestion or want to say hello? <a href="contact.html">Contact us</a>. You can also read how we handle your data in our <a href="privacy-policy.html">Privacy Policy</a> and <a href="cookie-policy.html">Cookie Policy</a>.</p>`
  },
  {
    file: 'contact.html',
    title: 'Contact Us',
    description: 'Get in touch with the Moply Games team for support, feedback, game suggestions, copyright concerns or business enquiries.',
    body: `
<p class="lead">We would love to hear from you.</p>
<p>For support, feedback, game suggestions, copyright concerns or business enquiries, send us an e-mail:</p>
<p class="contact-card"><span data-icon="mail" data-size="22"></span> <a data-contact-email href="mailto:">hello@MoplyGames.example</a></p>
<p>We aim to reply within a few business days.</p>
<h2>Reporting a problem with a game</h2>
<p>Please include the game name, the device you use (for example &ldquo;Android phone&rdquo; or &ldquo;Windows laptop&rdquo;), your browser, and what happened. A screenshot helps.</p>
<h2>Copyright and takedown requests</h2>
<p>If you believe a game or image on Moply Games infringes your rights, e-mail us the page address, a description of the work and your contact details. We review every request promptly.</p>
<h2>Business information</h2>
<p>Operator: ${ph('YOUR NAME OR BUSINESS NAME')}<br>
Registered address: ${ph('YOUR BUSINESS ADDRESS - add only if you have one and want to publish it')}<br>
Registration / tax number: ${ph('IF APPLICABLE')}</p>`
  },
  {
    file: 'privacy-policy.html',
    title: 'Privacy Policy',
    description: 'How Moply Games handles your data: browser storage, cookies, advertising, third-party services and your choices.',
    body: `
<p class="muted">Last updated: ${UPDATED}</p>
<p>This Privacy Policy explains what information Moply Games (&ldquo;we&rdquo;, &ldquo;us&rdquo;), operated by ${ph('YOUR NAME OR BUSINESS NAME')}, collects when you use this website, and how it is used. By using the website you accept this policy.</p>
<h2>Information stored in your browser</h2>
<p>To work properly, Moply Games saves a small amount of data in your browser's local storage: your favorite games, and the progress, settings or high scores that individual games keep for you. This data stays on your device, is not sent to our servers and can be removed at any time by clearing your browser's site data. See our <a href="cookie-policy.html">Cookie Policy</a> for details.</p>
<h2>Information we do not ask for</h2>
<p>You do not need an account to play. We do not ask for your name, e-mail address or any payment details to play games, and the website has no sign-up form.</p>
<h2>Play counters (optional feature)</h2>
<p>If the optional play counter is switched on, your browser sends a random identifier (generated on your device, not linked to your name) together with the game you opened, so each game can show how many different devices played it. If this feature is off, no such requests are made.</p>
<h2>Advertising</h2>
<p>Moply Games may show advertisements provided by third parties such as Google AdSense. Where ads are enabled, these partners may use cookies or similar technologies to show and measure ads, and to personalize them where the law and your choices allow. Learn how Google uses data at <a href="https://policies.google.com/technologies/partner-sites" target="_blank" rel="noopener noreferrer">policies.google.com/technologies/partner-sites</a> and manage personalization in your <a href="https://adssettings.google.com" target="_blank" rel="noopener noreferrer">Google Ads Settings</a>. Where required (for example in the European Economic Area and the United Kingdom) we ask for your consent before personalized ads are shown.</p>
<h2>Analytics</h2>
<p>At the time of writing Moply Games does not use a third-party analytics service. If we add one, we will describe it here and in the Cookie Policy.</p>
<h2>Online multiplayer</h2>
<p>Some games may offer online play (for example online rooms in Ludo) through a third-party service such as Google Firebase. When this is enabled, the game connects to that service, may create an anonymous session for you and stores the data needed to run the match (such as room codes and moves). We do not ask for your real name for this.</p>
<h2>Server logs and hosting</h2>
<p>Our hosting provider may keep standard server logs (such as IP address, browser type, pages requested and time) for security, reliability and performance purposes.</p>
<h2>External links</h2>
<p>The website may link to other websites. We do not control them and are not responsible for their content or privacy practices.</p>
<h2>Children</h2>
<p>Moply Games is a general-audience website and does not knowingly collect personal information from children. If you believe a child has sent us personal information, <a href="contact.html">contact us</a> and we will delete it.</p>
<h2>Your choices and rights</h2>
<p>You can clear your favorites and saved game data by clearing your browser's site data. Depending on where you live you may have rights to access, correct or delete personal data we hold about you, or to object to certain processing. To make a request, <a href="contact.html">contact us</a>.</p>
<h2>Changes to this policy</h2>
<p>We may update this policy from time to time. The &ldquo;Last updated&rdquo; date above shows the latest version.</p>
<h2>Contact</h2>
<p>Questions about this policy? <a href="contact.html">Contact us</a>. Data controller: ${ph('YOUR NAME OR BUSINESS NAME AND ADDRESS')}.</p>`
  },
  {
    file: 'cookie-policy.html',
    title: 'Cookie Policy',
    description: 'How Moply Games uses cookies, local storage and similar technologies, and how to control them.',
    body: `
<p class="muted">Last updated: ${UPDATED}</p>
<p>This Cookie Policy explains how Moply Games uses cookies and similar technologies such as your browser's local storage. It should be read together with our <a href="privacy-policy.html">Privacy Policy</a>.</p>
<h2>What are cookies and local storage?</h2>
<p>Cookies are small text files that a website places on your device. Local storage is a similar browser feature that lets a website keep small pieces of data on your device. Both can make a website remember your choices.</p>
<h2>What Moply Games stores on your device</h2>
<ul>
  <li><strong>Favorites</strong> &mdash; the list of games you marked with the heart icon (local storage).</li>
  <li><strong>Game data</strong> &mdash; progress, settings and best scores saved by individual games, so you can continue later (local storage).</li>
  <li><strong>Play counter identifier</strong> &mdash; only if the optional play counter is enabled: a random device identifier used to count each game once per device (local storage).</li>
</ul>
<p>This information is necessary for the features you use, stays on your device and is not used to identify you.</p>
<h2>Advertising cookies (third parties)</h2>
<p>If we enable advertising, third-party providers such as Google AdSense may set or read cookies and similar identifiers to deliver, limit and measure ads and, where permitted, to personalize them. We do not control these cookies. Where the law requires it, ads that use such identifiers are shown only after you give consent.</p>
<h2>Analytics cookies</h2>
<p>We currently do not use analytics cookies. If that changes, this page will be updated.</p>
<h2>How to control cookies and storage</h2>
<ul>
  <li>Use your browser's settings to block or delete cookies and site data. Instructions are in the help pages of Chrome, Safari, Firefox and Edge.</li>
  <li>Clearing site data removes your favorites and saved game progress.</li>
  <li>To manage Google ad personalization, visit <a href="https://adssettings.google.com" target="_blank" rel="noopener noreferrer">Google Ads Settings</a>.</li>
</ul>
<h2>Changes</h2>
<p>We may update this Cookie Policy when we add or remove features. Please check the date above.</p>
<h2>Contact</h2>
<p>Questions? <a href="contact.html">Contact us</a>.</p>`
  },
  {
    file: 'terms-and-conditions.html',
    title: 'Terms and Conditions',
    description: 'The terms and conditions for using the Moply Games website and playing the games on it.',
    body: `
<p class="muted">Last updated: ${UPDATED}</p>
<p>By accessing or using Moply Games you agree to these Terms and Conditions. If you do not agree, please do not use the website.</p>
<h2>Use of the service</h2>
<p>Moply Games provides free browser games for personal, non-commercial entertainment. You agree not to misuse the website, interfere with its operation, attempt unauthorized access, use bots or automated tools to inflate play counts, or copy and redistribute the site's content without permission.</p>
<h2>Intellectual property</h2>
<p>The Moply Games name, logo, design and original content belong to ${ph('YOUR NAME OR BUSINESS NAME')}. Individual games may belong to their respective creators and are shown with permission or under appropriate licenses. Third-party names and trademarks belong to their owners.</p>
<h2>User conduct in multiplayer features</h2>
<p>Where a game offers online play, you agree to behave respectfully and not to post unlawful, abusive or misleading content. We may restrict access to features that are abused.</p>
<h2>Availability</h2>
<p>We may add, change or remove games and features at any time, and we do not guarantee that the service will be uninterrupted or error-free.</p>
<h2>Third-party services and links</h2>
<p>The website may display advertisements and link to third-party websites or services. We are not responsible for their content, availability or practices.</p>
<h2>Disclaimer and limitation of liability</h2>
<p>Moply Games is provided &ldquo;as is&rdquo; and &ldquo;as available&rdquo;. To the maximum extent permitted by law, we are not liable for any loss or damage arising from your use of, or inability to use, the website or games. Nothing in these terms limits liability that cannot be limited by law. See also our <a href="disclaimer.html">Disclaimer</a>.</p>
<h2>Governing law</h2>
<p>These terms are governed by the laws of ${ph('YOUR COUNTRY / STATE')}, without regard to conflict-of-law rules.</p>
<h2>Changes</h2>
<p>We may update these terms from time to time. Continued use of the website after a change means you accept the updated terms.</p>
<h2>Contact</h2>
<p>Questions about these terms? <a href="contact.html">Contact us</a>.</p>`
  },
  {
    file: 'disclaimer.html',
    title: 'Disclaimer',
    description: 'Disclaimer for the Moply Games online gaming website: entertainment only, third-party content, advertising and copyright.',
    body: `
<p class="muted">Last updated: ${UPDATED}</p>
<p>The information and games on Moply Games are provided for general entertainment purposes only. We make no warranties about the completeness, reliability, accuracy or availability of the website or of any game.</p>
<h2>Third-party content and advertising</h2>
<p>Moply Games may contain advertisements and links to third-party websites. We do not control and are not responsible for the content, privacy practices or availability of those sites. The appearance of an advertisement is not an endorsement.</p>
<h2>No gambling</h2>
<p>Games on Moply Games are free to play and do not involve real-money gambling or prizes. Any scores, ranks or in-game rewards have no cash value.</p>
<h2>Game progress</h2>
<p>Progress and high scores are stored in your browser and can be lost if you clear your browser data or change device. We cannot restore lost progress.</p>
<h2>Health and safety</h2>
<p>Take regular breaks when playing. Some games contain flashing lights or fast motion. Stop playing if you feel unwell.</p>
<h2>Copyright concerns</h2>
<p>If you believe content on Moply Games infringes your rights, please <a href="contact.html">contact us</a> with the details and we will review it promptly.</p>`
  }
];
