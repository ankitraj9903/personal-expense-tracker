# Daybook Expense Tracker

A lightweight personal expense tracker built with HTML, CSS, and vanilla JavaScript. Expenses are stored in this browser using `localStorage`.

## Run locally

Open `index.html` in a modern browser, or serve this folder with any static file server. The app uses an ES module, so a local server is recommended if your browser restricts modules on `file://` URLs.

For example, with Python installed:

```sh
python -m http.server 8000
```

Then visit `http://localhost:8000`.

## Run automated tests

```sh
npm test
```

The tests cover input validation, adding, deleting, category filtering, sorting, and summary calculations.

