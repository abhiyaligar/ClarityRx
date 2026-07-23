# Frontend Architecture Specification
## React + Redux Toolkit SPA & Design System

---

## 1. Executive Summary

The frontend application is a modern, high-performance **React Single Page Application (SPA)** using **Redux Toolkit** for state management. Designed for pharmaceutical quality control rooms and regulatory officers, the user interface prioritizes clarity, high readability, instant visual feedback, and seamless interactive AI triage workflows.

### Core Tech Stack:
- **Framework**: React 18+ (Functional Components & Hooks)
- **State Management**: Redux Toolkit (RTK) & RTK Query
- **Typography**: Google Inter Font Family (`'Inter', sans-serif`)
- **Styling**: Modern Vanilla CSS with CSS Custom Properties (Design System Tokens), Glassmorphism, Micro-animations, and Dark/Light pharma themes.

---

## 2. Directory & Component Structure

```
frontend/
├── public/
│   ├── favicon.ico
│   └── index.html               # Includes Google Inter font stylesheet links
├── src/
│   ├── assets/
│   │   ├── icons/               # SVG Medical & Compliance Icons
│   │   └── styles/
│   │       ├── variables.css    # Color Tokens, Typography, Elevators
│   │       ├── global.css       # Reset & Base Inter Font Styles
│   │       └── components.css   # Reusable UI Component Styles
│   ├── components/
│   │   ├── common/
│   │   │   ├── Button.jsx
│   │   │   ├── Modal.jsx
│   │   │   ├── Badge.jsx
│   │   │   ├── ESignDialog.jsx   # 21 CFR Part 11 Electronic Signature Modal
│   │   │   └── Skeleton.jsx     # Loading animations
│   │   ├── layout/
│   │   │   ├── Navbar.jsx
│   │   │   ├── Sidebar.jsx
│   │   │   └── MainLayout.jsx
│   │   ├── complaints/
│   │   │   ├── ComplaintCard.jsx
│   │   │   ├── ComplaintForm.jsx
│   │   │   └── ComplaintList.jsx
│   │   ├── triage/
│   │   │   ├── TriageWorkbench.jsx
│   │   │   ├── AISeverityCard.jsx
│   │   │   └── RCAFiveWhysTree.jsx
│   │   ├── capa/
│   │   │   ├── CAPAKanbanBoard.jsx
│   │   │   └── ActionItemCard.jsx
│   │   └── audit/
│   │       └── AuditLogTable.jsx
│   ├── store/
│   │   ├── index.js             # Redux Store Configuration
│   │   ├── slices/
│   │   │   ├── authSlice.js      # User session & permissions
│   │   │   ├── complaintSlice.js # Active complaints state
│   │   │   ├── triageSlice.js    # AI Triage outputs & edits
│   │   │   ├── capaSlice.js      # CAPA action items
│   │   │   └── auditSlice.js     # Audit trail records
│   │   └── services/
│   │       └── apiSlice.js       # RTK Query API Client for Backend
│   ├── pages/
│   │   ├── DashboardPage.jsx
│   │   ├── ComplaintsPage.jsx
│   │   ├── TriagePage.jsx
│   │   ├── CAPAPage.jsx
│   │   ├── AuditTrailPage.jsx
│   │   └── LoginPage.jsx
│   ├── App.jsx
│   └── main.jsx
```

---

## 3. Typography & Design System Tokens

### 3.1 Font Setup (`index.html`)
The application loads Google Inter font weights `300`, `400`, `500`, `600`, and `700`:

```html
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap" rel="stylesheet">
```

### 3.2 CSS Color Tokens (`src/assets/styles/variables.css`)

```css
:root {
    /* Font Family */
    --font-family-primary: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;

    /* Base Palette - Clean Medical Slate */
    --color-bg-primary: hsl(220, 25%, 97%);
    --color-bg-surface: hsl(0, 0%, 100%);
    --color-bg-glass: rgba(255, 255, 255, 0.85);

    /* Text Colors */
    --color-text-main: hsl(220, 35%, 15%);
    --color-text-secondary: hsl(220, 15%, 45%);
    --color-text-muted: hsl(220, 10%, 65%);

    /* Pharma Compliance Badges & Alerts */
    --color-critical-red: hsl(355, 85%, 55%);
    --color-critical-bg: hsl(355, 100%, 96%);
    
    --color-major-amber: hsl(38, 92%, 50%);
    --color-major-bg: hsl(38, 100%, 96%);

    --color-minor-blue: hsl(210, 85%, 55%);
    --color-minor-bg: hsl(210, 100%, 96%);

    --color-emerald-success: hsl(155, 70%, 40%);
    --color-emerald-bg: hsl(155, 75%, 95%);

    /* Primary Pharma Accent */
    --color-primary: hsl(225, 75%, 56%);
    --color-primary-hover: hsl(225, 75%, 48%);

    /* Glassmorphism & Shadow Elevators */
    --shadow-sm: 0 2px 4px rgba(0, 0, 0, 0.04);
    --shadow-md: 0 6px 16px rgba(0, 0, 0, 0.08);
    --shadow-lg: 0 12px 32px rgba(0, 0, 0, 0.12);
    --glass-backdrop-filter: blur(12px);
    --border-subtle: 1px solid hsl(220, 20%, 90%);
}

/* Dark Mode Support */
[data-theme="dark"] {
    --color-bg-primary: hsl(222, 28%, 10%);
    --color-bg-surface: hsl(222, 25%, 14%);
    --color-bg-glass: rgba(26, 32, 44, 0.85);
    --color-text-main: hsl(220, 25%, 95%);
    --color-text-secondary: hsl(220, 15%, 70%);
    --border-subtle: 1px solid hsl(222, 20%, 22%);
}
```

---

## 4. Redux Store Architecture (`src/store/`)

```javascript
// src/store/index.js
import { configureStore } from '@reduxjs/toolkit';
import authReducer from './slices/authSlice';
import complaintReducer from './slices/complaintSlice';
import triageReducer from './slices/triageSlice';
import capaReducer from './slices/capaSlice';
import auditReducer from './slices/auditSlice';
import { apiSlice } from './services/apiSlice';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    complaints: complaintReducer,
    triage: triageReducer,
    capa: capaReducer,
    audit: auditReducer,
    [apiSlice.reducerPath]: apiSlice.reducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().concat(apiSlice.middleware),
});
```

---

## 5. Critical UI Components

### 5.1 Triage Workbench (`TriageWorkbench.jsx`)
- Displays real-time streaming analysis cards from LangGraph (`gemma2-9b-it` fast entity extraction + `llama-3.3-70b-versatile` deep root cause reasoning).
- Interactive overrides allowing QA Leads to adjust severity ratings with required rationale.

### 5.2 21 CFR Part 11 Electronic Signature Modal (`ESignDialog.jsx`)
- Renders when approving triage, finalizing CAPAs, or closing complaints.
- Prompts user to re-enter password, select signature role ("I approve this complaint triage as QA Lead"), and enter typed justification.
- Generates SHA-256 signature payload sent to FastAPI backend audit interceptor.

### 5.3 Immutable Audit Trail Viewer (`AuditLogTable.jsx`)
- Color-coded action logs (`CREATE`: Emerald, `E_SIGN_APPROVE`: Purple, `AI_EXECUTE`: Cyan).
- JSON diff drawer showing exact before-and-after state changes for regulatory inspection.
