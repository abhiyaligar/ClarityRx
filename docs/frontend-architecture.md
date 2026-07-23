# Frontend Architecture Specification
## React + Redux Toolkit SPA & AIVOA Copilot UI Layout

---

## 1. Executive Summary

The frontend architecture is a React 19 SPA (Vite) with Redux Toolkit state management and TailwindCSS v3 styling. The full vision is a split-screen **AIVOA Copilot** workspace, currently scoped to a working authentication system as the foundation.

> **Current status:** Auth ✅, Complaint workspace (split-screen form + copilot drawer + e-sign modal) ✅. Copilot chat agent integration is planned (Phase 6).

---

## 1.1 Current Frontend Structure

```
frontend/
├── src/
│   ├── main.jsx                          # App entry point
│   ├── App.jsx                           # Router setup (react-router-dom v7)
│   ├── index.css                         # Tailwind directives
│   ├── components/
│   │   ├── ProtectedRoute.jsx            # Auth guard for /dashboard
│   │   ├── Navbar.jsx                    # Top nav with user info, logout, branding
│   │   ├── ComplaintForm.jsx             # 4-section complaint form wired to Redux
│   │   ├── CopilotDrawer.jsx             # Right panel chat drawer (placeholder)
│   │   ├── RiskAssessmentCard.jsx        # Severity badge + risk display
│   │   └── ESignModal.jsx                # 21 CFR Part 11 e-signature dialog
│   ├── pages/
│   │   ├── LoginPage.jsx                 # Email/password login with glass-morphism UI
│   │   ├── SignupPage.jsx                # Registration with password validation
│   │   └── DashboardPage.jsx             # Split-screen workspace (form + copilot)
│   ├── services/
│   │   ├── api.js                        # Axios instance with JWT interceptor
│   │   ├── authService.js                # Auth API calls (login, signup, getMe)
│   │   └── complaintService.js           # Complaints + OCR API calls
│   └── store/
│       ├── index.js                      # Redux store (auth + complaint slices)
│       └── slices/
│           ├── authSlice.js              # Auth state, thunks, localStorage persistence
│           └── complaintSlice.js          # Complaint form state, async thunks (create/update/list)
├── package.json
├── vite.config.js
└── tailwind.config.js
```

---

## 2. Split-Screen Layout Component Architecture

```
+-------------------------------------------------------------+---------------------------------------+
|  Log Customer Complaint                                    |  🧪 AIVOA Copilot                     |
|  API & FDF Quality Assurance Module     [Pending Triage]   |  Drop complaint files or paste text   |
+-------------------------------------------------------------+---------------------------------------+
| 1. ORIGIN & CUSTOMER DETAILS                                |  +----------------------------------+ |
|  Complaint Source: [ Pharmacy               ]              |  | Ready to process new complaints. | |
|  Customer Name:    [ Apollo Pharmacy        ]              |  +----------------------------------+ |
|                                                             |                                       |
| 2. PRODUCT & BATCH IDENTIFICATION                          |  +----------------------------------+ |
|  Product Name: [ Amoxicillin Capsules ] Strength: [500 mg ] |  | User: Apollo Pharmacy reported...| |
|  Batch/Lot No: [ AMX240602            ] Quantity: [12 caps] |  +----------------------------------+ |
|  Mfg Date:     [ March 2026           ] Expiry:   [Feb 2028] |                                       |
|                                                             |  +----------------------------------+ |
| 3. FACILITY & MATERIAL IMPACT                               |  | Copilot: Complaint parsed...     | |
|  Site Block:   [ Manufacturing        ]                    |  +----------------------------------+ |
|  Impacted NPM: [ Primary Packaging (Bottle) ]               |                                       |
|                                                             |                                       |
| 4. DEFECT ANALYSIS                                         |                                       |
|  Category:    [ Product Defect - Discoloration ]            |                                       |
|  Description: [ Apollo Pharmacy reported 12 discolored...  ]|                                       |
|                                                             |                                       |
| +---------------------------------------------------------+ |                                       |
| | 🛡️ AI Copilot Risk Assessment                           | |                                       |
| | Severity: [ Major ] Next Action: [ Route to QA... ]     | |                                       |
| | Initial Risk: Potential moisture ingress...             | |                                       |
| +---------------------------------------------------------+ |                                       |
|                                                             |  +----------------------------------+ |
|  [                     Commit to QMS Ledger              ]  |  | 📎 Type message or paste...  [>] | |
+-------------------------------------------------------------+---------------------------------------+
```

---

## 3. Redux State Slice Design (`complaintSlice.js`) — ✅ Implemented

See `src/store/slices/complaintSlice.js` for the full implementation.

The slice manages:
- **Form state** via `setFormField` reducer (connected to all form inputs)
- **Async thunks**: `createComplaint`, `updateComplaint`, `listComplaints` — each with pending/fulfilled/rejected handling
- **Current complaint tracking** via `setCurrentComplaint` (loads existing complaint into form)
- **Loading/saving/error** states for UI feedback

---

## 4. Key UI Features & Interactivity

1. **Awaiting AI Extraction Placeholders**: Empty fields display formatted placeholder text (*"Awaiting AI extraction..."*) until OCR or text ingestion completes.
2. **Dynamic Risk Badge Rendering**:
   - `Critical`: Red pill badge (`hsl(355, 85%, 55%)`)
   - `Major`: Amber pill badge (`hsl(38, 92%, 50%)`)
   - `Minor`: Blue pill badge (`hsl(210, 85%, 55%)`)
3. **Commit to QMS Ledger Action**: High-visibility primary button trigger opening the 21 CFR Part 11 Electronic Signature dialog modal.
