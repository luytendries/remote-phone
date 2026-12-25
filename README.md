# remote-phone

A home screen web app that shows which cloud jobs are running and what they cost. The page itself holds no data:
a command-line tool sends the news inside encrypted web push messages, and the phone keeps the latest one.
Time and cost so far are counted on the phone.

- `index.html`, `style.css`, `app.js`: the page; add `?demo` for sample data
- `worker.js`: receives pushes, shows the notification, sets the icon's badge, keeps the app available offline
- `state.js`: the latest news and the last 20 messages, stored on the device

Try it locally: `python3 -m http.server`, then open `http://localhost:8000/?demo`.
