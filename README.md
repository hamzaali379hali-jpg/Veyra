# VEYRA — Premium Expense Tracker

A polished personal finance dashboard built using **HTML, CSS and vanilla JavaScript only**. No frameworks, chart libraries, icon libraries or build tools.

## Features
- Premium dark dashboard with a light-mode toggle
- Animated cards, hover states, subtle background effects and responsive navigation
- Add, edit and delete income/expense transactions
- Income, expense and net balance summaries
- Category and transaction-type filters
- Live search
- Category spending donut chart built with CSS `conic-gradient`
- Automatic spending insight for the largest expense category
- CSV export
- `localStorage` persistence for transactions and theme
- Responsive layout for phones, tablets and desktops
- Input validation and safe text rendering

## Run locally
Extract the project and open `index.html` in a modern browser. No installation or build command is needed.

## Deploy to Netlify
1. Push `index.html`, `style.css`, `script.js` and this README to your GitHub repository.
2. In Netlify choose **Add new site → Import an existing project**.
3. Connect GitHub and choose the repository.
4. Leave the build command empty and set the publish directory to `.`.
5. Deploy and copy your live URL.

## GitHub commands
```bash
git init
git add .
git commit -m "Build Veyra premium expense tracker"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/YOUR-REPOSITORY.git
git push -u origin main
```

## Viva notes
- The HTML creates the sidebar, dashboard cards, transaction form, chart and table.
- CSS Grid and Flexbox create the layout. Media queries change the layout for smaller screens.
- CSS keyframes animate the metric cards, status indicator and transaction rows.
- The donut chart is drawn without a chart library using CSS `conic-gradient`.
- JavaScript keeps transactions in an array. `filter()` powers search and filters; `reduce()` calculates totals.
- `localStorage` stores JSON. `JSON.stringify()` saves the array and `JSON.parse()` restores it.
- Edit mode loads a selected object into the form; submit replaces that object by ID.
- Event delegation handles edit/delete clicks on table rows created dynamically.
- CSV export uses a Blob and a temporary download link.

## Important
Data is saved only in this browser on this device. It does not sync to another device. Clearing browser site data deletes the saved entries. Currency is PKR.
