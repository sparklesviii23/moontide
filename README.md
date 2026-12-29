<div align="center">

<img src="docs/hero.webp" width="100%" alt="Moontide, a prompt saver. A pixel-art moon over a purple sea, with a small wooden boat at a dock.">

<br>

A pixel-art prompt saver with a sea, some islands and a cat.<br>
Made for fun. Anyone who wants a prompt saver can use it.

**[Open it in the browser](https://sparklesviii23.github.io/moontide/)**

<br>

[The islands](#islands) &nbsp;·&nbsp; [Prompts](#prompts) &nbsp;·&nbsp; [Writing](#craft) &nbsp;·&nbsp; [Agents](#agents) &nbsp;·&nbsp; [Saving](#catch) &nbsp;·&nbsp; [Moon and cat](#quiet) &nbsp;·&nbsp; [Files](#files) &nbsp;·&nbsp; [Running it](#start) &nbsp;·&nbsp; [Keys](#keys)

<br>

<img src="docs/shot-editor.webp" width="94%" alt="A prompt open at Lantern Harbor. It has boxes for its blanks, two chosen models, and a second prompt that runs next.">

<sub>A prompt open at Lantern Harbor: blanks to fill in, two models to send it to, and another prompt waiting to run next.</sub>

</div>

<br>

Saved prompts turn into stars. Things saved from the web wash up on the beach in bottles. A prompt sent to an agent leaves on a small boat and comes back with the answer.

It runs as a Mac app, as a page in the browser, and with a small browser extension.

<br>

<a id="islands"></a>
<img src="docs/head-islands.png" width="100%" alt="The islands">

There are six. Each one keeps its own prompts, folders, music, weather and sounds. Handy for keeping different kinds of work apart.

<table>
<tr>
<td width="50%" valign="top">
<img src="docs/cove.webp" width="100%" alt="Moonlit Cove, a purple night sea with a lighthouse"><br>
<b>Moonlit Cove</b><br>
<sub>The first island. A beach, a lighthouse and a cat.</sub>
</td>
<td width="50%" valign="top">
<img src="docs/snow.webp" width="100%" alt="Snowfall Bay, a cabin under northern lights"><br>
<b>Snowfall Bay</b><br>
<sub>Northern lights over a warm cabin. The cat wears a scarf.</sub>
</td>
</tr>
<tr>
<td valign="top">
<img src="docs/observatory.webp" width="100%" alt="Celestial Observatory, a stone dome under the Milky Way"><br>
<b>Celestial Observatory</b><br>
<sub>A stone dome under the Milky Way, reflected in the water.</sub>
</td>
<td valign="top">
<img src="docs/harbor.webp" width="100%" alt="Lantern Harbor, a hillside town with lit windows"><br>
<b>Lantern Harbor</b><br>
<sub>A hillside town with lit windows, a water wheel and passing rain.</sub>
</td>
</tr>
<tr>
<td valign="top">
<img src="docs/garden.webp" width="100%" alt="Cloud Garden, floating islets and a blossom tree above the clouds"><br>
<b>Cloud Garden</b><br>
<sub>Floating islets above a sea of clouds. Bottles arrive by balloon.</sub>
</td>
<td valign="top">
<img src="docs/lagoon.webp" width="100%" alt="Coral Lagoon, a glowing shoreline with palms and a waterfall"><br>
<b>Coral Lagoon</b><br>
<sub>A glowing shoreline and a reef. Boats leave trails of light.</sub>
</td>
</tr>
</table>

A boat sails between them.

<img src="docs/voyage.webp" width="100%" alt="The boat sails from the purple sea of Moonlit Cove up into the pink clouds of Cloud Garden">

- Click or press <kbd>Esc</kbd> to skip a journey. They can also be made short or instant in Settings.
- Drag a prompt or folder onto the compass to move it, copy it, or show it on two islands.
- Search looks on every island, starting with the current one.
- New islands can be added. Each one's sky, lantern, sail, weather, small details and sounds can be changed.

<table>
<tr>
<td width="50%"><img src="docs/shot-map.webp" width="100%" alt="The map, with six islands on a night sea"></td>
<td width="50%"><img src="docs/shot-isle.webp" width="100%" alt="The sheet for changing an island's sky, weather, details and sounds"></td>
</tr>
<tr>
<td align="center"><sub>The map. A small lit boat is an agent at work. A shining lamp is an answer waiting.</sub></td>
<td align="center"><sub>Changing an island.</sub></td>
</tr>
</table>

> *Some nights, something glimmers out where the map is empty.*

<br>

<a id="prompts"></a>
<img src="docs/head-prompts.png" width="100%" alt="Prompts">

<table>
<tr>
<td width="44" align="center"><img src="docs/icons/folder.svg" width="27" alt=""></td>
<td><b>Folders, tags and favorites</b><br>Folders inside folders, all by drag and drop. Drop a prompt on a folder, or a folder on another island.</td>
</tr>
<tr>
<td align="center"><img src="docs/icons/tag.svg" width="27" alt=""></td>
<td><b>Blanks</b><br><code>{{topic}}</code> in a prompt becomes a box to fill in before copying, pasting or running it.</td>
</tr>
<tr>
<td align="center"><img src="docs/icons/search.svg" width="27" alt=""></td>
<td><b>Search by word or by meaning</b><br>Filters such as <code>is:favorite</code> and <code>model:</code> mix with ordinary words. With the Mac app open, search also finds prompts that mean the same thing in other words.</td>
</tr>
<tr>
<td align="center"><img src="docs/icons/globe.svg" width="27" alt=""></td>
<td><b>Summon</b><br>Press <kbd>⌥</kbd> <kbd>Space</kbd> in any Mac app for a small search window. Pin favorites to the menu bar, or type an abbreviation like <code>;;review</code> to get the whole prompt.</td>
</tr>
<tr>
<td align="center"><img src="docs/icons/pic.svg" width="27" alt=""></td>
<td><b>Pictures and files</b><br>Keep example images with a prompt, look through them in a gallery, compare before and after, and find similar ones.</td>
</tr>
</table>

<details>
<summary><b>Everything search understands</b></summary>

<br>

| Filter | Finds |
| --- | --- |
| `@author` | Prompts by a person |
| `#tag` | Prompts with a tag |
| `folder:` `island:` | Prompts kept in a place |
| `model:` | Prompts for a model |
| `source:` | Prompts captured from a site |
| `has:image` `has:video` | Prompts with media |
| `is:favorite` `is:unread` `is:archived` `is:mine` | Prompts in that state |

</details>

<br>

<a id="craft"></a>
<img src="docs/head-craft.png" width="100%" alt="Writing">

<table>
<tr>
<td width="44" align="center"><img src="docs/icons/wand.svg" width="27" alt=""></td>
<td><b>Magic wand</b><br>A model makes a prompt more precise, shorter or free of repetition, or lists its contradictions. Each change is shown and can be kept or left out.</td>
</tr>
<tr>
<td align="center"><img src="docs/icons/bit.svg" width="27" alt=""></td>
<td><b>Fragments</b><br>Sentences that get used again and again. <kbd>/</kbd> adds one to a prompt. When a linked fragment changes, every prompt that uses it changes too.</td>
</tr>
<tr>
<td align="center"><img src="docs/icons/pack.svg" width="27" alt=""></td>
<td><b>Context packs</b><br>Background that only has to be written once, such as a writing style or coding conventions. A pack can go along with one prompt, a folder, an island, or everything.</td>
</tr>
<tr>
<td align="center"><img src="docs/icons/clock.svg" width="27" alt=""></td>
<td><b>Earlier versions</b><br>Old wording is kept whenever a prompt changes. The best one can be marked, and any of them brought back.</td>
</tr>
<tr>
<td align="center"><img src="docs/icons/dup.svg" width="27" alt=""></td>
<td><b>Compare two answers</b><br>Two models, two versions, or with and without context. Which is which can stay hidden until one is chosen.</td>
</tr>
<tr>
<td align="center"><img src="docs/icons/note.svg" width="27" alt=""></td>
<td><b>Corrections</b><br>A note about what an agent got wrong can become an instruction for that prompt, or for all of them.</td>
</tr>
</table>

<br>

<a id="agents"></a>
<img src="docs/head-agents.png" width="100%" alt="Agents">

**Run** sends the prompt out on a small boat. When the answer is ready, the boat comes home and a light goes on. If another island is open by then, a bird flies past with a letter.

<div align="center">
<img src="docs/crew.webp" width="86%" alt="Twenty-six small animated pictures, one for each model and provider">

<sub>Every model has its own animated picture. These are original drawings, not company logos.</sub>
</div>

<br>

| | Run it here | Paste it into the app |
| :-- | :-- | :-- |
| **OpenAI** | With the `codex` tool | Yes |
| **Claude** | With the `claude` tool | Yes |
| **Gemini** | With the `agy` tool | Yes |
| **Models on this Mac** | With [Ollama](https://ollama.com) | Copies the prompt |
| **Grok, Perplexity, Mistral, DeepSeek, Copilot, Kimi, Qwen, Meta AI** | No | Yes |

- **Plans.** Run uses the command line tools already signed in on the Mac, so it counts toward those plans.
- **Chains.** One prompt can lead to the next, either straight away or after a go-ahead.
- **Follow up.** Reply to an answer, or hand it to a different agent.
- **Private runs.** Turn on the mask, and the run is forgotten when Moontide closes.
- **Text only.** Agents answer in text and start in an empty folder.

<br>

<a id="catch"></a>
<img src="docs/head-catch.png" width="100%" alt="Saving things">

<img src="docs/shot-letter.webp" width="100%" alt="An opened bottle at Coral Lagoon, showing a letter with a prompt and its author">

New finds drift in as bottles. Open one to read the letter inside, then keep it, edit it, try it or put it away. It is already saved and searchable before it reaches the sand.

| From | How |
| :-- | :-- |
| **X** | Press the little moon under a post. Take the whole thread, one prompt of several, or a piece of it. |
| **Any web page** | Select text, then right-click and choose Send to Moontide, or press <kbd>⌥</kbd> <kbd>⇧</kbd> <kbd>M</kbd>. |
| **A link** | Paste it onto the sea. |
| **A picture, screenshot or PDF** | Drop it on the sea. Moontide reads the words in it. |
| **Any Mac app** | Select text, then Services, Send to Moontide. Or use the Share menu. |

- The author, link and original wording are kept next to the edited version. Anything unknown is marked as unknown.
- Saving the same thing twice keeps one copy.
- If the app is closed, captures wait in the browser until it opens.

<br>

<a id="quiet"></a>
<img src="docs/head-quiet.png" width="100%" alt="Moon, music and a cat">

- **The moon** shows tonight's phase. It can be dragged. High means strong waves, low means a still sea.
- **Sounds:** waves, wind, rain, a fireplace, creaking docks, far bells and an owl. Each island has its own mix, and sliders to change it.
- **Music:** paste a YouTube link and a disc starts to turn. Each island can have its own song.
- **The cat** naps, chases things, sails along and sometimes brings a gift. It can be given a name.
- Press <kbd>Z</kbd> to hide everything except the sea.
- Movement can be turned down, or off. It also follows the Mac's reduced motion setting.

<br>

<a id="files"></a>
<img src="docs/head-files.png" width="100%" alt="Where things are kept">

The Mac app keeps everything in `~/Library/Application Support/Moontide/`, and the web page keeps everything in the browser. In the Mac app, the library is one JSON file, with a copy made each day in `backups` (the last 30 are kept). It can be exported as JSON or Markdown.

<br>

<a id="start"></a>
<img src="docs/head-start.png" width="100%" alt="Getting it running">

The Mac app needs macOS 14 or later, the Xcode command line tools and [Node](https://nodejs.org).

```bash
git clone https://github.com/sparklesviii23/moontide.git
cd moontide
./build.sh
open Moontide.app
```

`Moontide.app` can be moved to Applications. Closing the window leaves it in the menu bar, where it can be quit.

<details>
<summary><b>Use it in a browser</b></summary>

<br>

With the app open, press the globe, or visit <http://localhost:4747>. It is the same library.

No Mac? Use <https://sparklesviii23.github.io/moontide/>. Prompts and pictures are saved in that browser, so each browser has its own library, and clearing its site data deletes it. **Export** makes one file with everything in it, pictures too. The page also opens offline after the first visit.

Running agents, the magic wand, comparing answers, reading links and documents, and the browser extension need the Mac app.

</details>

<details>
<summary><b>Add the browser extension</b> (Chrome, Edge, Brave, Arc)</summary>

<br>

1. Open `chrome://extensions` and turn on Developer mode.
2. Choose **Load unpacked** and pick the `extension` folder. Leave the folder where it is afterwards.
3. Press **Connect** on the page that opens. If its code matches the one Moontide shows, choose **Allow**.

The extension starts by itself only on X. On other pages it works only when used. It can add prompts and see folder and island names, but it does not read prompts.

The shortcut can be changed at `chrome://extensions/shortcuts`. Safari is not supported.

</details>

<details>
<summary><b>Permissions macOS may ask about</b></summary>

<br>

Abbreviations, automatic pasting and <kbd>⌥</kbd> <kbd>⇧</kbd> <kbd>M</kbd> in other apps need Accessibility permission. They are off by default. After a rebuild, macOS may ask again.

To use the Share menu, turn on Moontide once in System Settings, General, Login Items & Extensions, Sharing.

</details>

<br>

<a id="keys"></a>
<img src="docs/head-keys.png" width="100%" alt="Keys">

| Key | Does |
| :-- | :-- |
| <kbd>⌥</kbd> <kbd>Space</kbd> | Summon Moontide from any app |
| <kbd>N</kbd> | New prompt |
| <kbd>/</kbd> or <kbd>⌘</kbd> <kbd>K</kbd> | Search |
| <kbd>/</kbd> inside a prompt | Add a fragment. <kbd>⇧</kbd> <kbd>Return</kbd> links it |
| <kbd>⌘</kbd> click | Choose several prompts to combine |
| <kbd>⌘</kbd> <kbd>Return</kbd> | Copy the open prompt with its blanks filled in |
| <kbd>⌘</kbd> <kbd>⇧</kbd> <kbd>Return</kbd> | Run it |
| <kbd>⌘</kbd> <kbd>S</kbd> | Save and close |
| <kbd>⌘</kbd> <kbd>Z</kbd> | Undo |
| <kbd>M</kbd> | Map of the islands |
| <kbd>⌥</kbd> <kbd>1</kbd> to <kbd>9</kbd> | Go to an island |
| <kbd>⌥</kbd> <kbd>0</kbd> | Back to the last island |
| <kbd>Z</kbd> | Just the sea |

<br>

<a id="inside"></a>
<img src="docs/head-inside.png" width="100%" alt="How it is made">

Plain JavaScript and Swift, with no frameworks. The islands, the waves and the cat are drawn in code, pixel by pixel.

```text
web/          the sea, the islands and the library, in plain JavaScript
  js/isle-*   one file for each island
  js/shed.js  keeps things in the browser when there is no Mac app
extension/    the browser extension
macos/        the Mac app, in Swift
tools/        makes the pixel font and the app icon
docs/         the pictures on this page, all taken from the app itself
build.sh      builds Moontide.app and packs the extension
```

[MIT license](LICENSE).

<br>

<div align="center">

<img src="docs/foot.webp" width="100%" alt="Good night. A cat sits on the glowing shore of Coral Lagoon.">

</div>
