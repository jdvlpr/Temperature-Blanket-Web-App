// Copyright (c) 2024 - 2026, Thomas (https://github.com/jdvlpr)
//
// This file is part of Temperature-Blanket-Web-App.
//
// Temperature-Blanket-Web-App is free software: you can redistribute it and/or modify it
// under the terms of the GNU General Public License as published by the Free Software Foundation,
// either version 3 of the License, or (at your option) any later version.
//
// Temperature-Blanket-Web-App is distributed in the hope that it will be useful, but WITHOUT ANY WARRANTY;
// without even the implied warranty of MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.
// See the GNU General Public License for more details.
//
// You should have received a copy of the GNU General Public License along with Temperature-Blanket-Web-App.
// If not, see <https://www.gnu.org/licenses/>.

import { ICONS } from '#lib/constants/icon-constants.js';
import type { ChangelogItemGroup } from '#lib/types/page-types.js';
import {
  CloudCogIcon,
  CloudOffIcon,
  CogIcon,
  CopyPlusIcon,
  EarthIcon,
  HashIcon,
  ImageIcon,
  LandmarkIcon,
  MessageCircleWarningIcon,
  MoonStarIcon,
  PackageIcon,
  SaveIcon,
  SearchXIcon,
  SquarePlayIcon,
  SquareTerminalIcon,
  SwatchBookIcon,
  TabletSmartphoneIcon,
  WrenchIcon,
} from '@lucide/svelte';

