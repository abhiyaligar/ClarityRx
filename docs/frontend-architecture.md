# Frontend Architecture Specification
## React + Redux Toolkit SPA & AIVOA Copilot UI Layout

---

## 1. Executive Summary

The frontend architecture is a React 19 SPA (Vite) with Redux Toolkit state management and TailwindCSS v3 styling. The full vision is a split-screen **AIVOA Copilot** workspace, currently scoped to a working authentication system as the foundation.

> **Current status:** Auth pages (Login, Signup, Dashboard) and Redux auth slice are implemented. The complaint workspace (split-screen form + copilot chat) is planned.

---

## 1.1 Current Frontend Structure

```
frontend/
├── src/
│   ├── main.jsx                          # App entry point
│   ├── App.jsx                           # Router setup (react-router-dom v7)
│   ├── index.css                         # Tailwind directives
│   ├── components/
│   │   └── ProtectedRoute.jsx            # Auth guard for /dashboard
│   ├── pages/
│   │   ├── LoginPage.jsx                 # Email/password login with glass-morphism UI
│   │   ├── SignupPage.jsx                # Registration with password validation
│   │   └── DashboardPage.jsx             # Post-auth landing (placeholder for workspace)
│   ├── services/
│   │   ├── api.js                        # Axios instance with JWT interceptor
│   │   └── authService.js                # Auth API calls (login, signup, getMe)
│   └── store/
│       ├── index.js                      # Redux store (configureStore)
│       └── slices/
│           └── authSlice.js              # Auth state, thunks, localStorage persistence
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

## 3. Redux State Slice Design (`complaintSlice.js`)

Redux Toolkit manages form state allowing both direct input field typing and AI Copilot conversational updates without losing unedited form fields.

```javascript
// src/store/slices/complaintSlice.js
import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  status: 'PENDING_TRIAGE', // PENDING_TRIAGE | READY_TO_COMMIT | COMMITTED
  formData: {
    complaintSource: '',
    customerName: '',
    productName: '',
    productStrength: '',
    batchNumber: '',
    affectedQuantity: '',
    manufacturingDate: '',
    expiryDate: '',
    originatingSiteBlock: '',
    impactedNpm: '',
    complaintCategory: '',
    complaintDescription: '',
  },
  riskAssessment: {
    severity: 'Pending',
    suggestedNextAction: 'Awaiting AI extraction...',
    initialRiskAssessment: 'AI will analyze defect narrative...',
  },
  copilotMessages: [
    {
      id: 1,
      sender: 'copilot',
      text: 'Ready to process new complaints. You can paste the raw email from the customer, or upload a PDF of the complaint report. I will extract the data and run the initial risk assessment.',
    },
  ],
  isProcessing: false,
};

const complaintSlice = createSlice({
  name: 'complaint',
  initialState,
  reducers: {
    updateField: (state, action) => {
      const { field, value } = action.payload;
      state.formData[field] = value;
    },
    // Used when AI Copilot edits specific fields (State Preservation)
    patchCopilotFields: (state, action) => {
      const { updatedFields, newRiskAssessment, message } = action.payload;
      state.formData = { ...state.formData, ...updatedFields };
      if (newRiskAssessment) {
        state.riskAssessment = newRiskAssessment;
      }
      state.status = 'READY_TO_COMMIT';
      if (message) {
        state.copilotMessages.push({ sender: 'copilot', text: message });
      }
    },
    addCopilotUserMessage: (state, action) => {
      state.copilotMessages.push({ sender: 'user', text: action.payload });
    },
  },
});

export const { updateField, patchCopilotFields, addCopilotUserMessage } = complaintSlice.actions;
export default complaintSlice.reducer;
```

---

## 4. Key UI Features & Interactivity

1. **Awaiting AI Extraction Placeholders**: Empty fields display formatted placeholder text (*"Awaiting AI extraction..."*) until OCR or text ingestion completes.
2. **Dynamic Risk Badge Rendering**:
   - `Critical`: Red pill badge (`hsl(355, 85%, 55%)`)
   - `Major`: Amber pill badge (`hsl(38, 92%, 50%)`)
   - `Minor`: Blue pill badge (`hsl(210, 85%, 55%)`)
3. **Commit to QMS Ledger Action**: High-visibility primary button trigger opening the 21 CFR Part 11 Electronic Signature dialog modal.
