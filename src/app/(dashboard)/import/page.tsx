"use client";

import { useState, useRef } from "react";
import { Upload, GraduationCap, Users, CheckCircle, AlertCircle, MinusCircle, FileSpreadsheet } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { importService } from "@/services/import";

interface ImportResult {
  row?: number;
  status: "success" | "skipped" | "error";
  message: string;
}

function ImportSection({
  title,
  description,
  icon: Icon,
  color,
  entityType,
}: {
  title: string;
  description: string;
  icon: React.ElementType;
  color: string;
  entityType: "teachers" | "students";
}) {
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<ImportResult[] | null>(null);
  const [fileName, setFileName] = useState<string>("");
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = async (file: File) => {
    if (!file.name.endsWith(".xlsx") && !file.name.endsWith(".xls") && !file.name.endsWith(".csv")) {
      toast.error("Format file tidak didukung. Gunakan .xlsx atau .xls");
      return;
    }
    setFileName(file.name);
    setLoading(true);
    setResults(null);

    try {
      let data;
      if (entityType === "teachers") {
        data = await importService.uploadTeachers(file);
      } else {
        data = await importService.uploadStudents(file);
      }

      const list: ImportResult[] = [];
      if (data.imported > 0) {
        list.push({ status: "success", message: `${data.imported} data berhasil diimpor` });
      }
      if (data.skipped > 0) {
        list.push({ status: "skipped", message: `${data.skipped} data dilewati (sudah ada)` });
      }
      (data.errors || []).forEach(err => {
        list.push({ row: err.row, status: "error", message: err.reason });
      });

      setResults(list);

      const success = data.imported;
      const errors = (data.errors || []).length;
      toast.success(`Import selesai: ${success} berhasil, ${errors} gagal`);
    } catch (err: any) {
      toast.error(err.message || "Gagal mengimpor file");
    } finally {
      setLoading(false);
    }
  };

  const statusIcon = { success: CheckCircle, skipped: MinusCircle, error: AlertCircle };
  const statusColor = { success: "text-emerald-600", skipped: "text-amber-600", error: "text-red-600" };
  const statusBadge = { success: "success" as const, skipped: "warning" as const, error: "danger" as const };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-3">
          <div className={`h-10 w-10 rounded-xl flex items-center justify-center ${color}`}>
            <Icon className="h-5 w-5" />
          </div>
          <div>
            <CardTitle>{title}</CardTitle>
            <CardDescription>{description}</CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Drop zone */}
        <div
          className={`border-2 border-dashed rounded-xl p-8 text-center transition-colors cursor-pointer ${
            dragging
              ? "border-indigo-400 bg-indigo-50 dark:bg-indigo-950/30"
              : "border-gray-300 dark:border-gray-700 hover:border-indigo-300 dark:hover:border-indigo-700 hover:bg-gray-50 dark:hover:bg-gray-800/50"
          }`}
          onDragOver={e => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={e => {
            e.preventDefault();
            setDragging(false);
            const file = e.dataTransfer.files[0];
            if (file) handleFile(file);
          }}
          onClick={() => inputRef.current?.click()}
        >
          <input
            ref={inputRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            className="hidden"
            onChange={e => { const f = e.target.files?.[0]; if (f) handleFile(f); }}
          />
          <div className="flex flex-col items-center gap-3">
            <div className="h-12 w-12 rounded-full bg-gray-100 dark:bg-gray-800 flex items-center justify-center">
              <FileSpreadsheet className="h-6 w-6 text-gray-400" />
            </div>
            <div>
              <p className="text-sm font-medium text-gray-700 dark:text-gray-300">
                {dragging ? "Lepas file di sini" : "Drag & drop file Excel"}
              </p>
              <p className="text-xs text-gray-400 mt-1">atau klik untuk memilih file (.xlsx, .xls)</p>
            </div>
            {fileName && <p className="text-xs text-indigo-600 dark:text-indigo-400 font-medium">📎 {fileName}</p>}
          </div>
        </div>

        {loading && (
          <div className="flex items-center gap-3 p-4 bg-indigo-50 dark:bg-indigo-950/30 rounded-lg">
            <div className="h-5 w-5 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin" />
            <p className="text-sm text-indigo-700 dark:text-indigo-300">Memproses file...</p>
          </div>
        )}

        {results && !loading && (
          <div className="rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden">
            <div className="bg-gray-50 dark:bg-gray-800 px-4 py-2 flex items-center justify-between">
              <span className="text-xs font-semibold text-gray-500 uppercase">Hasil Import</span>
            </div>
            <div className="divide-y divide-gray-100 dark:divide-gray-800">
              {results.map((r, idx) => {
                const Icon = statusIcon[r.status];
                return (
                  <div key={idx} className="flex items-center gap-3 px-4 py-2.5">
                    {r.row ? (
                      <span className="text-xs text-gray-400 w-16">Baris #{r.row}</span>
                    ) : (
                      <span className="text-xs text-gray-400 w-16">Umum</span>
                    )}
                    <Icon className={`h-4 w-4 flex-shrink-0 ${statusColor[r.status]}`} />
                    <span className="text-sm text-gray-800 dark:text-gray-200 flex-1">{r.message}</span>
                    <Badge variant={statusBadge[r.status]}>{r.status.toUpperCase()}</Badge>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default function ImportPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100 flex items-center gap-2">
          <Upload className="h-6 w-6 text-indigo-600" /> Import Excel
        </h1>
        <p className="text-sm text-gray-500 mt-1">Import data guru dan siswa menggunakan file Excel</p>
      </div>

      <div className="bg-amber-50 dark:bg-amber-950/30 rounded-xl border border-amber-200 dark:border-amber-900 p-4 text-sm text-amber-800 dark:text-amber-200">
        <p className="font-semibold mb-1">📋 Petunjuk Import</p>
        <ul className="space-y-1 text-amber-700 dark:text-amber-300 list-disc list-inside">
          <li>Gunakan template Excel yang telah disediakan</li>
          <li>Baris pertama adalah header, data dimulai dari baris ke-2</li>
          <li>Data yang sudah ada akan dilewati (tidak di-overwrite)</li>
          <li>Format file yang didukung: .xlsx, .xls</li>
        </ul>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ImportSection
          title="Import Guru"
          description="Upload file Excel berisi data guru"
          icon={GraduationCap}
          color="bg-indigo-100 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-400"
          entityType="teachers"
        />
        <ImportSection
          title="Import Siswa"
          description="Upload file Excel berisi data siswa"
          icon={Users}
          color="bg-purple-100 text-purple-600 dark:bg-purple-950 dark:text-purple-400"
          entityType="students"
        />
      </div>
    </div>
  );
}
