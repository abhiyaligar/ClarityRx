import { useDispatch, useSelector } from "react-redux";
import {
  AlertTriangle, Building2, Pill, User,
} from "lucide-react";
import RiskAssessmentCard from "./RiskAssessmentCard";
import { createComplaint, setFormField } from "../store/slices/complaintSlice";

const SOURCES = ["Pharmacy", "Hospital", "Distributor", "Direct Patient", "Wholesaler"];
const CATEGORIES = [
  "Product Defect - Discoloration",
  "Product Defect - Contamination",
  "Packaging Seal Failure",
  "Ineffective Dosage",
  "Labelling Error",
  "Adverse Event",
  "Other",
];
const SITE_BLOCKS = [
  "Manufacturing",
  "Packaging Line 3",
  "API Synthesis Block B",
  "Quality Control Lab",
  "Warehouse",
];

export default function ComplaintForm({ onCommit }) {
  const dispatch = useDispatch();
  const { form, currentId, saving, error, severity, suggestedNextAction, initialRiskAssessment } = useSelector((s) => s.complaint);

  const handleChange = (field) => (e) => {
    dispatch(setFormField({ field, value: e.target.value }));
  };

  const handleSaveDraft = async () => {
    const payload = {
      product_name: form.productName,
      batch_number: form.batchNumber,
      complaint_description: form.complaintDescription,
      complaint_source: form.complaintSource || null,
      customer_name: form.customerName || null,
      product_strength: form.productStrength || null,
      affected_quantity: form.affectedQuantity || null,
      manufacturing_date: form.manufacturingDate || null,
      expiry_date: form.expiryDate || null,
      originating_site_block: form.originatingSiteBlock || null,
      impacted_npm: form.impactedNpm || null,
      complaint_category: form.complaintCategory || null,
    };
    dispatch(createComplaint(payload));
  };

  const sections = [
    {
      title: "Origin & Customer Details",
      icon: User,
      fields: [
        {
          label: "Complaint Source",
          field: "complaintSource",
          type: "select",
          options: SOURCES,
          placeholder: "Select source...",
        },
        {
          label: "Customer Name",
          field: "customerName",
          type: "text",
          placeholder: "e.g. Apollo Pharmacy",
        },
      ],
    },
    {
      title: "Product & Batch Identification",
      icon: Pill,
      fields: [
        { label: "Product Name", field: "productName", type: "text", placeholder: "e.g. Amoxicillin Capsules", required: true },
        { label: "Product Strength", field: "productStrength", type: "text", placeholder: "e.g. 500 mg" },
        { label: "Batch / Lot Number", field: "batchNumber", type: "text", placeholder: "e.g. AMX240602", required: true },
        { label: "Affected Quantity", field: "affectedQuantity", type: "text", placeholder: "e.g. 12 capsules" },
        { label: "Manufacturing Date", field: "manufacturingDate", type: "date" },
        { label: "Expiry Date", field: "expiryDate", type: "date" },
      ],
    },
    {
      title: "Facility & Material Impact",
      icon: Building2,
      fields: [
        {
          label: "Originating Site Block",
          field: "originatingSiteBlock",
          type: "select",
          options: SITE_BLOCKS,
          placeholder: "Select site block...",
        },
        {
          label: "Impacted NPM",
          field: "impactedNpm",
          type: "text",
          placeholder: "e.g. Primary Packaging (Bottle)",
        },
      ],
    },
    {
      title: "Defect Analysis",
      icon: AlertTriangle,
      fields: [
        {
          label: "Complaint Category",
          field: "complaintCategory",
          type: "select",
          options: CATEGORIES,
          placeholder: "Select category...",
        },
        {
          label: "Complaint Description",
          field: "complaintDescription",
          type: "textarea",
          placeholder: "Describe the defect incident in detail...",
          required: true,
        },
      ],
    },
  ];

  const renderField = (f) => {
    const val = form[f.field];
    const inputClass =
      "w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500/50 transition-all duration-200";

    if (f.type === "select") {
      return (
        <select value={val} onChange={handleChange(f.field)} className={inputClass}>
          <option value="" className="bg-slate-800">{f.placeholder}</option>
          {f.options.map((opt) => (
            <option key={opt} value={opt} className="bg-slate-800">{opt}</option>
          ))}
        </select>
      );
    }

    if (f.type === "textarea") {
      return (
        <textarea
          value={val}
          onChange={handleChange(f.field)}
          placeholder={f.placeholder}
          rows={4}
          className={`${inputClass} resize-none`}
        />
      );
    }

    return (
      <input
        type={f.type}
        value={val}
        onChange={handleChange(f.field)}
        placeholder={f.placeholder}
        className={inputClass}
      />
    );
  };

  return (
    <div className="space-y-5">
      {error && (
        <div className="border border-red-500/30 bg-red-500/10 rounded-xl px-4 py-3 text-sm text-red-400">
          {error}
        </div>
      )}

      {sections.map((section) => (
        <div key={section.title} className="border border-white/10 rounded-xl p-5 bg-white/[0.03]">
          <div className="flex items-center gap-2 mb-4">
            <div className="w-7 h-7 rounded-lg bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center">
              <section.icon className="w-3.5 h-3.5 text-indigo-400" />
            </div>
            <h3 className="text-sm font-semibold text-slate-200">{section.title}</h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {section.fields.map((f) => (
              <div key={f.field} className={`${f.type === "textarea" ? "md:col-span-2" : ""}`}>
                <label className="block text-xs font-medium text-slate-400 mb-1.5">
                  {f.label}
                  {f.required && <span className="text-red-400 ml-0.5">*</span>}
                </label>
                {renderField(f)}
              </div>
            ))}
          </div>
        </div>
      ))}

      <RiskAssessmentCard severity={severity} nextAction={suggestedNextAction} assessment={initialRiskAssessment} />

      <div className="border border-white/10 rounded-xl p-5 bg-white/[0.03]">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onCommit}
            disabled={!currentId || saving}
            className="flex-1 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold py-3 rounded-xl transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Commit to QMS Ledger
          </button>
          <button
            type="button"
            onClick={handleSaveDraft}
            disabled={saving}
            className="px-6 py-3 border border-white/10 text-slate-300 hover:text-white hover:bg-white/5 text-sm font-medium rounded-xl transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            {saving ? (
              <>
                <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                Saving...
              </>
            ) : (
              "Save Draft"
            )}
          </button>
        </div>
        {currentId && (
          <p className="text-[11px] text-emerald-500/80 text-center mt-2">
            Draft saved · #{currentId.slice(0, 8)}
          </p>
        )}
        <p className="text-[11px] text-slate-600 text-center mt-1">
          Protected under 21 CFR Part 11 · Electronic Signature Required
        </p>
      </div>
    </div>
  );
}
