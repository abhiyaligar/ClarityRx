import { useRef, useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Bot, Upload, Send, Loader2, Paperclip } from "lucide-react";
import { processCopilot, addUserMessage, addAssistantMessage } from "../store/slices/copilotSlice";
import { createComplaint } from "../store/slices/complaintSlice";
import { complaintService } from "../services/complaintService";

export default function CopilotDrawer() {
  const dispatch = useDispatch();
  const { messages, processing } = useSelector((s) => s.copilot);
  const { form, currentId } = useSelector((s) => s.complaint);
  const [input, setInput] = useState("");
  const [uploading, setUploading] = useState(false);
  const endRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const GREETINGS = new Set(["hey", "hi", "hello", "what", "who", "how"]);

  const handleSend = async () => {
    const text = input.trim();
    if (!text || processing) return;
    setInput("");
    dispatch(addUserMessage(text));

    const cleaned = text.toLowerCase().replace(/[?!.]/g, "").trim();
    if (cleaned.length <= 4 || GREETINGS.has(cleaned.split(/\s+/)[0])) {
      dispatch(
        addAssistantMessage(
          "Please provide complaint details such as product name, batch number, complaint source, and a description of the issue. I need specific information to extract and process the complaint."
        )
      );
      return;
    }

    let cid = currentId;
    if (!cid) {
      try {
        const result = await dispatch(
          createComplaint({
            product_name: "Pending",
            batch_number: "Pending",
            complaint_description: text,
          })
        ).unwrap();
        cid = result.id;
      } catch {
        dispatch(addAssistantMessage("Could not create complaint draft. Please save a draft first."));
        return;
      }
    }
    const isRawText = text.length > 100 || !text.match(
      /^(?:update|change|fix|correct|edit|set|sorry|actually)\b/i
    );
    dispatch(
      processCopilot({
        complaint_id: cid,
        ...(isRawText ? { raw_text: text } : { user_prompt: text }),
        current_form_state: form,
      })
    );
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    let cid = currentId;
    if (!cid) {
      try {
        const result = await dispatch(
          createComplaint({
            product_name: "Pending",
            batch_number: "Pending",
            complaint_description: `OCR upload: ${file.name}`,
          })
        ).unwrap();
        cid = result.id;
      } catch {
        dispatch(addAssistantMessage("Could not create complaint draft for OCR upload."));
        setUploading(false);
        e.target.value = "";
        return;
      }
    }
    try {
      const result = await complaintService.processOcr(cid, file);
      dispatch(addUserMessage(`[Uploaded: ${file.name}]`));
      dispatch(
        processCopilot({
          complaint_id: cid,
          raw_text: result.extracted_text,
          current_form_state: form,
        })
      );
    } catch {
      dispatch(addAssistantMessage("Upload failed. Please try again."));
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  return (
    <div className="h-full flex flex-col bg-white/[0.02] border-l border-white/10">
      <div className="border-b border-white/10 px-4 py-3 flex items-center gap-2 shrink-0">
        <div className="w-7 h-7 rounded-lg bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center">
          <Bot className="w-3.5 h-3.5 text-indigo-400" />
        </div>
        <div>
          <span className="text-sm font-semibold text-slate-200">ClarityRx</span>
          <p className="text-[10px] text-slate-500">AI-Powered Assistant</p>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex items-start gap-3 ${msg.role === "user" ? "flex-row-reverse" : ""
              }`}
          >
            <div
              className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${msg.role === "user"
                  ? "bg-emerald-500/20 border border-emerald-500/30"
                  : "bg-indigo-500/20 border border-indigo-500/30"
                }`}
            >
              {msg.role === "user" ? (
                <span className="text-xs font-bold text-emerald-400">U</span>
              ) : (
                <Bot className="w-3.5 h-3.5 text-indigo-400" />
              )}
            </div>
            <div
              className={`rounded-xl px-4 py-3 max-w-[85%] text-sm leading-relaxed ${msg.role === "user"
                  ? "bg-indigo-600/20 border border-indigo-500/30 text-slate-200"
                  : "bg-white/5 border border-white/10 text-slate-300"
                }`}
            >
              {msg.content}
            </div>
          </div>
        ))}
        {processing && (
          <div className="flex items-start gap-3">
            <div className="w-7 h-7 rounded-lg bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center shrink-0 mt-0.5">
              <Bot className="w-3.5 h-3.5 text-indigo-400" />
            </div>
            <div className="bg-white/5 border border-white/10 rounded-xl px-4 py-3">
              <Loader2 className="w-4 h-4 text-indigo-400 animate-spin" />
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      <div className="border-t border-white/10 px-4 py-3 shrink-0">
        <div className="flex items-center gap-2">
          <label className="p-2 rounded-lg hover:bg-white/5 text-slate-500 hover:text-slate-300 transition-all duration-200 cursor-pointer">
            <input
              type="file"
              accept=".pdf,.png,.jpg,.jpeg,.tiff"
              className="hidden"
              onChange={handleFileUpload}
              disabled={uploading}
            />
            {uploading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Paperclip className="w-4 h-4" />
            )}
          </label>
          <div className="flex-1 relative">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Type a message or paste text..."
              disabled={processing}
              className="w-full bg-white/5 border border-white/10 rounded-lg pl-3 pr-10 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500/50 transition-all duration-200 disabled:opacity-50"
            />
            <button
              type="button"
              onClick={handleSend}
              disabled={!input.trim() || processing}
              className="absolute right-1 top-1/2 -translate-y-1/2 w-7 h-7 bg-indigo-600 hover:bg-indigo-500 rounded-md flex items-center justify-center transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Send className="w-3.5 h-3.5 text-white" />
            </button>
          </div>
        </div>
        <p className="text-[10px] text-slate-600 text-center mt-2">
          Paste complaint text for auto-extraction, or send edit instructions after the form is populated
        </p>
      </div>
    </div>
  );
}
