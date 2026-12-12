import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Upload, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useImportClasses } from "@/hooks/useSchedules";
import { prepareScheduleImport, type ImportClass } from "@/lib/schedule-import";

interface ScheduleImportProps {
  scheduleId: string;
  onComplete: () => void;
}

const MAX_FILE_BYTES = 4 * 1024 * 1024;

async function readSchedule(file: File) {
  if (!/\.(txt|csv|pdf)$/i.test(file.name)) throw new Error("Choose a TXT, CSV, or PDF file.");
  if (file.size > MAX_FILE_BYTES) throw new Error("Choose a file smaller than 4 MB.");
  if (!/\.pdf$/i.test(file.name)) return { fileContent: await file.text(), fileType: file.type };

  const [pdfjs, worker] = await Promise.all([
    import("pdfjs-dist"),
    import("pdfjs-dist/build/pdf.worker.min.mjs?url"),
  ]);
  const buffer = await file.arrayBuffer();
  // PDF.js transfers ownership of its buffer to the worker.
  const fileBase64 = btoa(new Uint8Array(buffer).reduce((text, byte) => text + String.fromCharCode(byte), ""));
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
  const task = pdfjs.getDocument({ data: buffer });
  try {
    const pdf = await task.promise;
    const pages: string[] = [];
    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
      const page = await pdf.getPage(pageNumber);
      const content = await page.getTextContent();
      pages.push(content.items.flatMap((item) => "str" in item ? [item.str] : []).join(" "));
    }
    return { fileContent: pages.join("\n"), fileType: "application/pdf", fileBase64 };
  } finally {
    await task.destroy();
  }
}

const ScheduleImport = ({ scheduleId, onComplete }: ScheduleImportProps) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isParsing, setIsParsing] = useState(false);
  const [preview, setPreview] = useState<ImportClass[]>([]);
  const [fileName, setFileName] = useState("");
  const [error, setError] = useState("");
  const { toast } = useToast();
  const importClasses = useImportClasses();

  const handleFile = async (file: File) => {
    if (isParsing || importClasses.isPending) return;
    setError("");
    setIsParsing(true);
    try {
      const payload = await readSchedule(file);
      if (!payload.fileContent.trim()) {
        throw new Error("This file has no selectable text. Export a text-based PDF, TXT, or CSV.");
      }
      const { data, error } = await supabase.functions.invoke("parse-schedule", {
        body: { ...payload, fileName: file.name },
      });
      if (error) throw new Error("Could not read this schedule. Try the file again.");
      setPreview(prepareScheduleImport(data?.classes, scheduleId));
      setFileName(file.name);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Could not read this schedule.");
    } finally {
      setIsParsing(false);
    }
  };

  const handleSave = async () => {
    if (!preview.length || importClasses.isPending) return;
    setError("");
    try {
      await importClasses.mutateAsync(preview);
      toast({
        title: "Schedule updated",
        description: `${preview.length} ${preview.length === 1 ? "class" : "classes"} imported.`,
      });
      onComplete();
    } catch {
      setError("The save could not be confirmed. Retry to finish this import.");
    }
  };

  return (
    <div className="space-y-4">
      {preview.length === 0 ? (
        <div
          className="flex flex-col items-center gap-3 rounded-lg border-2 border-dashed p-6 text-center"
          onDragOver={(event) => event.preventDefault()}
          onDrop={(event) => {
            event.preventDefault();
            const file = event.dataTransfer.files[0];
            if (file) void handleFile(file);
          }}
        >
          {isParsing
            ? <Loader2 className="size-6 animate-spin text-primary" aria-hidden="true" />
            : <Upload className="size-6 text-primary" aria-hidden="true" />}
          <p className="text-sm text-muted-foreground" role="status">
            {isParsing ? "Reading timetable…" : "Drop a TXT, CSV, or text-based PDF up to 4 MB."}
          </p>
          <input
            ref={inputRef}
            type="file"
            accept=".txt,.csv,.pdf"
            className="hidden"
            disabled={isParsing}
            onChange={(event) => {
              const file = event.currentTarget.files?.[0];
              event.currentTarget.value = "";
              if (file) void handleFile(file);
            }}
          />
          <Button variant="outline" disabled={isParsing} onClick={() => inputRef.current?.click()}>
            Choose file
          </Button>
        </div>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Review classes</CardTitle>
            <CardDescription className="break-words">{fileName}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <ul className="max-h-96 space-y-2 overflow-y-auto">
              {preview.map((entry) => (
                <li key={entry.id} className="rounded-lg border p-3">
                  <p className="font-medium">{entry.course_name}</p>
                  <p className="text-sm text-muted-foreground">
                    {entry.days_of_week.join(", ")} · {entry.start_time.slice(0, 5)}–{entry.end_time.slice(0, 5)}
                  </p>
                  {(entry.building || entry.room_number) && (
                    <p className="text-sm text-muted-foreground">{entry.building} {entry.room_number}</p>
                  )}
                </li>
              ))}
            </ul>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                onClick={() => { setPreview([]); setError(""); }}
                disabled={importClasses.isPending}
              >
                Choose another file
              </Button>
              <Button onClick={handleSave} disabled={importClasses.isPending} className="flex-1">
                {importClasses.isPending
                  ? "Saving…"
                  : `Import ${preview.length} ${preview.length === 1 ? "class" : "classes"}`}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
      {error && <p className="text-sm text-destructive" role="alert">{error}</p>}
    </div>
  );
};

export default ScheduleImport;
