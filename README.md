# Moontide

A quiet pixel-art shore for keeping prompts. The same library opens as a Mac app, in any browser, and from a small browser extension.

- **Mac app:** open `Moontide.app` (drag it to Applications if you like).
- **Browser:** double-click `Open in Browser.command`, or press the globe in the app. The address is http://localhost:4747/ and can be bookmarked.
- Closing the window leaves Moontide in the menu bar, so everything keeps syncing. Quit it from there.

## Islands

Your library lives on Moonlit Cove, exactly as before. Five more islands start out empty: Snowfall Bay, the Celestial Observatory, Lantern Harbor, Cloud Garden and Coral Lagoon. Each has its own prompts, folders, favorites, music, weather, sounds and background for agents. Rename them, put away the ones you do not need, or give any of them another look.

There may be something else out there. It keeps no prompts, only a page to write on. That page is saved with your library, like everything else.

- Press the compass (or M) for the map. Click an island to sail there, or choose Go at once. Click or press Esc during a journey to arrive immediately.
- Drag a prompt or folder onto the compass to send it to another island, or choose Send to an island in its menu. Move, copy, or show the same one on both.
- Search looks on every island. Results from this one come first.
- Agents keep working wherever you are. On the map a small lit boat is an agent at work, a shining lighthouse or lamp is an answer waiting, a blinking red lantern needs you, and a bottle is a new find. When something finishes elsewhere, a bird carries a letter past; click it.
- The plus on the map makes a new island. The dots beside an island change its look, sounds, default agent and background, put it away, or let it go. Letting go moves its prompts home, into a folder with its name.
- Settings has the length of journeys, the cat's name, and the island for new captures.

## Browser extension

For Chrome, Edge, Brave and Arc. Safari is not supported.

1. Open `chrome://extensions` and turn on Developer mode.
2. Choose Load unpacked and pick the `extension` folder (or an unzipped `Moontide Extension.zip`). Leave the folder where it is afterwards.
3. Press Connect on the page that opens. If the code matches the one Moontide shows, choose Allow.

On X, press the little moon under a post. One click saves it; Personalize offers the whole thread, one prompt of several, a fragment, tags, a folder and notes. Anywhere else, select text and right-click, Send to Moontide, or press Option Shift M (change it at `chrome://extensions/shortcuts`).

It runs by itself only on x.com and twitter.com. On other pages it reads the page when you ask. It can add prompts and see the names of folders and islands. It cannot read your prompts. If Moontide is closed, captures wait in the browser and arrive once it opens.

## Other ways in

- Paste an X or web link into the page. X shows only the start of long posts this way.
- Drop a picture, screenshot, PDF or text file on the sea. Pictures are read on this Mac.
- Select text in any Mac app, then Services, Send to Moontide.
- Share menu: turn on Moontide once in System Settings, General, Login Items & Extensions, Sharing.

New captures drift in as bottles. They are already saved and searchable before they reach the sand.

## Running, pasting, comparing

Run uses the `codex`, `claude` and `agy` tools already signed in on this Mac, or Ollama, and counts toward those plans. Paste opens the agent's app with the prompt waiting. Run, the magic wand and comparisons send text to a provider only when you press them.

## Settings

Click "on this Mac" at the bottom left: movement, plain ocean, length of journeys, the cat's name, island and folder for captures, pause saving, usage memory, abbreviations, connected browsers, Markdown export.

Abbreviations (`;;review`), the Option Shift M shortcut in other apps, and automatic pasting need Accessibility permission. They are off until you turn them on. Password fields are skipped, and only the characters after `;;` are kept, for a moment. After a rebuild macOS may ask for the permission again.

## Search

`@author` `#tag` `folder:` `island:` `model:` `source:` `has:image` `has:video` `is:favorite` `is:unread` `is:archived` `is:mine`, mixed with ordinary words. With the app open, search also finds prompts by meaning.

## Where prompts live

`~/Library/Application Support/Moontide/`: `library.json`, a daily copy in `backups` (the last 30 are kept), pictures and kept files. Export writes the library as JSON; pictures and files stay in that folder, so copy the folder for a complete backup.

The `web` folder also works alone: open `web/index.html`. Then prompts stay in that browser, so export now and then.

## Keys

| Key | Does |
| --- | --- |
| Option Space | Summon Moontide anywhere |
| N | New prompt |
| / or Cmd+K | Search |
| / in a prompt | Add a fragment; Shift Return links it |
| Cmd+click | Choose several prompts to combine |
| Cmd+Enter | Copy the open prompt, with its blanks filled in |
| Cmd+Shift+Enter | Run it |
| Cmd+S | Save and close |
| Cmd+Z | Undo |
| Z | Just the sea |
| M | Map of the islands |
| Option+1 to 9 | Go to an island |
| Option+0 | Back to the last island |

## Rebuild

`./build.sh` (needs Xcode command line tools and Node). It also packs `Moontide Extension.zip`.
