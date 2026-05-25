# GroundWork 🌿
**Landscape Fleet & Inventory Management**

## Quick Start
```bash
npm install
npm run dev
```
Open http://localhost:5173

## Build
```bash
npm run build   # outputs to /dist — deploy anywhere static
```

## File Structure
```
src/
├── App.jsx                   ← root layout + page routing
├── main.jsx                  ← React entry point
├── index.css                 ← all styles + CSS variables
├── components/
│   ├── Sidebar.jsx
│   ├── Toast.jsx             ← toast context + provider
│   ├── Modal.jsx
│   └── ConfirmModal.jsx
├── pages/
│   ├── Dashboard.jsx
│   ├── Equipment.jsx         ← fleet list, detail, add/edit, maintenance tasks
│   ├── Maintenance.jsx       ← all tasks across fleet
│   ├── Alerts.jsx            ← overdue, due soon, low supplies
│   ├── Categories.jsx
│   ├── Supplies.jsx
│   ├── Settings.jsx
│   └── AuditLog.jsx
├── store/
│   └── useStore.js           ← global state, localStorage persistence
├── data/
│   └── seed.js               ← demo fleet data
└── utils/
    └── maintenance.js        ← date/hours calculations, status helpers
```

## Tech
- React 18 + Vite
- No extra UI libraries — pure CSS variables
- localStorage (swap for API calls in useStore.js)
