# Karaoke Queue

A party karaoke app. The TV plays the songs; guests use their own phones to add songs, cheer, rate performances and see the leaderboard. No app to install, no account for guests, no monthly cost.

**Open it:** https://realflip.github.io/karaoke-queue/

## Using it at a party

1. **On the TV** (Fire Stick Silk browser, smart TV browser, or Android tablet in Chrome): open the app's address. The first time on each device it asks for the **host password**. Then press **Start the party**.
2. **Guests** scan the QR code on the TV with their phone camera (or open https://realflip.github.io/karaoke-queue/?join and type the 6-letter room code).
3. Guests type their name once, then paste a YouTube link, pick from the **Songbook**, or spin the **Song roulette**. Add a partner's name for a **duet**.
4. Between songs, the TV introduces the next singer with a spotlight and drumroll, with a short countdown.

## What guests can do (phone tabs)
- **Add**: paste a YouTube link (or search, if turned on). Optional duet partner.
- **Queue**: see the line-up, remove their own songs.
- **Live**: send emoji reactions that float across the TV, rate the current singer 1 to 5 stars, and when it's their turn, turn on the **voice score**.
- **Songbook**: every song that has played well at your parties, with play counts and best scores, plus **Song roulette**.
- **Stats**: tonight's numbers and the leaderboard.

## Scores
- **Crowd rating**: average of the stars from everyone else.
- **Voice score (beta)**: the singer's phone listens through its microphone and measures how often they're right on a note, how steady they hold it, and their range. It can't hear the song's real melody, so it can't tell if they're singing the *right* notes. Just for fun.
- **Performance score** (0 to 100) = 60% crowd rating + 40% voice score (or whichever one exists).
- After each song the TV shows a score screen (can be turned off in Settings).

## Stats and awards
- **Stats** button on the TV: songs sung, singers, singing time, average wait, songs per hour, reactions, average rating, skip rate, leaderboard, all-time numbers and most-sung songs.
- **Settings → End party and show awards**: Star of the night, Crowd favourite, Marathon singer, Golden voice, Song of the night, Roulette daredevil, Dynamic duo. From there, **Start a new party** saves the night to the all-time history and makes a fresh room code.

## Host controls
- On the TV: Pause, Skip, Stats, Hide list, Full screen, Settings.
- From your phone: tap **Host** at the top and enter the **PIN** shown in TV Settings. You can pause, skip, restart, remove or move songs, show stats, and end the party.

### Settings (on the TV)
Party theme, screen size, fair rotation, score screen on/off, drumroll sounds on/off, songs per person, countdown length, PIN, YouTube search key, end party, clear queue, new room code, clear songbook.

## Optional: turn on in-app search
1. Go to https://console.cloud.google.com/ and sign in with a Google account.
2. Open the "karaoke-queue" project (or create one).
3. **APIs & Services → Library**, search **YouTube Data API v3**, click **Enable**.
4. **APIs & Services → Credentials → Create credentials → API key**. Copy the key.
5. Recommended: restrict the key to websites https://realflip.github.io/* and to the YouTube Data API v3.
6. On the TV, open **Settings**, paste the key into **YouTube API key**, press **Save**.

The free daily allowance covers about 100 searches per day.

## Good to know
- **Ads:** YouTube videos may show ads. If the TV's browser is signed in to YouTube Premium, videos play without ads.
- Some big karaoke channels (for example Sing King and KaraFun) block many of their videos from playing outside YouTube. The app warns guests when they paste one, and the TV skips any that slip through.
- Phones and the TV talk through a free Firebase Realtime Database (Google). Only first names, song titles, video IDs, reactions and scores are sent.
- The host password only stops strangers who find the site from starting their own parties with it.