export const entries: ChangelogItemGroup[] = [
  {
    year: 2027,
    months: [
      {
        month: 'January',
        items: [
          {
            notes: [
              {
                icon: ICONS.checkCircle,
                tag: 'yarn',
                text: `74 colorways now show Hobbii's shade numbers`,
                title:
                  'Added Shade Numbers: <a href="/yarn-colorway-finder?f=hobbii-friends_cotton_8_8&v=7.15.1" class="link">Hobbii - Friends Cotton 8/8</a>',
              },
            ],
            version: '7.15.1',
          },
          {
            notes: [
              {
                icon: ICONS.checkCircle,
                tag: 'yarn',
                text: `24 colorways`,
                title:
                  'Added New Yarn: <a href="/yarn-colorway-finder?f=holst-lucia&v=7.15.0" class="link">Holst - Lucia</a>',
              },
              {
                icon: ICONS.checkCircle,
                tag: 'yarn',
                text: `25 colorways`,
                title:
                  'Added New Yarn: <a href="/yarn-colorway-finder?f=4_seasons-pure_merino_8_ply&v=7.15.0" class="link">4 Seasons - Pure Merino 8 Ply</a>',
              },
              {
                icon: ICONS.checkCircle,
                tag: 'yarn',
                text: `6 colorways`,
                title:
                  'Added Colorways: <a href="/yarn-colorway-finder?f=hobbii-friends_cotton_8_8&v=7.15.0" class="link">Hobbii - Friends Cotton 8/8</a>',
              },
            ],
            version: '7.15.0',
          },
          {
            notes: [
              {
                IconComponent: HashIcon,
                tag: 'feature',
                text: `Many colorways now show the maker's <span class="font-bold">shade number</span> after the name, like "Violet 25". You can search by it, too.`,
                title: 'Shade Numbers',
              },
              {
                IconComponent: WrenchIcon,
                tag: 'fix',
                text: `Different colorways with the same name now have separate amounts.`,
                title: 'Yarn Needed for Colorways with the Same Name',
              },
            ],
            version: '7.14.0',
          },
          {
            notes: [
              {
                icon: ICONS.checkCircle,
                tag: 'yarn',
                text: `34 colorways`,
                title:
                  'Added New Yarn: <a href="/yarn-colorway-finder?f=hobbii-toucan&v=7.13.0" class="link">Hobbii - Toucan</a>',
              },
              {
                icon: ICONS.checkCircle,
                tag: 'yarn',
                text: `52 colorways`,
                title:
                  'Added New Yarn: <a href="/yarn-colorway-finder?f=hobbii-friends_extra_fine_merino&v=7.13.0" class="link">Hobbii - Friends Extra Fine Merino</a>',
              },
              {
                icon: ICONS.checkCircle,
                tag: 'yarn',
                text: `40 colorways`,
                title:
                  'Added New Yarn: <a href="/yarn-colorway-finder?f=premier-elle_by_me_charlotte&v=7.13.0" class="link">Premier - ELLE by Me Charlotte</a>',
              },
              {
                icon: ICONS.checkCircle,
                tag: 'yarn',
                text: `20 colorways`,
                title:
                  'Added New Yarn: <a href="/yarn-colorway-finder?f=premier-anti_pilling_everyday_super_fine&v=7.13.0" class="link">Premier - Anti-Pilling Everyday Super Fine</a>',
              },
              {
                icon: ICONS.checkCircle,
                tag: 'yarn',
                text: `22 colorways`,
                title:
                  'Added New Yarn: <a href="/yarn-colorway-finder?f=lion_brand-cover_story_posh_twist&v=7.13.0" class="link">Lion Brand - Cover Story Posh Twist</a>',
              },
              {
                icon: ICONS.checkCircle,
                tag: 'yarn',
                text: `28 colorways`,
                title:
                  'Added New Yarn: <a href="/yarn-colorway-finder?f=quince_and_co-owl&v=7.13.0" class="link">Quince & Co. - Owl</a>',
              },
              {
                icon: ICONS.checkCircle,
                tag: 'yarn',
                text: `76 colorways`,
                title:
                  'Added New Yarn: <a href="/yarn-colorway-finder?f=plainjane_yarn-kalors_dk&v=7.13.0" class="link">Plainjane Yarn - Kalors DK</a>',
              },
              {
                icon: ICONS.checkCircle,
                tag: 'yarn',
                text: `83 colorways`,
                title:
                  'Added New Yarn: <a href="/yarn-colorway-finder?f=woolcraft-new_fashion_dk&v=7.13.0" class="link">Woolcraft - New Fashion DK</a>',
              },
              {
                icon: ICONS.checkCircle,
                tag: 'yarn',
                text: `2 colorways`,
                title:
                  'Added Colorways: <a href="/yarn-colorway-finder?f=loops_and_threads-impeccable&v=7.13.0" class="link">Loops & Threads - Impeccable</a>',
              },
              {
                icon: ICONS.checkCircle,
                tag: 'yarn',
                text: `12 colorways`,
                title:
                  'Added New Yarn: <a href="/yarn-colorway-finder?f=loops_and_threads-heathered_bamboo&v=7.13.0" class="link">Loops & Threads - Heathered Bamboo</a>',
              },
            ],
            version: '7.13.0',
          },
          {
            notes: [
              {
                IconComponent: MessageCircleWarningIcon,
                tag: 'feature',
                text: `If a yarn colorway's color, name or link is wrong, choose <span class="font-bold">Suggest a Correction</span> in its More menu. The <a href="/yarn-search-request" class="link">yarn request form</a> also has a place for the colorway you need.`,
                title: 'Suggest a Correction',
              },
              {
                IconComponent: WrenchIcon,
                tag: 'fix',
                text: `Yarn requests and weather data feedback couldn't be sent after December 30, because the service behind the forms went offline. They now go through this site. If you sent a yarn request since then, please send it again.`,
                title: 'Yarn Requests Are Working Again',
              },
            ],
            version: '7.12.0',
          },
          {
            notes: [
              {
                icon: ICONS.checkCircle,
                tag: 'yarn',
                text: `11 colorways`,
                title:
                  'Added Colorways: <a href="/yarn-colorway-finder?f=the_womens_institute-premium_acrylic&v=7.11.0" class="link">The Women\'s Institute - Premium Acrylic</a>',
              },
            ],
            version: '7.11.0',
          },
          {
            notes: [
              {
                icon: ICONS.checkCircle,
                tag: 'yarn',
                text: `15 colorways`,
                title:
                  'Added New Yarn: <a href="/yarn-colorway-finder?f=red_heart-super_easy&v=7.10.0" class="link">Red Heart - Super Easy</a>',
              },
              {
                icon: ICONS.checkCircle,
                tag: 'yarn',
                text: `23 colorways`,
                title:
                  'Added New Yarn: <a href="/yarn-colorway-finder?f=bernat-blanket_extra&v=7.10.0" class="link">Bernat - Blanket Extra</a>',
              },
              {
                icon: ICONS.checkCircle,
                tag: 'yarn',
                text: `20 colorways`,
                title:
                  'Added Colorways: <a href="/yarn-colorway-finder?f=lion_brand-pound_of_love&v=7.10.0" class="link">Lion Brand - Pound of Love</a>',
              },
              {
                icon: ICONS.checkCircle,
                tag: 'yarn',
                text: `29 colorways`,
                title:
                  'Added Colorways: <a href="/yarn-colorway-finder?f=premier-parfait_chunky&v=7.10.0" class="link">Premier - Parfait Chunky</a>',
              },
              {
                icon: ICONS.checkCircle,
                tag: 'yarn',
                text: `45 colorways`,
                title:
                  'Added New Yarn: <a href="/yarn-colorway-finder?f=hobby_lobby-yarn_bee_soft_secret&v=7.10.0" class="link">Hobby Lobby - Yarn Bee Soft Secret</a>',
              },
              {
                IconComponent: CopyPlusIcon,
                tag: 'feature',
                text: `A colorway whose color looks different in photos can now be listed in more than one version. Each one says <span class="font-bold">Multiple Versions</span>, so you can choose the closest to your yarn.`,
                title: 'Multiple Versions of a Colorway',
              },
            ],
            version: '7.10.0',
          },
        ],
      },
    ],
  },
  {
    year: 2026,
    months: [
      {
        month: 'December',
        items: [
          {
            notes: [
              {
                icon: ICONS.checkCircle,
                tag: 'yarn',
                text: `65 colorways`,
                title:
                  'Added New Yarn: <a href="/yarn-colorway-finder?f=paintbox_yarns-simply_aran&v=7.9.0" class="link">Paintbox Yarns - Simply Aran</a>',
              },
              {
                icon: ICONS.checkCircle,
                tag: 'yarn',
                text: `18 colorways`,
                title:
                  'Added New Yarn: <a href="/yarn-colorway-finder?f=big_twist-living&v=7.9.0" class="link">Big Twist - Living</a>',
              },
              {
                icon: ICONS.checkCircle,
                tag: 'yarn',
                text: `9 colorways`,
                title:
                  'Added Colorways: <a href="/yarn-colorway-finder?f=hobby_lobby-i_love_this_cotton_yarn&v=7.9.0" class="link">Hobby Lobby - I Love This Cotton Yarn</a>',
              },
            ],
            version: '7.9.0',
          },
          {
            notes: [
              {
                icon: ICONS.checkCircle,
                tag: 'yarn',
                text: `5 colorways`,
                title:
                  'Added Colorways: <a href="/yarn-colorway-finder?f=hobby_lobby-yarn_bee_soft_and_sleek&v=7.8.0" class="link">Hobby Lobby - Yarn Bee Soft & Sleek</a>',
              },
              {
                icon: ICONS.checkCircle,
                tag: 'yarn',
                text: `9 colorways`,
                title:
                  'Added Colorways: <a href="/yarn-colorway-finder?f=red_heart-super_saver_solids&v=7.8.0" class="link">Red Heart - Super Saver Solids</a>',
              },
            ],
            version: '7.8.0',
          },
          {
            notes: [
              {
                icon: ICONS.checkCircle,
                tag: 'yarn',
                text: `17 colorways`,
                title:
                  'Added New Yarn: <a href="/yarn-colorway-finder?f=lion_brand-made_with_love_the_cottony_one&v=7.7.0" class="link">Lion Brand - Made With Love The Cottony One</a>',
              },
              {
                icon: ICONS.checkCircle,
                tag: 'yarn',
                text: `24 colorways`,
                title:
                  'Added New Yarn: <a href="/yarn-colorway-finder?f=lion_brand-cottino&v=7.7.0" class="link">Lion Brand - Cottino</a>',
              },
              {
                icon: ICONS.checkCircle,
                tag: 'yarn',
                text: `1 colorway`,
                title:
                  'Added Colorways: <a href="/yarn-colorway-finder?f=4_seasons-flinders_cotton_8_ply&v=7.7.0" class="link">4 Seasons - Flinders Cotton 8 Ply</a>',
              },
              {
                icon: ICONS.checkCircle,
                tag: 'yarn',
                text: `23 colorways`,
                title:
                  'Added New Yarn: <a href="/yarn-colorway-finder?f=mainstays-medium_acrylic&v=7.7.0" class="link">Mainstays - Medium Acrylic</a>',
              },
            ],
            version: '7.7.0',
          },
          {
            notes: [
              {
                IconComponent: TabletSmartphoneIcon,
                tag: 'release',
                text: `Temperature Blanket is now on the App Store, free for iPhone and iPad. Sign in with the same account, and your projects, palettes, My Stash and settings stay in sync between the app and this website. To try new versions before they're released, join the beta on TestFlight. See <a href="/app" class="link">iPhone & iPad App</a>.`,
                title: 'iPhone & iPad App',
              },
            ],
            version: '7.6.0',
          },
          {
            notes: [
              {
                IconComponent: SearchXIcon,
                tag: 'feature',
                text: `Some yarn webpages still work but no longer show every colorway. Those colorways now say <span class="font-bold">Unlisted</span>, with a note on where their colors came from and a link to the webpage. They stay in the Yarn Colorway Finder, so projects that use them keep working. To leave them out, choose <span class="font-bold">Hide unavailable or unlisted</span> in the View menu.`,
                title: 'Unlisted Colorways',
              },
              {
                icon: ICONS.checkCircle,
                tag: 'yarn',
                text: `4 colorways`,
                title:
                  'Added Colorways: <a href="/yarn-colorway-finder?f=bendigo_woolen_mills-cotton_10_ply&v=7.5.0" class="link">Bendigo Woolen Mills - Cotton 10 Ply</a>',
              },
              {
                icon: ICONS.checkCircle,
                tag: 'yarn',
                text: `8 colorways`,
                title:
                  'Added Colorways: <a href="/yarn-colorway-finder?f=gepard-pura_lana&v=7.5.0" class="link">Gepard - Pura Lana</a>',
              },
              {
                icon: ICONS.checkCircle,
                tag: 'yarn',
                text: `1 colorway`,
                title:
                  'Added Colorways: <a href="/yarn-colorway-finder?f=gruendl-funny_uni&v=7.5.0" class="link">Gründl - Funny uni</a>',
              },
              {
                icon: ICONS.checkCircle,
                tag: 'yarn',
                text: `4 colorways`,
                title:
                  'Added Colorways: <a href="/yarn-colorway-finder?f=katia-merino_baby&v=7.5.0" class="link">Katia - Merino Baby</a>',
              },
              {
                icon: ICONS.checkCircle,
                tag: 'yarn',
                text: `14 colorways`,
                title:
                  'Added Colorways: <a href="/yarn-colorway-finder?f=sandnes-line&v=7.5.0" class="link">Sandnes - Line</a>',
              },
              {
                icon: ICONS.checkCircle,
                tag: 'yarn',
                text: `16 colorways`,
                title:
                  'Added Colorways: <a href="/yarn-colorway-finder?f=sandnes-peer_gynt&v=7.5.0" class="link">Sandnes - Peer Gynt</a>',
              },
              {
                icon: ICONS.checkCircle,
                tag: 'yarn',
                text: `21 colorways`,
                title:
                  'Added Colorways: <a href="/yarn-colorway-finder?f=sandnes-tynn_peer_gynt&v=7.5.0" class="link">Sandnes - Tynn Peer Gynt</a>',
              },
              {
                icon: ICONS.checkCircle,
                tag: 'yarn',
                text: `10 colorways`,
                title:
                  'Added Colorways: <a href="/yarn-colorway-finder?f=sandnes-tynn_silk_mohair&v=7.5.0" class="link">Sandnes - Tynn Silk Mohair</a>',
              },
              {
                icon: ICONS.checkCircle,
                tag: 'yarn',
                text: `12 colorways`,
                title:
                  'Added Colorways: <a href="/yarn-colorway-finder?f=svarta_faret-tilda&v=7.5.0" class="link">Svarta Fåret - Tilda</a>',
              },
              {
                icon: ICONS.checkCircle,
                tag: 'yarn',
                text: `6 colorways`,
                title:
                  'Added Colorways: <a href="/yarn-colorway-finder?f=svarta_faret-ulrika_ullgarn&v=7.5.0" class="link">Svarta Fåret - Ulrika Ullgarn</a>',
              },
            ],
            version: '7.5.0',
          },
          {
            notes: [
              {
                icon: ICONS.wrench,
                tag: 'fix',
                text: `In some patterns with the <span class="font-bold">Use Primary as Backup</span> setting selected, it was incorrectly counting a temperature value of 0 as missing. Now only rain or snow values of 0 fall back to the primary color.`,
                title: 'Preview Pattern Fixes',
              },
              {
                IconComponent: PackageIcon,
                tag: 'feature',
                text: `Each colorway in <span class="font-bold">Yarn Needed</span> used to list what's in My Stash and what you still need as lines of text, with a button beside them. Now a bar shows it at a glance: what you've already made (from Progress), what's in My Stash, and what you still need. A colorway you haven't started yet says when it's first used. To change how much you have, press the line that says what's in My Stash. Your amount there counts as the yarn you have left, so what you've made isn't taken off it twice. The top of the list also shows how much of the whole project's yarn you've made.`,
                title: 'Yarn Needed Shows Your Progress',
              },
              {
                IconComponent: PackageIcon,
                tag: 'feature',
                text: `When one colorway is used for more than one color, its <span class="font-bold">Yarn Needed</span> amount adds them all up. Now its row says where it's used, like "Colors 1 and 2", and each color in the gauge shows its own share with the colorway's total under it ("495 g of 1,225 g in all"), the same in the PDF and Google Sheet.`,
                title: 'Clearer Yarn Needed for Repeated Colorways',
              },
            ],
            version: '7.4.2',
          },
          {
            notes: [
              {
                IconComponent: SaveIcon,
                tag: 'feature',
                text: `New projects and palettes now save on their own as soon as you change something, so there's nothing to remember. Signed in, they save to your account. Signed out, they're kept in this browser, and the ones you have open join your account when you sign in.`,
                title: 'Automatic Saving',
              },
              {
                IconComponent: PackageIcon,
                tag: 'feature',
                text: `<a href="/my-stash" class="link">My Stash</a> now works without an account, kept in this browser. When you sign in, you can add it to your account. If a colorway is already in your account's My Stash, your account's amount is kept.`,
                title: 'My Stash Without an Account',
              },
            ],
            version: '7.4.1',
          },
          {
            notes: [
              {
                icon: ICONS.checkCircle,
                tag: 'yarn',
                text: `81 colorways`,
                title:
                  'Added New Yarn: <a href="/yarn-colorway-finder?f=purl_soho-nine_note_bundle&v=7.4.0" class="link">Purl Soho - Nine-Note Bundle</a>',
              },
              {
                icon: ICONS.checkCircle,
                tag: 'yarn',
                text: `13 colorways`,
                title:
                  'Added Colorways: <a href="/yarn-colorway-finder?f=lion_brand-coboo&v=7.4.0" class="link">Lion Brand - Coboo</a>',
              },
            ],
            version: '7.4.0',
          },
          {
            notes: [
              {
                IconComponent: PackageIcon,
                instructions: `Read the <a href="/documentation/guides/my-stash" class="link">My Stash guide</a> and the <a href="/documentation/guides/yarn-needed" class="link">Yarn Needed guide</a>. My Stash needs an account, and custom colors and yarn that isn't in the catalog can't go in it. Yarn Needed works without an account.`,
                tag: 'feature',
                text: `<a href="/my-stash" class="link">My Stash</a> is a list of yarn colorways you keep track of, saved to your account, with how much of each you have. Add colorways from any colorway's ⋮ menu or the <a href="/yarn-colorway-finder" class="link">Yarn Colorway Finder</a>, then use only those when you choose colors. Yarn Needed estimates about how much of each colorway a project needs, after you weigh a small test swatch, and shows it beside what's in My Stash, so you can see what you still need to buy. Open it from your preview's settings, the Project menu or any range in your gauge.`,
                title: 'My Stash & Yarn Needed',
              },
              {
                IconComponent: CloudOffIcon,
                tag: 'feature',
                text: `The Weather Forecast page is no longer featured in the site menu. <a href="/weather" class="link">The page</a> still opens for now, but it may be removed in a future update.`,
                title: 'Weather Forecast No Longer Featured',
              },
            ],
            version: '7.3.0',
          },
        ],
      },
      {
        month: 'November',
        items: [
          {
            notes: [
              {
                icon: ICONS.wrench,
                instructions: `If a week in your project shows an average that looks too low, open the project and choose Check for Updates to add the days that have come in since you saved it.`,
                tag: 'fix',
                text: `With weather grouped by week, a week still missing some days (because the weather was saved partway through it, or it hasn't happened yet) had its average divided by all seven days, so the average could come out lower than the low. Now a week's average, rain, snow and daytime count only the days that have data, and a week with no data shows a dash instead of 0. Its colors in your pattern follow.`,
                title: 'Weekly Averages Fixed',
              },
            ],
            version: '7.2.1',
          },
          {
            notes: [
              {
                icon: ICONS.checkCircle,
                tag: 'yarn',
                text: `55 colorways, and every Cascade 220 colorway now shows its shade number`,
                title:
                  'Added Colorways: <a href="/yarn-colorway-finder?f=cascade-220_solids_and_heathers&v=7.2.0" class="link">Cascade - 220 Solids & Heathers</a>',
              },
              {
                IconComponent: SwatchBookIcon,
                tag: 'feature',
                text: `A colorway whose web page is gone now says "Link unavailable". Its ⋮ menu shows where its colors came from, with a link to the old page. In the <a href="/yarn-colorway-finder" class="link">Yarn Colorway Finder</a>, Filters can hide these colorways, and the yarn picker says how many of a yarn's colorways have unavailable links.`,
                title: 'Clearer Unavailable Links',
              },
            ],
            version: '7.2.0',
          },
          {
            notes: [
              {
                icon: ICONS.checkCircle,
                tag: 'yarn',
                text: `228 colorways`,
                title:
                  'Added New Yarn: <a href="/yarn-colorway-finder?f=jamiesons_of_shetland-spindrift&v=7.1.0" class="link">Jamieson\'s of Shetland - Spindrift</a>',
              },
              {
                icon: ICONS.checkCircle,
                tag: 'yarn',
                text: `33 colorways`,
                title:
                  'Added New Yarn: <a href="/yarn-colorway-finder?f=scheepjes-linen_soft&v=7.1.0" class="link">Scheepjes - Linen Soft</a>',
              },
            ],
            version: '7.1.0',
          },
          {
            notes: [
              {
                icon: ICONS.wrench,
                instructions: `If you're partway through a Corner to Corner project, look over the top row of your preview: it now shows the last days' squares.`,
                tag: 'fix',
                text: `The Corner to Corner preview left out its top row, so it looked one row short and the last days were missing squares. Now every row shows.`,
                title: 'Corner to Corner Top Row Fixed',
              },
            ],
            version: '7.0.5',
          },
          {
            notes: [
              {
                icon: ICONS.wrench,
                instructions: `If you're partway through a Continuous Square, look over your pattern: the number of rounds and accent stitches may change. Projects using the Month Rows preview keep the same colors in the same order; only the height of the preview image changes.`,
                tag: 'fix',
                text: `For the Continuous Square preview, the first day was only one stitch and the second was a stitch short. Now every day has the number of stitches you chose. For the Month Rows preview, with two or more weather values the picture drew each day's rows twice, so every month looked twice as tall as it really is. Now each day is one row per value.`,
                title: 'Continuous Square and Month Rows Patterns Fixed',
              },
            ],
            version: '7.0.3',
          },
          {
            notes: [
              {
                icon: ICONS.wrench,
                instructions: `If you're partway through one of these previews, look over your pattern: its shape or colors may change. Your saved dates, weather and progress stay as they are. If your project's place is in a different time zone from you, Check for Updates may find slightly different weather for days you've already saved. Your saved days stay as they are unless you choose to update them in that window.`,
                tag: 'fix',
                text: `Some patterns were a day off depending on where you live. In time zones ahead of UTC (most of Europe, Africa, Asia and Australia), Month Squares, Split Month Squares and Month Rows left out the last day of 31-day months, which shifted the colors of the months after it, and Calendar put days under the wrong weekday. In the Americas, Rows with season colors gave the first day of each season the season before's color. Picking a start date from Eastern Europe eastward chose the day before (January 1 became December 31). Go to Today and the Weather Forecast's days could also be a day off. And Open-Meteo weather days now run midnight to midnight where the place is, not where you are, so everyone gets the same weather for a place.`,
                title: 'Dates Fixed for Every Time Zone',
              },
            ],
            version: '7.0.1',
          },
          {
            notes: [
              {
                icon: ICONS.checkCircle,
                tag: 'yarn',
                text: `39 colorways`,
                title:
                  'Added New Yarn: <a href="/yarn-colorway-finder?f=kelbourne_woolens-germantown&v=6.6.0" class="link">Kelbourne Woolens - Germantown</a>',
              },
            ],
            version: '6.6.0',
          },
        ],
      },
      {
        month: 'October',
        items: [
          {
            notes: [
              {
                icon: ICONS.checkCircle,
                tag: 'yarn',
                text: `91 colorways`,
                title:
                  'Added New Yarn: <a href="/yarn-colorway-finder?f=lana_grossa-cool_wool_big&v=6.5.0" class="link">Lana Grossa - Cool Wool Big</a>',
              },
              {
                icon: ICONS.checkCircle,
                tag: 'yarn',
                text: `114 colorways`,
                title:
                  'Added New Yarn: <a href="/yarn-colorway-finder?f=lana_grossa-cool_wool&v=6.5.0" class="link">Lana Grossa - Cool Wool</a>',
              },
              {
                icon: ICONS.checkCircle,
                tag: 'yarn',
                text: `25 colorways`,
                title:
                  'Added New Yarn: <a href="/yarn-colorway-finder?f=lana_grossa-summer_softness&v=6.5.0" class="link">Lana Grossa - Summer Softness</a>',
              },
              {
                icon: ICONS.checkCircle,
                tag: 'yarn',
                text: `34 colorways`,
                title:
                  'Added New Yarn: <a href="/yarn-colorway-finder?f=drops-belle&v=6.5.0" class="link">DROPS - Belle</a>',
              },
            ],
            version: '6.5.0',
          },
          {
            notes: [
              {
                icon: ICONS.checkCircle,
                tag: 'yarn',
                text: `30 colorways`,
                title:
                  'Added New Yarn: <a href="/yarn-colorway-finder?f=premier-cotton_fair_worsted&v=6.4.0" class="link">Premier - Cotton Fair Worsted</a>',
              },
              {
                icon: ICONS.checkCircle,
                tag: 'yarn',
                text: `104 colorways`,
                title:
                  'Added New Yarn: <a href="/yarn-colorway-finder?f=holst-supersoft&v=6.4.0" class="link">Holst - Supersoft</a>',
              },
              {
                icon: ICONS.checkCircle,
                tag: 'yarn',
                text: `66 colorways`,
                title:
                  'Added New Yarn: <a href="/yarn-colorway-finder?f=knitting_for_olive-heavy_merino&v=6.4.0" class="link">Knitting for Olive - Heavy Merino</a>',
              },
              {
                icon: ICONS.checkCircle,
                tag: 'yarn',
                text: `82 colorways`,
                title:
                  'Added New Yarn: <a href="/yarn-colorway-finder?f=drops-snow&v=6.4.0" class="link">DROPS - Snow</a>',
              },
            ],
            version: '6.4.0',
          },
        ],
      },
      {
        month: 'September',
        items: [
          {
            notes: [
              {
                icon: ICONS.design,
                instructions:
                  'Try it in the Preview tab of the Project Planner',
                tag: 'feature',
                text: `Each hexagon represents one day. Choose the number of columns and how the rows fit together, add extra hexagons at the beginning or between months, add a border around each hexagon, and customize the hexagon design to use a different weather value for each round.`,
                title: 'New Preview Layout: Hexagons',
              },
              {
                IconComponent: SwatchBookIcon,
                tag: 'feature',
                text: `When you pick a yarn colorway for a preview's accent or border color, the yarn brand and colorway are now saved with your project. They're listed on a new Additional Colors page in the PDF (you can leave it out when downloading) and on project pages in the <a href="/gallery" class="link">Project Gallery</a>.`,
                title: 'Yarn Details for Accent & Border Colors',
              },
            ],
            version: '6.3.0',
          },
          {
            notes: [
              {
                IconComponent: EarthIcon,
                tag: 'feature',
                text: `The <a href="/globe" class="link">Globe</a> now shows detailed NASA satellite imagery you can zoom much closer into. Project markers lie flat on the map, grow as you zoom in, and never overlap, so they're easier to tap. A searchable list shows the places in view, and on phones it's a panel you can swipe up from the bottom of the screen.`,
                title: 'Globe Improvements',
              },
              {
                IconComponent: LandmarkIcon,
                tag: 'feature',
                text: `Project pages in the <a href="/gallery" class="link">Project Gallery</a> have a new "See nearby projects" button that opens the project's location on the Globe. Project details now open from an "About" button.`,
                title: 'Project Gallery Updates',
              },
            ],
            version: '6.2.1',
          },
        ],
      },
      {
        month: 'August',
        items: [
          {
            notes: [
              {
                icon: ICONS.checkCircle,
                tag: 'yarn',
                text: `84 colorways`,
                title:
                  'Added New Yarn: <a href="/yarn-colorway-finder?f=dharma-acid_dyes&v=6.2.0" class="link">Dharma - Acid Dyes</a>',
              },
              {
                icon: ICONS.checkCircle,
                tag: 'yarn',
                text: `168 colorways`,
                title:
                  'Added New Yarn: <a href="/yarn-colorway-finder?f=dharma-fiber_reactive_procion_dyes&v=6.2.0" class="link">Dharma - Fiber Reactive Procion Dyes</a>',
              },
            ],
            version: '6.2.0',
          },
          {
            notes: [
              {
                icon: ICONS.checkCircle,
                tag: 'yarn',
                text: `43 colorways`,
                title:
                  'Added New Yarn: <a href="/yarn-colorway-finder?f=ferner_wolle-merino_160&v=6.1.0" class="link">Ferner Wolle - Merino 160</a>',
              },
              {
                icon: ICONS.checkCircle,
                tag: 'yarn',
                text: `115 colorways`,
                title:
                  'Added New Yarn: <a href="/yarn-colorway-finder?f=handy_hands-lizbeth_size_40&v=6.1.0" class="link">Handy Hands - Lizbeth Size 40</a>',
              },
              {
                icon: ICONS.checkCircle,
                tag: 'yarn',
                text: `22 colorways`,
                title:
                  'Added New Yarn: <a href="/yarn-colorway-finder?f=knit_picks-comfy_fingering&v=6.1.0" class="link">Knit Picks - Comfy Fingering</a>',
              },
              {
                icon: ICONS.checkCircle,
                tag: 'yarn',
                text: `45 colorways`,
                title:
                  'Added New Yarn: <a href="/yarn-colorway-finder?f=premier-basix_chenille_brights&v=6.1.0" class="link">Premier - Basix Chenille Brights</a>',
              },
              {
                icon: ICONS.checkCircle,
                tag: 'yarn',
                text: `90 colorways`,
                title:
                  'Added New Yarn: <a href="/yarn-colorway-finder?f=wendy-supreme_dk&v=6.1.0" class="link">Wendy - Supreme DK</a>',
              },
            ],
            version: '6.1.0',
          },
          {
            notes: [
              {
                IconComponent: CogIcon,
                tag: 'fix',
                text: `Fixed an issue where sorting colors wasn't saving, and improved performance by only loading yarn colorway data when necessary.`,
                title: 'Bug fixes & performance improvements',
              },
            ],
            version: '6.0.14',
          },
        ],
      },
      {
        month: 'June',
        items: [
          {
            notes: [
              {
                icon: ICONS.design,
                instructions:
                  'Try it in the Preview tab of the Project Planner',
                tag: 'feature',
                text: `Each of the 12 points represents a month, and each chevron row within a point represents one of your project's days, radiating outward from the center.`,
                title: 'New Preview Layout: 12-Point Star',
              },
            ],
            version: '5.55.0',
          },
          {
            notes: [
              {
                icon: ICONS.checkCircle,
                tag: 'yarn',
                text: `10 colorways`,
                title: 'Added Colorways: Bernat - Blanket',
              },
              {
                icon: ICONS.checkCircle,
                tag: 'yarn',
                text: `16 colorways`,
                title: 'Added New Yarn: Herrschners - Worsted 8 Heathers',
              },
              {
                icon: ICONS.checkCircle,
                tag: 'yarn',
                text: `8 colorways`,
                title: 'Added New Yarn: Herrschners - Worsted 8 Wildflowers',
              },
            ],
            version: '5.54.0',
          },
          {
            notes: [
              {
                icon: ICONS.checkCircle,
                tag: 'yarn',
                text: `78 colorways`,
                title: 'Added New Yarn: Círculo - Anne',
              },
            ],
            version: '5.53.0',
          },
          {
            notes: [
              {
                icon: ICONS.checkCircle,
                tag: 'yarn',
                text: `19 colorways`,
                title: 'Added New Yarn: Loops & Threads - Sweet Snuggles Lite',
              },
            ],
            version: '5.52.0',
          },
        ],
      },
      {
        month: 'May',
        items: [
          {
            notes: [
              {
                icon: ICONS.checkCircle,
                tag: 'yarn',
                text: `14 colorways`,
                title: 'Added New Yarn: Loops & Threads - Luxe Merino',
              },
              {
                icon: ICONS.checkCircle,
                tag: 'yarn',
                text: `20 colorways`,
                title: 'Added New Yarn: Loops & Threads - Superwash Merino',
              },
              {
                icon: ICONS.checkCircle,
                tag: 'yarn',
                text: `80 colorways`,
                title: 'Added New Yarn: Scheepjes - Metropolis',
              },
              {
                icon: ICONS.checkCircle,
                tag: 'yarn',
                text: `10 colorways`,
                title: 'Added Colorways: Cascade Yarns - 220 Superwash Merino',
              },
            ],
            version: '5.51.0',
          },
        ],
      },
      {
        month: 'April',
        items: [
          {
            notes: [
              {
                icon: ICONS.checkCircle,
                tag: 'yarn',
                text: `16 colorways`,
                title: 'Added Colorways: Premier - Basix Worsted',
              },
            ],
            version: '5.50.0',
          },
          {
            notes: [
              {
                icon: ICONS.checkCircle,
                tag: 'yarn',
                text: `35 colorways`,
                title: 'Added New Yarn: Alize - Softy Plus',
              },
              {
                icon: ICONS.checkCircle,
                tag: 'yarn',
                text: `30 colorways`,
                title: 'Added New Yarn: Knit Picks - Animation',
              },
            ],
            version: '5.49.0',
          },
          {
            notes: [
              {
                icon: ICONS.checkCircle,
                tag: 'yarn',
                text: `24 colorways`,
                title: 'Added New Yarn: Stylecraft - Highland Heathers DK',
              },
              {
                icon: ICONS.checkCircle,
                tag: 'yarn',
                text: `39 colorways`,
                title: 'Added New Yarn: Stylecraft - Life DK',
              },
            ],
            version: '5.48.0',
          },
          {
            notes: [
              {
                icon: ICONS.checkCircle,
                tag: 'yarn',
                text: `41 colorways`,
                title: 'Added New Yarn: Rosários 4 - Be Cool',
              },
              {
                icon: ICONS.checkCircle,
                tag: 'yarn',
                text: `5 colorways added`,
                title: 'Added Colorways: Stylecraft - Naturals Bamboo + Cotton',
              },
              {
                icon: ICONS.checkCircle,
                tag: 'yarn',
                text: `5 colorways added`,
                title: 'Added Colorways: Stylecraft - Special DK',
              },
              {
                icon: ICONS.wrench,
                tag: 'yarn',
                text: `Colorway names now include the Stylecraft shade value. For example, "White" is now "White 1001"`,
                title: 'Updated colorway names for Stylecraft yarns',
              },
              {
                IconComponent: SquareTerminalIcon,
                instructions:
                  "<a href='/api/yarn-colorways' class='link'>Read the API Docs</a>",
                tag: 'feature',
                text: 'Introduced v3 of the Yarn Colorways API, adding <span class="code px-1">name</span> and <span class="code px-1">exactName</span> parameters for filtering colorways by name with partial or exact matching.',
                title: 'Yarn Colorways API v3',
              },
            ],
            version: '5.47.0',
          },
        ],
      },
      {
        month: 'March',
        items: [
          {
            notes: [
              {
                icon: ICONS.checkCircle,
                tag: 'yarn',
                text: `17 colorways added`,
                title: 'Added Colorways: Lion Brand - 24/7 Cotton',
              },
            ],
            version: '5.46.0',
          },
          {
            notes: [
              {
                icon: ICONS.checkCircle,
                tag: 'yarn',
                text: `54 colorways`,
                title: 'Added New Yarn: Emu - Classic DK',
              },
            ],
            version: '5.45.0',
          },
          {
            notes: [
              {
                icon: ICONS.checkCircle,
                tag: 'yarn',
                text: `44 colorways`,
                title: 'Added New Yarn: Melissa - Lana Mediana',
              },
            ],
            version: '5.44.0',
          },
          {
            notes: [
              {
                icon: ICONS.checkCircle,
                tag: 'yarn',
                text: `30 colorways`,
                title: 'Added New Yarn: Loops & Threads - Demi Purl',
              },
            ],
            version: '5.43.0',
          },
        ],
      },
      {
        month: 'February',
        items: [
          {
            notes: [
              {
                IconComponent: EarthIcon,
                tag: 'feature',
                text: `Explore a 3D map of user-created temperature blanket projects from around the world on the new <a href="/globe" class="link">Globe</a> page.`,
                title: 'New Feature - Project Globe',
              },
            ],
            version: '5.42.0',
          },
          {
            notes: [
              {
                icon: ICONS.design,
                instructions:
                  'In the Project Menu or in the Weather tab, select the Download/Export button, then Create Google Sheet.',
                tag: 'feature',
                text: `Save your weather data, ranges, and colors in a Google Sheet.`,
                title: 'New Feature - Create Google Sheet',
              },
            ],
            version: '5.41.0',
          },
        ],
      },
      {
        month: 'January',
        items: [
          {
            notes: [
              {
                icon: ICONS.wrench,
                instructions: `For more information, and to see if your project was affected or not, see this post: <a href="https://www.facebook.com/share/p/1AUDsPmA7w/" target="_blank" class="link">Technical Update: Future Date Issue</a>.`,
                tag: 'fix',
                text: `For some projects with future dates, one day was incorrect or missing. This update fixes the issue.`,
                title: 'Future Date Issue',
              },
            ],
            version: '5.39.4',
          },
          {
            notes: [
              {
                icon: ICONS.checkCircle,
                tag: 'yarn',
                text: `21 colorways`,
                title: 'Added New Yarn: Hobbii - Daily Stitch Mega',
              },
            ],
            version: '5.39.0',
          },
          {
            notes: [
              {
                icon: ICONS.design,
                instructions:
                  'In the Preview tab, select Seasons in the settings to try it out. Note that not all preview pattern types support seasons, but more may be added later. This is a beta feature, and may have unexpected issues. <a href="/documentation/preview#assigning-seasons" class="link">Learn more in the documentation</a>.',
                tag: 'feature',
                text: `Assign different weather parameters for different seasons when previewing your project's colors.`,
                title:
                  'New Feature: Seasons <span class="badge bg-tertiary-100-900">Beta</span>',
              },
            ],
            version: '5.35.0',
          },
        ],
      },
    ],
  },
  {
    year: 2025,
    months: [
      {
        month: 'December',
        items: [
          {
            notes: [
              {
                icon: ICONS.checkCircle,
                tag: 'yarn',
                text: `31 colorways`,
                title: 'Added New Yarn: Euroroma - Ecoamigurumi',
              },
              {
                icon: ICONS.checkCircle,
                tag: 'yarn',
                text: `50 colorways`,
                title: 'Added New Yarn: Hobby Store - Aran AcryCot',
              },
            ],
            version: '5.31.0',
          },
        ],
      },
      {
        month: 'November',
        items: [
          {
            notes: [
              {
                IconComponent: SquarePlayIcon,
                tag: 'feature',
                text: `<a href="https://www.youtube.com/watch?v=7NRLrpZb0Lo" target="_blank" class="link">Click here to watch</a>`,
                title: 'New Video: Plan a Temperature Blanket the Easy Way',
              },
            ],
            version: '5.30.1',
          },
        ],
      },
      {
        month: 'November',
        items: [
          {
            notes: [
              {
                IconComponent: WrenchIcon,
                tag: 'yarn',
                text: `There was an error with the Sage Green colorway from Scheepjes - Catona (it was the same color as the Kiwi colorway). This update fixes the Sage Green colorway so that it is no longer the same color as the Kiwi colorway.`,
                title: 'Modified Colorway: Sage Green (Scheepjes - Catona)',
                instructions:
                  'If you previously tried to save the Sage Green colorway in your project or yarn palette, it instead saved it as the Kiwi colorway in most cases. So you may need to update your saved project or yarn palette by selecting the new Sage Green colorway instead of the Kiwi colorway.',
              },
            ],
            version: '5.27.0',
          },
        ],
      },
      {
        month: 'September',
        items: [
          {
            notes: [
              {
                icon: ICONS.design,
                instructions:
                  'Try it in the Preview tab of the Project Planner',
                tag: 'feature',
                text: `Each round in a hexagon represents one day`,
                title: 'Added New Preview Layout: Hexagon Rounds',
              },
            ],
            version: '5.22.0',
          },
          {
            notes: [
              {
                IconComponent: ImageIcon,
                instructions:
                  'When editing a palette in the <a href="/" class="link">Project Planner</a> or with the <a href="/yarn" class="link">Yarn Palette Creator</a>, select the Export/Import tool, then choose Image.',
                tag: 'feature',
                text: `Export your yarn palette as a PNG image to share on social media, or save it for future reference.`,
                title: 'New Feature: Save Yarn Palette as Image',
              },
            ],
            version: '5.21.0',
          },
        ],
      },

      {
        month: 'April',
        items: [
          {
            notes: [
              {
                IconComponent: CloudCogIcon,
                instructions: `To see the new settings, press the Weather Source button in the Project Planner. If you notice any issues or have feedback about the new model settings, please <a href="/contact" target="_blank" class="link">contact me</a>.`,
                tag: 'feature',
                text: 'Choose a more consistent weather data model when using Open-Meteo as a weather data source. See more details in the <a href="/documentation/weather#weather-sources" class="link" target="_blank">documentation</a>. This is a beta feature—it should prevent historical data from being altered, but it has not been thoroughly tested. An option has also been added to not fill missing data when using Meteostat as a weather source.',
                title:
                  'New Weather Source Settings <span class="badge bg-tertiary-50-950 ml-2">Beta</span>',
              },
            ],
            version: '5.6.0',
          },
          {
            notes: [
              {
                icon: ICONS.design,
                instructions:
                  'Try it out in the Preview tab of the Project Planner',
                tag: 'feature',
                text: `Each round in a square represents one day`,
                title: 'Added New Preview Layout: Square Rounds',
              },
            ],
            version: '5.5.0',
          },
          {
            notes: [
              {
                IconComponent: MoonStarIcon,
                tag: 'feature',
                text: 'Add colors for phases of the moon into your preview designs.',
                title: 'Added Feature: Moon Phase Gauge',
              },
            ],
            version: '5.3.0',
          },
          {
            notes: [
              {
                icon: ICONS.wrench,
                tag: 'fix',
                text: `The fix introduced in v5.2.33 didn't completely solve the issue of dates shifting; some locations were still experiencing the issue. This update addresses the issue by using Universal Time Coordinated (UTC) throughout the application when converting dates, with added fixes to keep the v5.2.33 functionality in the cases where that update solved the problem.`,
                instructions: `If you notice any issues regarding weather data, please <a href="/contact/forms/2025-03-weather-data" target="_blank" class="link">let me know</a>.`,
                title: 'Fixed Weather Data Dates Issue #2',
              },
            ],
            version: '5.2.35',
          },
          {
            notes: [
              {
                icon: ICONS.wrench,
                tag: 'fix',
                text: `An issue for some locations (I believe it was introduced in v5.2.2) caused weather data dates to be off by one in the weather table and/or the preview image. I believe the issue was caused by how dates were converted throughout the application between ISO 8601 strings ('YYYY-MM-DD') and Date objects in Universal Time Coordinated (UTC). This update addresses the issue by converting ISO 8601 dates to Date objects using the local timezone instead of UTC.`,
                instructions: `If you notice any issues regarding weather data, please <a href="/contact/forms/2025-03-weather-data" target="_blank" class="link">let me know</a>.`,
                title: 'Fixed Weather Data Dates Issue',
              },
            ],
            version: '5.2.33',
          },
        ],
      },

      {
        month: 'March',
        items: [
          {
            notes: [
              {
                icon: ICONS.wrench,
                tag: 'fix',
                text: `An issue was introduced in v5.0.0 where weather data from Meteostat was slightly different than previous versions. This happened because the location's elevation was not being included in the weather data request. This update fixes the issue by including the location's elevation in the weather request, so weather data from Meteostat should be the same as before the v5.0.0 update.`,
                title: 'Fixed Meteostat Weather Data Issue',
              },
            ],
            version: '5.2.2',
          },
          {
            notes: [
              {
                icon: ICONS.design,
                tag: 'feature',
                text: 'Option to add borders around each square for the Squares and Calendar preview layouts',
                title: 'Added Feature: Border Around Squares',
              },
            ],
            version: '5.2.0',
          },
        ],
      },

      {
        month: 'February',
        items: [
          {
            notes: [
              {
                icon: ICONS.wrench,
                tag: 'fix',
                text: `The Daytime Rows preview image was inaccurately representing the number of daytime and night stitches in each row. This update uses the actual daytime and night stitches values to generate the preview image, ensuring that it accurately reflects the values in the stitches table. Consequently, the apparent line between the daytime and night sections in the preview image may appear more jagged (less of a smooth curve). However, it provides a more precise representation of the final project's appearance. Only the Daytime Rows preview image in the Project Planner is affected by this update; preview images on Project Gallery pages created before this update remain unchanged.`,
                title: 'Fixed Daytime Rows Preview Image',
              },
            ],
            version: '4.19.1',
          },
        ],
      },
    ],
  },
  {
    year: 2024,
    months: [
      {
        month: 'September',
        items: [
          {
            notes: [
              {
                icon: `<svg
        xmlns="http://www.w3.org/2000/svg"
        class="size-6"
        viewBox="0 0 20 20"
        ><path
          fill="currentColor"
          d="M2.75 4a.75.75 0 0 0 0 1.5h14.5a.75.75 0 0 0 0-1.5zM2 9.25C2 8.56 2.56 8 3.25 8h13.5a1.25 1.25 0 1 1 0 2.5H3.25C2.56 10.5 2 9.94 2 9.25m0 5.5c0-.966.784-1.75 1.75-1.75h12.5a1.75 1.75 0 1 1 0 3.5H3.75A1.75 1.75 0 0 1 2 14.75"
        /></svg
      >`,
                instructions:
                  "<a href='/documentation/basics/yarn-weights' class='link'>See the Yarn Weights chart</a>",
                tag: 'yarn',
                text: `Yarns include weight information. When selecting or searching for a yarn colorway, you can filter results by yarn weight.`,
                title: 'Added Yarn Weights',
              },
            ],
            version: '4.2.0',
          },

          {
            notes: [
              {
                icon: ICONS.wrench,
                tag: 'feature',
                text: `Project locations can now include future dates even when the weather source is Open-Meteo. Previously this was possible only when the weather source was Meteostat.`,
                title: 'Allow Future Dates in Open-Meteo Weather Data',
              },
            ],
            version: '4.0.5',
          },
        ],
      },

      {
        month: 'August',
        items: [
          {
            notes: [
              {
                icon: `<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="size-6">
        <path stroke-linecap="round" stroke-linejoin="round" d="m20.893 13.393-1.135-1.135a2.252 2.252 0 0 1-.421-.585l-1.08-2.16a.414.414 0 0 0-.663-.107.827.827 0 0 1-.812.21l-1.273-.363a.89.89 0 0 0-.738 1.595l.587.39c.59.395.674 1.23.172 1.732l-.2.2c-.212.212-.33.498-.33.796v.41c0 .409-.11.809-.32 1.158l-1.315 2.191a2.11 2.11 0 0 1-1.81 1.025 1.055 1.055 0 0 1-1.055-1.055v-1.172c0-.92-.56-1.747-1.414-2.089l-.655-.261a2.25 2.25 0 0 1-1.383-2.46l.007-.042a2.25 2.25 0 0 1 .29-.787l.09-.15a2.25 2.25 0 0 1 2.37-1.048l1.178.236a1.125 1.125 0 0 0 1.302-.795l.208-.73a1.125 1.125 0 0 0-.578-1.315l-.665-.332-.091.091a2.25 2.25 0 0 1-1.591.659h-.18c-.249 0-.487.1-.662.274a.931.931 0 0 1-1.458-1.137l1.411-2.353a2.25 2.25 0 0 0 .286-.76m11.928 9.869A9 9 0 0 0 8.965 3.525m11.928 9.868A9 9 0 1 1 8.965 3.525" />
      </svg>`,
                tag: 'feature',
                text: `Use more than 100 locations per project (increased from 50).`,
                title: 'More Locations Per Project',
              },
              {
                icon: `<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="size-6">
        <path stroke-linecap="round" stroke-linejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 0 1 2.25-2.25h13.5A2.25 2.25 0 0 1 21 7.5v11.25m-18 0A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75m-18 0v-7.5A2.25 2.25 0 0 1 5.25 9h13.5A2.25 2.25 0 0 1 21 11.25v7.5" />
      </svg>
      `,
                tag: 'feature',
                text: `Get just one day of weather data per location (changed from a minimum of two days per location). This opens up new project options, for example using a location's weather data if you traveled there only one day.`,
                title: 'One-day Locations',
              },
            ],
            version: '3.35.0',
          },
        ],
      },

      {
        month: 'July',
        items: [
          {
            notes: [
              {
                icon: ICONS.design,
                tag: 'feature',
                text: "Rearranged items the navigation sidebar, simplified the page footer, added analytics cookie confirmation, added Getting Started guide, and added <a href='/privacy' class='link'>Privacy</a> and <a href='/contact' class='link'>Contact</a> pages.",
                title: 'Modified Design',
              },
            ],
            version: '3.28.3',
          },
        ],
      },

      {
        month: 'February',
        items: [
          {
            notes: [
              {
                icon: ICONS.wrench,
                tag: 'fix',
                text: 'When getting weather data from Meteostat, some requests would include an invalid elevation parameter. The issue has been fixed by removing the invalid elevation parameter from the request.',
                title: 'Repaired Weather Data Request',
              },
            ],
            version: '3.24.0',
          },
          {
            notes: [
              {
                icon: `<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="w-6 h-6">
        <path stroke-linecap="round" stroke-linejoin="round" d="M9.879 7.519c1.171-1.025 3.071-1.025 4.242 0 1.172 1.025 1.172 2.687 0 3.712-.203.179-.43.326-.67.442-.745.361-1.45.999-1.45 1.827v.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9 5.25h.008v.008H12v-.008Z" />
      </svg>`,
                instructions:
                  "For projects with missing or recent weather data, see the Weather section for more information. You can also read the explanation in the <a href='/documentation#common-questions' class='link'>FAQs</a>.",
                tag: 'feature',
                text: 'New alert visuals and revised text clarify that recent weather data can change as weather sources get the latest information.',
                title: 'Added Note for Recent Weather Data',
              },
            ],
            version: '3.23.1',
          },
          {
            notes: [
              {
                icon: ICONS.design,
                instructions:
                  'In the palette creator, in the Random colorways tool, tap or hover over a colorway to view the lock button.',
                tag: 'feature',
                text: 'When generating random colorways, lock the ones you like and generate new ones for the rest.',
                title: 'Added Feature: Lock Colorways',
              },
            ],
            version: '3.21.0',
          },
          {
            notes: [
              {
                icon: ICONS.wrench,
                instructions:
                  'You can change this by customizing ranges in the Colors section and by changing layout options in the Preview sections.',
                tag: 'feature',
                text: 'New projects now use the daily high instead of the daily average temperature by default.',
                title: 'Default High Temperatures',
              },
            ],
            version: '3.18.2',
          },
          {
            notes: [
              {
                icon: `<svg
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke-width="1.5"
                      stroke="currentColor"
                      class="w-6 h-6"
                  >
                      <path
                          stroke-linecap="round"
                          stroke-linejoin="round"
                          d="m6.75 7.5 3 2.25-3 2.25m4.5 0h3m-9 8.25h13.5A2.25 2.25 0 0 0 21 18V6a2.25 2.25 0 0 0-2.25-2.25H5.25A2.25 2.25 0 0 0 3 6v12a2.25 2.25 0 0 0 2.25 2.25Z"
                      />
                  </svg>`,
                instructions:
                  "<a href='/api/yarn-colorways' class='link'>Yarn Colorways API</a>",
                tag: 'feature',
                text: 'Developers can use the API to find yarn by color in their apps.',
                title: 'New - Yarn Colorways API',
              },
            ],
            version: '3.18.0',
          },
          {
            notes: [
              {
                icon: ICONS.design,
                instructions:
                  'Tap or hover over a color palette to see or edit details.',
                tag: 'feature',
                text: 'View or edit colors directly from the palette preview.',
                title: 'Interactive Color Palettes',
              },
              {
                icon: `<svg xmlns="http://www.w3.org/2000/svg" class="w-6 h-6" viewBox="0 0 24 24"
                      ><g fill="none" stroke="currentColor" stroke-width="1.5"
                          ><path
                              d="M7 12H6c-1.886 0-2.828 0-3.414.586C2 13.172 2 14.114 2 16v2c0 1.886 0 2.828.586 3.414C3.172 22 4.114 22 6 22h2c1.886 0 2.828 0 3.414-.586C12 20.828 12 19.886 12 18v-1"
                          /><path
                              d="M12 7h-1c-1.886 0-2.828 0-3.414.586C7 8.172 7 9.114 7 11v2c0 1.886 0 2.828.586 3.414C8.172 17 9.114 17 11 17h2c1.886 0 2.828 0 3.414-.586C17 15.828 17 14.886 17 13v-1"
                          /><path
                              d="M12 6c0-1.886 0-2.828.586-3.414C13.172 2 14.114 2 16 2h2c1.886 0 2.828 0 3.414.586C22 3.172 22 4.114 22 6v2c0 1.886 0 2.828-.586 3.414C20.828 12 19.886 12 18 12h-2c-1.886 0-2.828 0-3.414-.586C12 10.828 12 9.886 12 8z"
                          /></g
                      ></svg
                  >`,
                instructions:
                  "<a href='/gallery/palettes' class='link'>View the Yarn Palette Gallery</a>.",
                tag: 'feature',
                text: 'Browse user-created yarn colorway combinations.',
                title: 'Yarn Palette Gallery',
              },
            ],
            version: '3.10.0',
          },
          {
            notes: [
              {
                icon: ICONS.wrench,
                tag: 'fix',
                text: '',
                title: 'Fixed Issue with Daytime Data not Displaying',
              },
            ],
            version: '3.0.1',
          },
        ],
      },
    ],
  },
  {
    year: 2023,
    months: [
      {
        month: 'October',
        items: [
          {
            notes: [
              {
                icon: `<svg xmlns="http://www.w3.org/2000/svg" class="w-6 h-6" viewBox="0 0 256 256"><path fill="currentColor" d="M144 204a16 16 0 1 1-16-16a16 16 0 0 1 16 16Zm73-124l15.52-15.51a12 12 0 0 0-17-17L200 63l-15.51-15.49a12 12 0 0 0-17 17L183 80l-15.49 15.51a12 12 0 0 0 17 17L200 97l15.51 15.52a12 12 0 0 0 17-17Zm-41.9 75.3a80 80 0 0 0-94.13 0a12 12 0 1 0 14.13 19.4a56 56 0 0 1 65.87 0a12 12 0 0 0 14.13-19.4ZM131.71 68h.3a12 12 0 0 0 .28-24H128A176.27 176.27 0 0 0 16.39 83.91a12 12 0 1 0 15.23 18.55A152.24 152.24 0 0 1 128 68h3.71Zm-.12 48a12 12 0 0 0 .82-24H128a126.66 126.66 0 0 0-79.45 27.64a12 12 0 0 0 14.9 18.81A102.89 102.89 0 0 1 128 116c1.2 0 2.41 0 3.59.06Z"/></svg>`,
                instructions:
                  "Install or add the page to your homescreen as a <a class='link' href='https://support.google.com/chrome/answer/9658361?hl=en&co=GENIE.Platform%3DDesktop#:~:text=On%20your%20computer%2C%20open%20Chrome,instructions%20to%20install%20the%20PWA' target='_blank' rel='noopener noreferrer'>Progressive Web App</a>.",
                tag: 'feature',
                text: 'Use the Yarn Palette Creator and Yarn Colorway Finder even without internet connection.',
                title: 'Added Offline Features',
              },
            ],
            version: '2.6.8',
          },
          {
            notes: [
              {
                icon: ICONS.wrench,
                instructions:
                  'Go to the Colors tab and press the Configure Ranges button, or select the range from the color list.',
                tag: 'feature',
                text: 'One place for setting up and editing all color ranges. Instantly see how changing one range affects the others near it, without having to open a new modal for each color.',
                title: 'Range Configuration',
              },
              {
                icon: `<svg xmlns="http://www.w3.org/2000/svg" class="w-6 h-6 shrink-0" viewBox="0 0 256 256"
                                  ><g fill="currentColor"
                                      ><path d="M176 128a48 48 0 1 1-48-48a48 48 0 0 1 48 48Z" opacity=".2" /><path
                                          d="M221.87 83.16A104.1 104.1 0 1 1 195.67 49l22.67-22.68a8 8 0 0 1 11.32 11.32l-96 96a8 8 0 0 1-11.32-11.32l27.72-27.72a40 40 0 1 0 17.87 31.09a8 8 0 1 1 16-.9a56 56 0 1 1-22.38-41.65l22.75-22.75a87.88 87.88 0 1 0 23.13 29.67a8 8 0 0 1 14.44-6.9Z"
                                      /></g
                                  ></svg
                              >`,
                instructions:
                  'Adjust the settings in the Colors tab by pressing the Configure Ranges button, under Generate Ranges select Automatic, then select from the Balance Focus modes.',
                tag: 'feature',
                text: 'Automatically generate ranges containing similar number of days. On by default for new projects. Only applies to Temperature Gauges.',
                title: 'New Smart Ranges',
              },
            ],
            version: '2.4.5',
          },
        ],
      },
      {
        month: 'September',
        items: [
          {
            notes: [
              {
                icon: `<svg xmlns="http://www.w3.org/2000/svg" class="w-6 h-6" viewBox="0 0 24 24"><path fill="currentColor" d="M11 13.5v8H3v-8h8M12 2l5.5 9h-11L12 2m5.5 11c2.5 0 4.5 2 4.5 4.5S20 22 17.5 22S13 20 13 17.5s2-4.5 4.5-4.5Z"/></svg>`,
                instructions:
                  'Use the Theme Switcher at the top of the page or in the menu to change the look and feel of the page.',
                tag: 'feature',
                text: '',
                title: 'New Themes!',
              },
              {
                icon: `<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="w-6 h-6">
        <path stroke-linecap="round" stroke-linejoin="round" d="M15.75 15.75l-2.489-2.489m0 0a3.375 3.375 0 10-4.773-4.773 3.375 3.375 0 004.774 4.774zM21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>`,
                instructions:
                  '<a href="/yarn-colorway-finder" class="link">Open the Yarn Colorway Finder</a>',
                tag: 'feature',
                text: 'Search for yarn colorways by HTML color name or hex code.',
                title: 'Yarn Colorway Finder',
              },
              {
                icon: `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"><path d="M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0"/><path d="m10 16.5l2-3l2 3m-2-3v-2l3-1m-6 0l3 1"/><circle cx="12" cy="7.5" r=".5" fill="currentColor"/></g></svg>`,
                tag: 'feature',
                text: '',
                title: 'Improved Website Accessibility',
              },
            ],
            version: '2.4.0',
          },
        ],
      },

      {
        month: 'August',
        items: [
          {
            notes: [
              {
                icon: `<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="w-6 h-6">
        <path stroke-linecap="round" stroke-linejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m3.75 9v6m3-3H9m1.5-12H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
      </svg>`,
                instructions:
                  '<a href="/weather" class="link">See the Weather Forecast page</a>',
                tag: 'feature',
                text: 'Hourly and daily temperature and precipitation data from <a href="https://open-meteo.com" class="link">Open-Meteo</a>.',
                title: 'New Weather Forecast Page',
              },
            ],
            version: '2.3.1',
          },
        ],
      },
      {
        month: 'July',
        items: [
          {
            notes: [
              {
                icon: ICONS.wrench,
                tag: 'fix',
                text: 'Fixed issue with the Weather Source setting unexpectedly changing when using Undo or Redo.',
                title: 'Error Correction',
              },
            ],
            version: '2.0.1',
          },
          {
            notes: [
              {
                icon: `<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="w-6 h-6">
        <path stroke-linecap="round" stroke-linejoin="round" d="M5.25 8.25h15m-16.5 7.5h15m-1.8-13.5l-3.9 19.5m-2.1-19.5l-3.9 19.5" />
      </svg>
      `,
                tag: 'feature',
                text: "Previous version numbers didn't always follow the SemVer format, causing problems with some features.",
                title: 'Updated Versioning System',
              },
            ],
            version: '2.0.0',
          },
          {
            notes: [
              {
                icon: `<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="w-6 h-6">
        <path stroke-linecap="round" stroke-linejoin="round" d="M3.75 13.5l10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75z" />
      </svg>`,
                tag: 'feature',
                text: 'Changed the default weather source from <a href="https://meteostat.net" class="link">Meteostat</a> to <a href="https://open-meteo.com" class="link">Open-Meteo</a>.',
                title: 'Weather Sources',
              },
            ],
            version: '1.905',
          },
        ],
      },

      {
        month: 'April',
        items: [
          {
            notes: [
              {
                icon: `<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="w-6 h-6">
        <path stroke-linecap="round" stroke-linejoin="round" d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5zm10.5-11.25h.008v.008h-.008V8.25zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" />
      </svg>`,
                instructions:
                  'In the Colors tab or on the Yarn Palette Creator page, press the Image Palette button to get colors from an image.',
                tag: 'feature',
                text: 'Get yarn colors from an image.',
                title: 'Image Palette',
              },
            ],
            version: '1.871',
          },
        ],
      },

      {
        month: 'March',
        items: [
          {
            notes: [
              {
                icon: `<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="w-6 h-6">
        <path stroke-linecap="round" stroke-linejoin="round" d="M11.48 3.499a.562.562 0 011.04 0l2.125 5.111a.563.563 0 00.475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 00-.182.557l1.285 5.385a.562.562 0 01-.84.61l-4.725-2.885a.563.563 0 00-.586 0L6.982 20.54a.562.562 0 01-.84-.61l1.285-5.386a.562.562 0 00-.182-.557l-4.204-3.602a.563.563 0 01.321-.988l5.518-.442a.563.563 0 00.475-.345L11.48 3.5z" />
      </svg>
      `,
                instructions:
                  'When you save a project, it will automatically be saved to your browser so you can find it later.',
                tag: 'feature',
                text: '',
                title: 'Save Projects to Your Browser',
              },
              {
                icon: `<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="w-6 h-6">
        <path stroke-linecap="round" stroke-linejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0115.75 21H5.25A2.25 2.25 0 013 18.75V8.25A2.25 2.25 0 015.25 6H10" />
      </svg>`,
                instructions:
                  'Select a value from the weather data table to edit it.',
                tag: 'feature',
                text: '',
                title: 'Edit Weather Data',
              },
              {
                icon: `<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="w-6 h-6">
        <path stroke-linecap="round" stroke-linejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15M12 9l-3 3m0 0l3 3m-3-3h12.75" />
      </svg>`,
                instructions:
                  'In the Weather tab, press the Import Weather Data button to upload a CSV file.',
                tag: 'feature',
                text: '',
                title: 'Import Weather Data',
              },
            ],
            version: '1.858',
          },
        ],
      },

      {
        month: 'January',
        items: [
          {
            notes: [
              {
                icon: `<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="w-6 h-6">
        <path stroke-linecap="round" stroke-linejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5m-9-6h.008v.008H12v-.008zM12 15h.008v.008H12V15zm0 2.25h.008v.008H12v-.008zM9.75 15h.008v.008H9.75V15zm0 2.25h.008v.008H9.75v-.008zM7.5 15h.008v.008H7.5V15zm0 2.25h.008v.008H7.5v-.008zm6.75-4.5h.008v.008h-.008v-.008zm0 2.25h.008v.008h-.008V15zm0 2.25h.008v.008h-.008v-.008zm2.25-4.5h.008v.008H16.5v-.008zm0 2.25h.008v.008H16.5V15z" />
      </svg>`,
                instructions: 'In the Weather tab, select Weekly.',
                tag: 'feature',
                text: 'Grouping weather by weeks makes for a shorter project.',
                title: 'Weekly Weather Data',
              },
            ],
            version: '1.818',
          },
          {
            notes: [
              {
                icon: `<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="w-6 h-6">
        <path stroke-linecap="round" stroke-linejoin="round" d="M15.75 15.75V18m-7.5-6.75h.008v.008H8.25v-.008zm0 2.25h.008v.008H8.25V13.5zm0 2.25h.008v.008H8.25v-.008zm0 2.25h.008v.008H8.25V18zm2.498-6.75h.007v.008h-.007v-.008zm0 2.25h.007v.008h-.007V13.5zm0 2.25h.007v.008h-.007v-.008zm0 2.25h.007v.008h-.007V18zm2.504-6.75h.008v.008h-.008v-.008zm0 2.25h.008v.008h-.008V13.5zm0 2.25h.008v.008h-.008v-.008zm0 2.25h.008v.008h-.008V18zm2.498-6.75h.008v.008h-.008v-.008zm0 2.25h.008v.008h-.008V13.5zM8.25 6h7.5v2.25h-7.5V6zM12 2.25c-1.892 0-3.758.11-5.593.322C5.307 2.7 4.5 3.65 4.5 4.757V19.5a2.25 2.25 0 002.25 2.25h10.5a2.25 2.25 0 002.25-2.25V4.757c0-1.108-.806-2.057-1.907-2.185A48.507 48.507 0 0012 2.25z" />
      </svg>`,
                instructions:
                  'In the Colors tab, press the Configure Ranges button, then press Advanced Controls.',
                tag: 'feature',
                text: 'Change how gauge ranges are calculated',
                title: 'Range Calculation Methods',
              },
            ],
            version: '1.808',
          },
        ],
      },
    ],
  },
  {
    year: 2022,
    months: [
      {
        month: 'August',
        items: [
          {
            notes: [
              {
                icon: ICONS.wrench,
                tag: 'feature',
                text: 'Switched to using <a href="https://svelte.dev" class="link">Svelte</a> instead of vanilla Javascript.',
                title: 'Improved Website Performance',
              },
            ],
            version: '1.808',
          },
        ],
      },
      {
        month: 'June',
        items: [
          {
            notes: [
              {
                icon: `<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="w-6 h-6">
            <path stroke-linecap="round" stroke-linejoin="round" d="M12.75 3.03v.568c0 .334.148.65.405.864l1.068.89c.442.369.535 1.01.216 1.49l-.51.766a2.25 2.25 0 01-1.161.886l-.143.048a1.107 1.107 0 00-.57 1.664c.369.555.169 1.307-.427 1.605L9 13.125l.423 1.059a.956.956 0 01-1.652.928l-.679-.906a1.125 1.125 0 00-1.906.172L4.5 15.75l-.612.153M12.75 3.031a9 9 0 00-8.862 12.872M12.75 3.031a9 9 0 016.69 14.036m0 0l-.177-.529A2.25 2.25 0 0017.128 15H16.5l-.324-.324a1.453 1.453 0 00-2.328.377l-.036.073a1.586 1.586 0 01-.982.816l-.99.282c-.55.157-.894.702-.8 1.267l.073.438c.08.474.49.821.97.821.846 0 1.598.542 1.865 1.345l.215.643m5.276-3.67a9.012 9.012 0 01-5.276 3.67m0 0a9 9 0 01-10.275-4.835M15.75 9c0 .896-.393 1.7-1.016 2.25" />
          </svg>`,
                instructions:
                  'In the Preview tab, press the Share to Gallery button to add your project to the gallery.',
                tag: 'feature',
                text: 'Created the <a href="/gallery" class="link">project gallery</a> to showcase user-created projects.',
                title: 'Project Gallery',
              },
            ],
            version: '1.680',
          },
        ],
      },
      {
        month: 'February',
        items: [
          {
            notes: [
              {
                icon: ICONS.wrench,
                tag: 'fix',
                text: '',
                title: 'Fixed Unit Conversion Issues',
              },
            ],
            version: '1.3.2',
          },
          {
            notes: [
              {
                icon: `<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="w-6 h-6">
                                  <path stroke-linecap="round" stroke-linejoin="round" d="M12 21a9.004 9.004 0 008.716-6.747M12 21a9.004 9.004 0 01-8.716-6.747M12 21c2.485 0 4.5-4.03 4.5-9S14.485 3 12 3m0 18c-2.485 0-4.5-4.03-4.5-9S9.515 3 12 3m0 0a8.997 8.997 0 017.843 4.582M12 3a8.997 8.997 0 00-7.843 4.582m15.686 0A11.953 11.953 0 0112 10.5c-2.998 0-5.74-1.1-7.843-2.918m15.686 0A8.959 8.959 0 0121 12c0 .778-.099 1.533-.284 2.253m0 0A17.919 17.919 0 0112 16.5c-3.162 0-6.133-.815-8.716-2.247m0 0A9.015 9.015 0 013 12c0-1.605.42-3.113 1.157-4.418" />
                              </svg>
                              `,
                tag: 'feature',
                text: 'After a year of adding features, bug-fixing, and fixing issues, version one is stable and ready for use.',
                title: 'First Stable Version',
              },
            ],
            version: '1.0.0',
          },
        ],
      },
      {
        month: 'January',
        items: [
          {
            notes: [
              {
                icon: ICONS.wrench,
                instructions:
                  'If you open a project created before January 22nd, 2022, you’ll need to update your project by entering missing information and re-saving it.',
                tag: 'feature',
                text: 'In order to improve the accuracy and functionality of the site both now and in the future, this update unfortunately includes breaking changes to previously saved projects. I apologize for any inconvenience, and will try to limit the amount of these kinds of changes in the future.',
                title: 'Save Project in URL',
              },
            ],
            version: '0.98',
          },
        ],
      },
    ],
  },
  {
    year: 2021,
    months: [
      {
        month: 'January',
        items: [
          {
            notes: [
              {
                icon: `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20"><path fill="currentColor" d="M9.967 8.193L5 13h3v6h4v-6h3L9.967 8.193zM18 1H2C.9 1 0 1.9 0 3v12c0 1.1.9 2 2 2h4v-2H2V6h16v9h-4v2h4c1.1 0 2-.9 2-2V3c0-1.1-.9-2-2-2zM2.5 4.25a.75.75 0 1 1 0-1.5a.75.75 0 0 1 0 1.5zm2 0a.75.75 0 1 1 0-1.5a.75.75 0 0 1 0 1.5zM18 4H6V3h12.019L18 4z"/></svg>`,
                tag: 'feature',
                text: 'Temperature-blanket.com is open to the public.',
                title: 'Public Beta Access',
              },
            ],
          },
        ],
      },
    ],
  },
];
