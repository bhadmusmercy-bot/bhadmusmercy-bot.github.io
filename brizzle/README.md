# The Brizzle Spot

[Live demo](https://bhadmusmercy-bot.github.io/brizzle/restaurant.html) · [Portfolio](https://bhadmusmercy-bot.github.io/#brizzle) · [Source](https://github.com/bhadmusmercy-bot/bhadmusmercy-bot.github.io/tree/main/brizzle)

A Nigerian restaurant ordering demo by Bhadmus Mercy, built with semantic HTML, responsive CSS and vanilla JavaScript. Checkout, tracking and reservations run entirely in the browser. Prices and reviews are examples. No messages, payments or bookings are sent.

![Desktop restaurant homepage](web/1280.jpg)

[View the mobile screenshot](web/390.jpg)

## Try the demo

1. Add chicken jollof. Choose a large portion, plantain and zobo.
2. Open the bag. The 10% main-and-drink discount brings ₦7,700 to ₦6,930.
3. Reload to check persistence. Choose delivery and enter a fictional address.
4. Place the demo order. Each tracking step takes three seconds. Try pickup for a different sequence.
5. Try a table request with a fictional name and a future date between 11 am and 9 pm West Africa Time.

## Run locally

Open restaurant.html in a modern browser or use VS Code Live Server. Keep restaurant.css, restaurant.js and the web folder beside the HTML file. No packages, API keys or build step are required.

## Implementation

- A JavaScript Map groups identical meal configurations. Changing a portion or extra creates a separate line.
- Menu search, category filters and favourites share one rendering function.
- Local storage remembers the bag, favourites and theme. The demo does not save names or addresses to local storage.
- Native dialogs, keyboard focus indicators, live status messages and reduced motion support make the controls easier to use.
- The menu uses lazy-loaded WebP photos. See Photo credits in the footer for the Wikimedia Commons authors, source links and individual licences.

## Manual checks

Check the menu at 320, 360, 390, 768, 1024 and 1280 pixels. Verify separate bag entries, discount recalculation, reload persistence, missing delivery address validation, pickup and delivery completion, and table request validation.
