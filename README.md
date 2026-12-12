# Karaoke Queue

A party karaoke queue. The TV plays the songs; guests add songs from their own phones by scanning a QR code. No app to install, no account, no monthly cost.

**Open it:** https://realflip.github.io/karaoke-queue/

## Using it at a party

1. **On the TV** (Fire Stick Silk browser, smart TV browser, or Android tablet in Chrome): open the app's web address and press **Start the party**. Bookmark it for next time.
2. **Guests** scan the QR code on the TV with their phone camera (or open https://realflip.github.io/karaoke-queue/?join and type the 6-letter room code).
3. Guests type their name once, then **paste a YouTube link** (or search, if you turned on search; see below). Their song shows up on the TV within a few seconds.
4. Between songs, the TV shows **"Next up: name"** with a short countdown so the next singer can grab the mic.

### Host controls
- On the TV: **Pause, Skip, Hide list, Full screen, Settings** buttons at the top.
- From your phone: open the **Host** tab, enter the **PIN** shown in TV Settings. You can then pause, skip, restart, remove any song, or move a song to the front. Much easier than the TV remote!

### Settings (on the TV)
- **Fair rotation** (on by default): everyone gets a turn before anyone sings twice.
- **Songs each person can have waiting**: default 3.
- **Countdown between songs**: default 10 seconds, or wait for the host to press Start.
- **New room code**: use this if uninvited people somehow got the code.

The queue is saved on the TV, so if the browser reloads, nothing is lost. Just press Start again.

## Optional: turn on in-app search

Without this, guests paste YouTube links (tap **Find on YouTube**, pick a video, **Share → Copy link**, come back and tap **Paste**). If you'd like guests to search right inside the app:

1. Go to https://console.cloud.google.com/ and sign in with a Google account.
2. Create a project (any name, e.g. "Karaoke").
3. Go to **APIs & Services → Library**, search **YouTube Data API v3**, click **Enable**.
4. Go to **APIs & Services → Credentials → Create credentials → API key**. Copy the key.
5. Recommended: click the key, under **Application restrictions** choose **Websites** and add https://realflip.github.io/* . Under **API restrictions** pick **YouTube Data API v3**. Save.
6. On the TV, open **Settings**, paste the key into **YouTube API key**, press **Save**.

It's free. The free daily allowance covers about 100 searches per day; when it runs out, guests can still paste links.

## Good to know
- **Ads:** YouTube videos may show ads, just like on YouTube. If the TV's browser is signed in to a YouTube Premium account, videos play without ads.
- Some videos are blocked by their owners from playing outside YouTube. The app skips those automatically and says so on screen. Some big karaoke channels (for example Sing King and KaraFun) block this for many of their videos. When a guest pastes a blocked video, the app warns them right away so they can pick another version.
- Vimeo links work too (no ads), but there's little karaoke on Vimeo.
- Messages between the phones and the TV go through **ntfy.sh**, a free public message relay. Only song titles, video IDs and first names are sent.
